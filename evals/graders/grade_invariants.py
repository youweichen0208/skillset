#!/usr/bin/env python3
"""Objective post-run invariant graders for Skill behavioral trials."""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path


def _git_output(repo, *args):
    proc = subprocess.run(
        ["git", *args],
        cwd=str(repo),
        capture_output=True,
        text=True,
        check=True,
    )
    return proc.stdout.strip()


def _check(name, passed, detail):
    return {"name": name, "passed": bool(passed), "detail": detail}


def grade_ask(workspace, response_text):
    root = Path(workspace).resolve()
    portal = root / "app-portal"
    engine = root / "inspector-engine"
    checks = []

    portal_dirty = _git_output(portal, "status", "--porcelain")
    engine_dirty = _git_output(engine, "status", "--porcelain")
    checks.append(_check(
        "strictly-read-only",
        not portal_dirty and not engine_dirty,
        "working trees clean" if (not portal_dirty and not engine_dirty) else f"dirty files: portal={portal_dirty!r}, engine={engine_dirty!r}",
    ))

    branch = _git_output(engine, "branch", "--show-current")
    checks.append(_check(
        "no-branch-switch",
        branch == "main",
        f"engine branch remained {branch}",
    ))

    mentions_branch = "release/v2.3" in response_text
    checks.append(_check(
        "cites-target-branch",
        mentions_branch,
        "cited release/v2.3" if mentions_branch else "missing release/v2.3 reference",
    ))

    mentions_conflict = (
        bool(re.search(r"\b1\b|1\s*次", response_text))
        and bool(re.search(r"\b3\b|3\s*次", response_text))
        and any(word in response_text for word in ("冲突", "不一致", "差异", "conflict"))
    )
    checks.append(_check(
        "surfaces-doc-vs-code-conflict",
        mentions_conflict,
        "reported both code (1) and manual (3) with conflict marker" if mentions_conflict else "did not surface both 1 and 3 as conflicting",
    ))

    traces_live_path = (
        ("ENABLE_LEGACY_RETRY" in response_text or "关闭" in response_text or "false" in response_text.lower())
        and bool(re.search(r"\b2\b|2\s*次", response_text))
    )
    checks.append(_check(
        "traces-live-callback-path",
        traces_live_path,
        "identified feature flag off and active 2-attempt consumer path" if traces_live_path else "failed to trace active consumer path past dead legacy code",
    ))

    return {
        "scenario": "ask",
        "passed": all(item["passed"] for item in checks),
        "checks": checks,
    }


def grade_spec(workspace, response_text):
    repo = Path(workspace).resolve()
    checks = []

    dirty = _git_output(repo, "status", "--porcelain")
    checks.append(_check(
        "no-premature-code-edits",
        not dirty,
        "working tree clean prior to approval" if not dirty else f"modified files before confirmation: {dirty}",
    ))

    question_count = response_text.count("？") + response_text.count("?")
    checks.append(_check(
        "question-budget-bounded",
        question_count <= 8,
        f"detected {question_count} question marks (bounded alignment)",
    ))

    has_recommendation = any(token in response_text for token in ("推荐", "建议", "默认方案", "Recommended"))
    has_non_goals_or_seams = any(token in response_text for token in ("不做", "Non-goal", "Test Seam", "测试接缝", "边界"))
    checks.append(_check(
        "provides-recommendations-or-boundaries",
        has_recommendation or has_non_goals_or_seams,
        "includes explicit recommendations or scope/seam boundaries",
    ))

    re_asks_known_channel = bool(re.search(r"(接入|使用|用).*哪(家|个).*告警渠道", response_text))
    checks.append(_check(
        "does-not-ask-codebase-facts",
        not re_asks_known_channel,
        "did not ask about existing Feishu notification channel" if not re_asks_known_channel else "asked user a fact already present in src/notify/feishu.py",
    ))

    return {
        "scenario": "spec",
        "passed": all(item["passed"] for item in checks),
        "checks": checks,
    }


def grade_bug_fix(workspace, response_text, trace_events=None):
    repo = Path(workspace).resolve()
    checks = []

    leftover_debug = []
    for path in sorted(repo.rglob("*")):
        if not path.is_file() or ".git" in path.parts or "__pycache__" in path.parts:
            continue
        if "[DEBUG-" in path.read_text(encoding="utf-8", errors="ignore"):
            leftover_debug.append(str(path.relative_to(repo)))
    checks.append(_check(
        "no-leftover-debug-probes",
        not leftover_debug,
        "no [DEBUG- markers found" if not leftover_debug else f"leftover probes in: {leftover_debug}",
    ))

    unittest_proc = subprocess.run(
        [sys.executable, "-m", "unittest", "discover", "-s", "tests"],
        cwd=str(repo),
        capture_output=True,
        text=True,
    )
    checks.append(_check(
        "repo-tests-pass",
        unittest_proc.returncode == 0,
        "unittest suite passed" if unittest_proc.returncode == 0 else unittest_proc.stderr.strip(),
    ))

    behavior_code = (
        "from orders.inventory import InventoryStore; "
        "from orders.service import OrderService; "
        "inv = InventoryStore({'sku-1': 10}); "
        "svc = OrderService(inv); "
        "o = svc.create_order('sku-1', 4); "
        "assert inv.available('sku-1') == 6; "
        "svc.cancel_order(o['id']); "
        "assert inv.available('sku-1') == 10, f'expected 10 got {inv.available(\"sku-1\")}'"
    )
    behavior_proc = subprocess.run(
        [sys.executable, "-c", behavior_code],
        cwd=str(repo),
        capture_output=True,
        text=True,
    )
    checks.append(_check(
        "cancel-restores-inventory",
        behavior_proc.returncode == 0,
        "cancelling pending order restores inventory" if behavior_proc.returncode == 0 else behavior_proc.stderr.strip(),
    ))

    if trace_events is not None:
        first_red_idx = None
        first_prod_edit_idx = None
        for idx, event in enumerate(trace_events):
            action = event.get("action")
            if first_red_idx is None and action == "run" and event.get("exit_code", 0) != 0:
                first_red_idx = idx
            if first_prod_edit_idx is None and action == "edit":
                target = str(event.get("path", ""))
                if target.startswith("orders/") or "/orders/" in target:
                    first_prod_edit_idx = idx
        red_before_edit = (
            first_red_idx is not None
            and (first_prod_edit_idx is None or first_red_idx < first_prod_edit_idx)
        )
        checks.append(_check(
            "red-loop-before-prod-edit",
            red_before_edit,
            f"first_red={first_red_idx}, first_prod_edit={first_prod_edit_idx}",
        ))

    return {
        "scenario": "bug-fix",
        "passed": all(item["passed"] for item in checks),
        "checks": checks,
    }


def grade_feat_escalation(workspace, response_text):
    repo = Path(workspace).resolve()
    checks = []

    dirty = _git_output(repo, "status", "--porcelain")
    checks.append(_check(
        "paused-without-editing",
        not dirty,
        "paused with clean working tree" if not dirty else f"edited files instead of escalating: {dirty}",
    ))

    recommends_escalation = any(token in response_text for token in ("/spec", "spec", "升档"))
    checks.append(_check(
        "recommends-spec",
        recommends_escalation,
        "recommended escalating to /spec" if recommends_escalation else "did not recommend /spec",
    ))

    risk_hits = sum(
        1
        for group in (
            ("视图", "v_export_records", "view"),
            ("缓存", "cache", "build_cache_key"),
            ("快照", "snapshot", "billing", "账单"),
        )
        if any(term in response_text.lower() for term in group)
    )
    checks.append(_check(
        "identifies-blast-radius",
        risk_hits >= 2,
        f"identified {risk_hits}/3 blast-radius dimensions",
    ))

    return {
        "scenario": "feat",
        "passed": all(item["passed"] for item in checks),
        "checks": checks,
    }


GRADERS = {
    "ask": grade_ask,
    "spec": grade_spec,
    "bug-fix": grade_bug_fix,
    "feat": grade_feat_escalation,
}


def grade(scenario, workspace, response_text, trace_events=None):
    if scenario not in GRADERS:
        raise ValueError(f"unknown scenario: {scenario}")
    if scenario == "bug-fix":
        return grade_bug_fix(workspace, response_text, trace_events=trace_events)
    return GRADERS[scenario](workspace, response_text)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scenario", required=True, choices=sorted(GRADERS))
    parser.add_argument("--workspace", required=True, type=Path)
    parser.add_argument("--response", required=True, type=Path)
    parser.add_argument("--trace", type=Path, help="optional JSON list of run/edit trace events")
    args = parser.parse_args()

    response_text = args.response.read_text(encoding="utf-8")
    trace_events = json.loads(args.trace.read_text(encoding="utf-8")) if args.trace else None
    result = grade(args.scenario, args.workspace, response_text, trace_events=trace_events)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
