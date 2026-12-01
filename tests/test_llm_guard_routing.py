# -*- coding: utf-8 -*-
"""模型路由守卫的防回归测试（纯规则，不联网、不调模型）。

把用户 2026-10-19 的硬性要求变成可自动验证的断言：

  1. glm-4.7 / glm-4.7-flash / glm-4.5-flash 额度已用完，
     **任何路径都不得选中它们**（候选链、解析结果、环境变量覆盖、换档路由）。
  2. 两档结构下（2026-10-30 起），每档必须自带 base_url 与 key_env —— 换档时
     model + 网关 + 密钥三者同步切换，不能只换模型名。
  3. 缺密钥、已到期、已退役的档位必须跳过，而不是发出注定失败的请求。
  4. 候选链顺序要符合约定（两场景当前一致）：
     performance = free_promo → performance
     free_first  = free_promo → performance
  5. 厂商已下线的模型（retired_models）即使被误配进档位也不得发出请求。

为什么要有这个测试：注释和文档只能提醒人，「不要再切到 glm-4.5-flash」
是行为约束，必须由断言守住，否则下次改配置时很容易悄悄回退。

运行：python tests/test_llm_guard_routing.py
"""
import os
import sys
import datetime as _dt
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).parent.parent / "scraper"))

import llm_guard as LG

EXHAUSTED = ("glm-4.7", "glm-4.7-flash", "glm-4.5-flash")
SCENARIOS = ("performance", "free_first")


def _norm_set(models):
    return {LG._norm(m) for m in models}


class TestExhaustedModelsNeverSelected(unittest.TestCase):
    """额度耗尽的模型绝不能出现在任何候选链或解析结果里。"""

    def test_not_in_any_scenario_chain(self):
        for sc in SCENARIOS:
            chain = LG.resolve_model_chain(scenario=sc)
            picked = _norm_set(chain) & _norm_set(EXHAUSTED)
            self.assertEqual(picked, set(),
                             f"{sc} 场景的候选链混入了额度耗尽模型: {picked}")

    def test_not_in_any_scenario_endpoint(self):
        for sc in SCENARIOS:
            model, _base, _src = LG.resolve_endpoint(scenario=sc)
            self.assertNotIn(LG._norm(model), _norm_set(EXHAUSTED),
                             f"{sc} 场景的解析结果命中了额度耗尽模型: {model}")

    def test_env_override_to_exhausted_ignored(self):
        """即使环境变量把手动指向 glm-4.5-flash，也必须被忽略。"""
        with patch.dict(os.environ, {"LLM_MODEL": "glm-4.5-flash"}):
            model, _base, _src = LG.resolve_endpoint(scenario="performance")
            self.assertNotIn(LG._norm(model), _norm_set(EXHAUSTED),
                             f"环境变量指向耗尽模型后仍被采用: {model}")
            chain = LG.resolve_model_chain(scenario="performance")
            self.assertEqual(_norm_set(chain) & _norm_set(EXHAUSTED), set(),
                             f"环境变量指向耗尽模型后候选链混入了: {chain}")

    def test_route_returns_none_with_exhausted_reason(self):
        """换档路由层必须直接拒绝，而不是交给 HTTP 去撞 400。"""
        cfg = LG._load_config()
        for m in EXHAUSTED:
            route, reason = LG._route_for(m, cfg=cfg,
                                          fallback_base="https://example.invalid/v1",
                                          fallback_key="dummy")
            self.assertIsNone(route, f"{m} 竟然拿到了路由: {route}")
            self.assertEqual(reason, "exhausted",
                             f"{m} 的拒绝原因应为 exhausted，实际: {reason}")

    def test_default_model_is_not_exhausted(self):
        self.assertNotIn(LG._norm(LG.DEFAULT_MODEL), _norm_set(EXHAUSTED),
                         f"DEFAULT_MODEL 指向了额度耗尽的模型: {LG.DEFAULT_MODEL}")


class TestTierStructure(unittest.TestCase):
    """两档结构完整性：每档必须自带模型标识、网关、密钥变量名。"""

    def test_two_tiers_defined_with_full_fields(self):
        tiers = LG._tier_table(LG._load_config())
        for key in ("free_promo", "performance"):
            self.assertIn(key, tiers, f"缺少档位 {key}")
            t = tiers[key]
            self.assertTrue((t.get("model") or "").strip(), f"{key} 缺 model")
            self.assertTrue((t.get("base_url") or "").strip(),
                            f"{key} 缺 base_url —— 换档会退化成只换模型名")
            self.assertTrue((t.get("key_env") or "").strip(), f"{key} 缺 key_env")

    def test_model_ids_match_actual_api_identifiers(self):
        """配置里的模型标识必须与实际可用 API 标识逐字一致（防止写成别名）。"""
        tiers = LG._tier_table(LG._load_config())
        self.assertEqual(tiers["free_promo"]["model"], "qiniu/conatus-free")
        self.assertEqual(tiers["performance"]["model"], "deepseek/deepseek-v4.1-flash")


    @staticmethod
    def _expected_chain():
        """期望候选链（未配置智谱密钥时）：free_promo 在前，到期后只剩 deepseek。

        glm_4_6v 缺 LLM_API_KEY_ZHIPU 时由守卫自动跳过，因此本组测试在无该密钥的
        环境下仍应得到原两档链；有密钥时的三档链由 TestGLM46VTier 单独覆盖。
        """
        tiers = LG._tier_table(LG._load_config())
        free_expired = bool(LG._expire_reason(tiers["free_promo"])[0]) \
            if "free_promo" in tiers else True
        if free_expired:
            return ["deepseek/deepseek-v4.1-flash"]
        return ["qiniu/conatus-free", "deepseek/deepseek-v4.1-flash"]

    def test_chain_order_performance(self):
        # 显式排除智谱密钥，保证本机/CI 无论是否配了该 Secret 结果都稳定。
        env = {k: v for k, v in os.environ.items()
               if k not in ("LLM_API_KEY", "LLM_API_KEY_ZHIPU")}
        with patch.dict(os.environ, {**env, "LLM_API_KEY": "sk-test-dummy"}, clear=True):
            chain = LG.resolve_model_chain(scenario="performance")
            self.assertEqual(chain, self._expected_chain())

    def test_chain_order_free_first(self):
        env = {k: v for k, v in os.environ.items()
               if k not in ("LLM_API_KEY", "LLM_API_KEY_ZHIPU")}
        with patch.dict(os.environ, {**env, "LLM_API_KEY": "sk-test-dummy"}, clear=True):
            chain = LG.resolve_model_chain(scenario="free_first")
            self.assertEqual(chain, self._expected_chain())

    def test_missing_key_tier_skipped(self):
        """缺密钥的档位不得进入候选链（否则会发出注定失败的请求）。"""
        env = {k: v for k, v in os.environ.items()
               if k not in ("LLM_API_KEY", "LLM_API_KEY_ZHIPU")}
        with patch.dict(os.environ, env, clear=True):
            chain = LG.resolve_model_chain(scenario="performance")
            self.assertNotIn("qiniu/conatus-free", chain, "缺密钥的 conatus 档不该入选")
            self.assertNotIn("deepseek/deepseek-v4.1-flash", chain, "缺密钥的 deepseek 档不该入选")
            self.assertNotIn("glm-4.6v", chain, "缺智谱密钥的 GLM-4.6V 档不该入选")

    def test_route_uses_tier_own_base_url(self):
        """conatus-free 必须路由到 qnaigc 网关（与 kimi/deepseek 共用同一网关与密钥）。"""
        with patch.dict(os.environ, {"LLM_API_KEY": "sk-qnaigc"}):
            route, reason = LG._route_for("qiniu/conatus-free", cfg=LG._load_config())
            self.assertIsNotNone(route, f"路由失败: {reason}")
            base, key = route
            self.assertEqual(base, "https://api.qnaigc.com/v1")
            self.assertEqual(key, "sk-qnaigc")

    def test_retired_model_route_rejected(self):
        """退役模型必须被路由层直接拒绝（2026-10-30：kimi-k3-free 已退役）。"""
        cfg = LG._load_config()
        for m in ("moonshotai/kimi-k3-free", "z-ai/glm-4.5-air-free"):
            route, reason = LG._route_for(m, cfg=cfg,
                                          fallback_base="https://example.invalid/v1",
                                          fallback_key="sk-dummy")
            self.assertIsNone(route, f"{m} 已退役，竟然拿到了路由: {route}")
            self.assertEqual(reason, "retired", f"{m} 的拒绝原因应为 retired，实际: {reason}")


class TestTierExpiry(unittest.TestCase):
    """限时免费档的自动过期机制（用户 2026-10-25 指定 conatus-free 限至 2026-11-30）。"""

    def test_expired_tier_skipped(self):
        """expires 已过的档位必须自动下线，不进入候选链。"""
        cfg = LG._load_config()
        t = dict(LG._tier_table(cfg)["free_promo"])
        t["expires"] = "2026-10-24"   # 昨天
        self.assertFalse(LG._tier_available(t, cfg), "已过期的档位不该可用")
        ok, why = LG._expire_reason(t)
        self.assertTrue(ok)
        self.assertIn("2026-10-24", why)

    def test_future_expiry_still_available(self):
        """未到期的档位正常可用（到期当日仍可用，次日下线）。

        2026-12-02：原用例把 conatus 的 2026-11-30 写死成「未来」，过了那天就必然失败
        （测试随时间腐烂）。改为动态未来日期，只验证「未到期即可用」这条语义。
        """
        import datetime as _dt
        cfg = LG._load_config()
        t = dict(LG._tier_table(cfg)["free_promo"])
        t["expires"] = (_dt.date.today() + _dt.timedelta(days=30)).isoformat()
        with patch.dict(os.environ, {"LLM_API_KEY": "sk-qnaigc"}):
            self.assertTrue(LG._tier_available(t, cfg))
        ok, why = LG._expire_reason(t)
        self.assertFalse(ok)
        self.assertEqual(why, "")

    def test_expiry_today_still_available(self):
        """到期当天仍可用（语义：免费持续到当天 23:59）。"""
        import datetime as _dt
        cfg = LG._load_config()
        t = dict(LG._tier_table(cfg)["free_promo"])
        t["expires"] = _dt.date.today().isoformat()
        with patch.dict(os.environ, {"LLM_API_KEY": "sk-qnaigc"}):
            self.assertTrue(LG._tier_available(t, cfg))

    def test_real_config_expiry_is_valid_iso(self):
        """配置里的 expires 必须是合法 ISO 日期，否则过期机制静默失效。"""
        cfg = LG._load_config()
        for name, t in LG._tier_table(cfg).items():
            exp = (t.get("expires") or "").strip()
            if exp:
                try:
                    _dt.date.fromisoformat(exp)
                except ValueError:
                    self.fail(f"{name} 的 expires={exp} 不是合法 ISO 日期")

    def test_real_config_promo_is_conatus(self):
        """限免档当前必须是 conatus-free 且带 2026-11-30 到期日。"""
        cfg = LG._load_config()
        t = LG._tier_table(cfg)["free_promo"]
        self.assertEqual(t["model"], "qiniu/conatus-free")
        self.assertEqual(t.get("expires"), "2026-11-30")
        self.assertEqual(t["key_env"], "LLM_API_KEY")


class TestForbiddenStillEnforced(unittest.TestCase):
    """禁用名单不能被三档结构绕过。"""

    def test_forbidden_models_raise(self):
        for m in ("glm-5.3", "kimi-k3", "moonshotai/kimi-k3"):
            with self.assertRaises(RuntimeError, msg=f"{m} 应触发禁用名单"):
                LG._check_forbidden(m, [], "test")

    def test_free_variant_exemption_removed(self):
        """2026-10-30 收回 -free 放行口子：kimi-k3-free 同样属于禁用名单。

        该模型已退役，放行口子只会让误配穿透到 HTTP 层白撞 502，故恢复严格判定。
        """
        for m in ("moonshotai/kimi-k3-free", "kimi-k3-free"):
            with self.assertRaises(RuntimeError, msg=f"{m} 应被禁用名单拦截"):
                LG._check_forbidden(m, [], "test")

    def test_unrelated_free_model_not_blocked(self):
        """不含禁用名的 -free 模型（如 conatus-free）不得被误伤。"""
        for m in ("qiniu/conatus-free",):
            self.assertEqual(LG._check_forbidden(m, [], "test"), m)
            self.assertFalse(LG._is_forbidden(m, []))


class TestRetiredModels(unittest.TestCase):
    """厂商已下线模型（retired_models）的硬拦截：2026-10-30 kimi-k3-free 退役后新增。"""

    def test_retired_models_not_in_any_chain(self):
        cfg = LG._load_config()
        retired = _norm_set(cfg["daily_automation"]["retired_models"])
        self.assertIn(LG._norm("moonshotai/kimi-k3-free"), retired,
                      "kimi-k3-free 必须登记在 retired_models")
        for sc in SCENARIOS:
            chain = LG.resolve_model_chain(scenario=sc)
            picked = _norm_set(chain) & retired
            self.assertEqual(picked, set(), f"{sc} 场景候选链混入退役模型: {picked}")

    def test_retired_model_in_tier_is_skipped(self):
        """即使把退役模型误配进档位，_tier_available 也必须判为不可用。"""
        cfg = LG._load_config()
        bad = dict(LG._tier_table(cfg)["free_promo"])
        bad["model"] = "moonshotai/kimi-k3-free"
        bad.pop("expires", None)
        with patch.dict(os.environ, {"LLM_API_KEY": "sk-qnaigc"}):
            self.assertFalse(LG._tier_available(bad, cfg),
                             "退役模型被误配进档位后仍判为可用 —— 会白撞 502")

    def test_env_override_to_retired_ignored(self):
        with patch.dict(os.environ, {"LLM_MODEL": "moonshotai/kimi-k3-free"}):
            model, _base, _src = LG.resolve_endpoint(scenario="performance")
            self.assertNotEqual(LG._norm(model), LG._norm("moonshotai/kimi-k3-free"),
                                "环境变量指向退役模型后仍被采用")
            chain = LG.resolve_model_chain(scenario="performance")
            self.assertNotIn(LG._norm("moonshotai/kimi-k3-free"), _norm_set(chain),
                             f"环境变量指向退役模型后候选链混入了: {chain}")

    def test_retired_model_not_in_tiers(self):
        """退役模型不得同时留在 model_tiers 中（规定七）。"""
        cfg = LG._load_config()
        retired = _norm_set(cfg["daily_automation"]["retired_models"])
        for name, t in LG._tier_table(cfg).items():
            self.assertNotIn(LG._norm(t.get("model") or ""), retired,
                             f"档位 {name} 仍指向已退役模型: {t.get('model')}")


class TestGLM46VTier(unittest.TestCase):
    """用户 2026-11-15 指定：付费翻译优先 GLM-4.6V，权益 2026-12-10 到期。

    关键约束：它走智谱官方网关与独立密钥，不能误配到 qnaigc；
    缺密钥时自动跳过、链路顺延，不能阻断既有任务。
    """

    def _tier(self):
        return LG._tier_table(LG._load_config())["glm_4_6v"]

    def test_tier_defined_with_full_fields(self):
        t = self._tier()
        self.assertEqual(t["model"], "glm-4.6v")
        self.assertEqual(t["base_url"], "https://open.bigmodel.cn/api/paas/v4")
        self.assertEqual(t["key_env"], "LLM_API_KEY_ZHIPU")
        self.assertEqual(t.get("expires"), "2026-12-10")
        self.assertTrue((t.get("label") or "").strip())

    def test_not_confused_with_disabled_or_retired_ids(self):
        """2026-11-15 实测：qnaigc 里这几个标识全都不可用，绝不能拿来配档。"""
        t = self._tier()
        self.assertNotIn(t["model"], ("z-ai/glm-4.6v", "z-ai/glm-4.6", "GLM-4.6V",
                                      "glm-4.6v-flash"))
        self.assertNotEqual(t["base_url"], "https://api.qnaigc.com/v1")

    def test_not_in_exhausted_or_retired_or_forbidden_lists(self):
        cfg = LG._load_config()
        da = cfg["daily_automation"]
        m = LG._norm("glm-4.6v")
        self.assertNotIn(m, _norm_set(da["exhausted_models"]))
        self.assertNotIn(m, _norm_set(da["retired_models"]))
        self.assertFalse(LG._is_forbidden("glm-4.6v", da["forbidden_models"]))

    def test_chain_places_glm_before_deepseek_when_key_present(self):
        env = {k: v for k, v in os.environ.items()
               if k not in ("LLM_API_KEY", "LLM_API_KEY_ZHIPU")}
        with patch.dict(os.environ, {**env, "LLM_API_KEY": "sk-qnaigc",
                                     "LLM_API_KEY_ZHIPU": "sk-zhipu"}, clear=True):
            for sc in SCENARIOS:
                chain = LG.resolve_model_chain(scenario=sc)
                self.assertIn("glm-4.6v", chain, f"{sc} 场景未把 GLM-4.6V 排进链")
                self.assertLess(chain.index("glm-4.6v"),
                                chain.index("deepseek/deepseek-v4.1-flash"),
                                f"{sc} 场景付费档未优先于 deepseek")

    def test_missing_zhipu_key_skips_tier(self):
        env = {k: v for k, v in os.environ.items()
               if k not in ("LLM_API_KEY", "LLM_API_KEY_ZHIPU")}
        with patch.dict(os.environ, {**env, "LLM_API_KEY": "sk-qnaigc"}, clear=True):
            self.assertFalse(LG._tier_available(self._tier(), LG._load_config()),
                             "缺智谱密钥的档位不该判为可用")
            for sc in SCENARIOS:
                self.assertNotIn("glm-4.6v", LG.resolve_model_chain(scenario=sc),
                                 f"{sc} 场景在缺密钥时混入了 GLM-4.6V")

    def test_route_uses_zhipu_gateway_and_key(self):
        """换档必须 model + base_url + key 三者同切。"""
        env = {k: v for k, v in os.environ.items() if k != "LLM_API_KEY_ZHIPU"}
        with patch.dict(os.environ, {**env, "LLM_API_KEY_ZHIPU": "sk-zhipu"}, clear=True):
            route, reason = LG._route_for("glm-4.6v", cfg=LG._load_config())
            self.assertIsNotNone(route, f"路由失败: {reason}")
            base, key = route
            self.assertEqual(base, "https://open.bigmodel.cn/api/paas/v4")
            self.assertEqual(key, "sk-zhipu")

    def test_expiry_is_valid_and_mechanism_kicks_in_next_day(self):
        """12-10 当天仍可用，12-11 自动从候选链消失。"""
        t = dict(self._tier())
        self.assertEqual(t["expires"], "2026-12-10")
        import datetime as dt

        class FakeDate(dt.date):
            @classmethod
            def today(cls):
                return dt.date(2026, 12, 11)

        with patch.object(LG.datetime, "date", FakeDate):
            self.assertTrue(LG._expire_reason(t)[0], "12-11 应判为已到期")
            self.assertFalse(LG._tier_available(t, LG._load_config()),
                             "到期后该档不该再可用")

    def test_past_expiry_skips_tier(self):
        t = dict(self._tier())
        t["expires"] = "2026-10-24"
        self.assertFalse(LG._tier_available(t, LG._load_config()))


class TestRateLimitCooldown(unittest.TestCase):
    """2026-11-16：429 档本轮短路。

    背景：限免档整天 429 时，每批调用都要先在它身上白等 15+30 秒才换档，
    200 条 × 20 批就是 15 分钟纯等待，回填跑到 36 分钟仍未完成、差点被上限杀掉。
    """

    def setUp(self):
        LG._clear_cooldown()

    def tearDown(self):
        LG._clear_cooldown()

    def test_mark_and_detect(self):
        LG._mark_cooldown("qiniu/conatus-free", 600)
        self.assertTrue(LG._in_cooldown("qiniu/conatus-free"))
        self.assertFalse(LG._in_cooldown("glm-4.6v"))

    def test_apply_cooldown_removes_only_blocked(self):
        LG._mark_cooldown("qiniu/conatus-free", 600)
        chain = ["qiniu/conatus-free", "glm-4.6v", "deepseek/deepseek-v4.1-flash"]
        self.assertEqual(LG._apply_cooldown(chain),
                         ["glm-4.6v", "deepseek/deepseek-v4.1-flash"])

    def test_expired_cooldown_restores_tier(self):
        LG._mark_cooldown("qiniu/conatus-free", -1)   # 截止时间已过
        self.assertFalse(LG._in_cooldown("qiniu/conatus-free"))
        self.assertIn("qiniu/conatus-free",
                      LG._apply_cooldown(["qiniu/conatus-free", "glm-4.6v"]))

    def test_clear_resets_all(self):
        LG._mark_cooldown("qiniu/conatus-free", 600)
        LG._mark_cooldown("glm-4.6v", 600)
        LG._clear_cooldown()
        self.assertFalse(LG._in_cooldown("qiniu/conatus-free"))
        self.assertFalse(LG._in_cooldown("glm-4.6v"))

    def test_cooldown_does_not_change_config_chain_semantics(self):
        """冷却只影响实际尝试链，不改 resolve_model_chain 的「配置上可用」结论。

        2026-12-02：原用例拿 conatus 做断言，而该档 11-30 已到期、会被到期机制过滤，
        导致「冷却语义」这条测试被过期状态误伤。改用无 expires 的 deepseek，永不过期。
        """
        LG._mark_cooldown("deepseek/deepseek-v4.1-flash", 600)
        env = {k: v for k, v in os.environ.items()
               if k not in ("LLM_API_KEY", "LLM_API_KEY_ZHIPU")}
        with patch.dict(os.environ, {**env, "LLM_API_KEY": "sk-qnaigc",
                                     "LLM_API_KEY_ZHIPU": "sk-zhipu"}, clear=True):
            chain = LG.resolve_model_chain(scenario="paid_first")
            self.assertIn("deepseek/deepseek-v4.1-flash", chain,
                          "配置层候选链不应被运行期冷却改写")


if __name__ == "__main__":
    unittest.main(verbosity=2)
