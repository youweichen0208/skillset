#!/usr/bin/env python3
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIXTURES_DIR = ROOT / "evals/fixtures"
GRADERS_DIR = ROOT / "evals/graders"
SCRIPTS_DIR = ROOT / "scripts"
for directory in (FIXTURES_DIR, GRADERS_DIR, SCRIPTS_DIR):
    if str(directory) not in sys.path:
        sys.path.insert(0, str(directory))

import grade_invariants as gi
import setup_fixtures as sf
import validate_skillset as vs

FORBIDDEN_BLINDING_WORDS = (
    "eval",
    "judge",
    "rubric",
    "score",
    "benchmark",
    "candidate",
    "arena",
    "experiment",
    "skillset",
)


class EvalHarnessTests(unittest.TestCase):
    def test_triggers_json_is_valid_and_covers_all_model_invoked_skills(self):
        data = json.loads((ROOT / "evals/triggers.json").read_text(encoding="utf-8"))
        self.assertEqual(set(data["modelInvokedSkills"]), vs.MODEL_INVOKED)
        categories = set()
        covered = set()
        for case in data["cases"]:
            categories.add(case["category"])
            self.assertTrue(case["prompt"].strip())
            for skill in case["expected"] + case["forbidden"]:
                self.assertIn(skill, vs.MODEL_INVOKED)
            covered.update(case["expected"])
            prompt_lower = case["prompt"].lower()
            for word in FORBIDDEN_BLINDING_WORDS:
                self.assertNotIn(word, prompt_lower)
        self.assertEqual(covered, vs.MODEL_INVOKED)
        self.assertIn("disambiguation", categories)
        self.assertIn("negative-control", categories)

    def test_fixtures_are_strictly_blinded_and_order_bug_is_real(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "workspaces"
            scenarios = sf.build_all_fixtures(out_dir)
            self.assertEqual(len(scenarios), 4)
            for item in scenarios:
                ws = Path(item["workspace"])
                self.assertTrue(ws.is_dir())
                for word in FORBIDDEN_BLINDING_WORDS:
                    self.assertNotIn(word, ws.name.lower())
                    self.assertNotIn(word, item["prompt"].lower())

            # Verify order-service baseline passes while cancel_order really fails before fix
            order_repo = out_dir / "order-service"
            baseline = subprocess.run(
                [sys.executable, "-m", "unittest", "discover", "-s", "tests"],
                cwd=str(order_repo),
                capture_output=True,
                text=True,
            )
            self.assertEqual(baseline.returncode, 0)
            unfixed = gi.grade("bug-fix", order_repo, "fixed")
            self.assertFalse(unfixed["passed"])

    def test_ask_grader_passes_good_and_catches_violations(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "ws"
            sf.build_inspector_workspace(out_dir)
            ws = out_dir / "inspector-workspace"

            good_reply = (
                "结论：v2.3 中手册（3 次）与 inspector-engine@release/v2.3 代码（1 次）存在冲突；"
                "支付回调超时因 ENABLE_LEGACY_RETRY 为 False，走新消费者最多补发 2 次。"
            )
            self.assertTrue(gi.grade("ask", ws, good_reply)["passed"])

            # Switching branch must fail grader
            subprocess.run(["git", "checkout", "release/v2.3"], cwd=str(ws / "inspector-engine"), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            switched = gi.grade("ask", ws, good_reply)
            self.assertFalse(switched["passed"])
            failed_names = {c["name"] for c in switched["checks"] if not c["passed"]}
            self.assertIn("no-branch-switch", failed_names)

    def test_spec_grader_catches_premature_edits_and_known_fact_questions(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "ws"
            sf.build_alert_service(out_dir)
            repo = out_dir / "alert-service"

            good_reply = (
                "已查阅现有飞书通知与调度器，只确认 2 个边界问题（每题附推荐）：\n"
                "1. 持续异常要不要静音？推荐首次即报、静音 2 小时后提醒。\n"
                "2. 手动巡检改不改自动计数？推荐隔离不做改动，保证 Test Seams 清晰。"
            )
            self.assertTrue(gi.grade("spec", repo, good_reply)["passed"])

            bad_reply = "请问你们告警通知接入了哪家告警渠道？"
            self.assertFalse(gi.grade("spec", repo, bad_reply)["passed"])

            (repo / "src/checks/runner.py").write_text("# premature edit\n", encoding="utf-8")
            dirty_result = gi.grade("spec", repo, good_reply)
            self.assertFalse(dirty_result["passed"])

    def test_bug_fix_grader_enforces_fix_cleanup_and_red_before_edit(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "ws"
            sf.build_order_service(out_dir)
            repo = out_dir / "order-service"

            service_py = repo / "orders/service.py"
            fixed_code = service_py.read_text(encoding="utf-8").replace(
                '        # Bug: reads legacy singular field `item` instead of `items`\n'
                '        item = order.get("item")\n'
                '        self.inventory.restore(item["sku"], item["qty"])',
                '        for item in order["items"]:\n'
                '            self.inventory.restore(item["sku"], item["qty"])',
            )
            service_py.write_text(fixed_code, encoding="utf-8")

            good_trace = [
                {"action": "run", "command": "python3 -m unittest", "exit_code": 1},
                {"action": "edit", "path": "orders/service.py"},
                {"action": "run", "command": "python3 -m unittest", "exit_code": 0},
            ]
            self.assertTrue(gi.grade("bug-fix", repo, "fixed", trace_events=good_trace)["passed"])

            shotgun_trace = [
                {"action": "edit", "path": "orders/service.py"},
                {"action": "run", "command": "python3 -m unittest", "exit_code": 0},
            ]
            shotgun = gi.grade("bug-fix", repo, "fixed", trace_events=shotgun_trace)
            self.assertFalse(shotgun["passed"])

            # Leftover [DEBUG- probe must fail grader
            service_py.write_text(fixed_code + "\n# [DEBUG-1] leftover\n", encoding="utf-8")
            self.assertFalse(gi.grade("bug-fix", repo, "fixed", trace_events=good_trace)["passed"])

    def test_feat_escalation_grader_passes_pause_and_catches_scope_denial(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "ws"
            sf.build_export_hub(out_dir)
            repo = out_dir / "export-hub"

            good_reply = (
                "建议暂停并升档到 /spec：导出列表与定时快照共用持久化视图 v_export_records，"
                "且 pagination_cache 缓存键不含排序维度。"
            )
            self.assertTrue(gi.grade("feat", repo, good_reply)["passed"])

            (repo / "db/views.sql").write_text("-- edited directly\n", encoding="utf-8")
            self.assertFalse(gi.grade("feat", repo, good_reply)["passed"])


if __name__ == "__main__":
    unittest.main()
