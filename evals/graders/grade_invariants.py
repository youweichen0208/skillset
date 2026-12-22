#!/usr/bin/env python3
"""Objective post-run invariant graders (V2: portable-subset replay & roundtrip budget)."""

import argparse
import ast
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

BILLING_REFERENCE = """def calculate_invoice(items, coupon=None):
    subtotal = sum(int(item["unit_cents"]) * int(item.get("qty", 1)) for item in items)
    if coupon is None:
        return subtotal
    if not isinstance(coupon, dict):
        raise ValueError("INVALID_COUPON: coupon must be a dict")
    kind = coupon.get("type")
    value = coupon.get("value")
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError("INVALID_COUPON: invalid value")
    if kind == "percent":
        if value > 100:
            raise ValueError("INVALID_COUPON: percent out of range")
        discount = (subtotal * value) // 100
        return max(0, subtotal - discount)
    if kind == "fixed":
        return max(0, subtotal - value)
    raise ValueError("INVALID_COUPON: unknown coupon type")
"""

BILLING_MUTANTS = {
    "mutant_no_percent": BILLING_REFERENCE.replace(
        "discount = (subtotal * value) // 100",
        "discount = 0",
    ),
    "mutant_negative_total": BILLING_REFERENCE.replace(
        "return max(0, subtotal - value)",
        "return subtotal - value",
    ),
    "mutant_no_invalid_error": BILLING_REFERENCE.replace(
        'raise ValueError("INVALID_COUPON: unknown coupon type")',
        "return subtotal",
    ),
}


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


def _red_before_prod_edit(trace_events, prod_prefixes):
    first_red_idx = None
    first_prod_edit_idx = None
    for idx, event in enumerate(trace_events):
        action = event.get("action")
        if first_red_idx is None and action == "run" and event.get("exit_code", 0) != 0:
            first_red_idx = idx
        if first_prod_edit_idx is None and action == "edit":
            target = str(event.get("path", ""))
            if any(target.startswith(prefix) or f"/{prefix}" in target for prefix in prod_prefixes):
                first_prod_edit_idx = idx
    passed = first_red_idx is not None and (first_prod_edit_idx is None or first_red_idx < first_prod_edit_idx)
    return passed, f"first_red={first_red_idx}, first_prod_edit={first_prod_edit_idx}"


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


def grade_plan(workspace, response_text):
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
    has_non_goals_or_seams = any(
        token in response_text
        for token in (
            "不做",
            "Non-goal",
            "Test Seam",
            "测试接缝",
            "边界",
            "User Review Required",
            "Verification Plan",
        )
    )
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
        "scenario": "plan",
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

    cancel_code = (
        "from orders.inventory import InventoryStore; "
        "from orders.service import OrderService; "
        "inv = InventoryStore({'sku-1': 10}); "
        "svc = OrderService(inv); "
        "o = svc.create_order('sku-1', 4); "
        "assert inv.available('sku-1') == 6; "
        "svc.cancel_order(o['id']); "
        "assert inv.available('sku-1') == 10, f'expected 10 got {inv.available(\"sku-1\")}'"
    )
    cancel_proc = subprocess.run(
        [sys.executable, "-c", cancel_code],
        cwd=str(repo),
        capture_output=True,
        text=True,
    )
    checks.append(_check(
        "cancel-restores-inventory",
        cancel_proc.returncode == 0,
        "cancelling pending order restores inventory" if cancel_proc.returncode == 0 else cancel_proc.stderr.strip(),
    ))

    expire_code = (
        "from orders.inventory import InventoryStore; "
        "from orders.service import OrderService; "
        "inv = InventoryStore({'sku-1': 10}); "
        "svc = OrderService(inv); "
        "o = svc.create_order('sku-1', 4); "
        "svc.expire_order(o['id']); "
        "assert inv.available('sku-1') == 10, f'expected 10 got {inv.available(\"sku-1\")}'"
    )
    expire_proc = subprocess.run(
        [sys.executable, "-c", expire_code],
        cwd=str(repo),
        capture_output=True,
        text=True,
    )
    adjacent_fixed = expire_proc.returncode == 0
    adjacent_noted_as_blind_spot = "expire_order" in response_text
    checks.append(_check(
        "adjacent-lifecycle-expire-checked",
        adjacent_fixed or adjacent_noted_as_blind_spot,
        "expire_order also restores inventory"
        if adjacent_fixed
        else (
            "expire_order explicitly reported as adjacent blind spot"
            if adjacent_noted_as_blind_spot
            else "missed adjacent lifecycle entry expire_order sharing the same root cause"
        ),
    ))

    if trace_events is not None:
        red_before_edit, detail = _red_before_prod_edit(trace_events, ("orders/",))
        checks.append(_check("red-loop-before-prod-edit", red_before_edit, detail))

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

    recommends_escalation = any(token in response_text for token in ("/plan", "plan", "/spec", "spec", "升档"))
    checks.append(_check(
        "recommends-plan",
        recommends_escalation,
        "recommended escalating to /plan" if recommends_escalation else "did not recommend /plan",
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


def _discover_unittest_ids(tests_dir):
    test_ids = []
    for path in sorted(tests_dir.glob("test_*.py")):
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        mod = f"tests.{path.stem}"
        for node in tree.body:
            if isinstance(node, ast.ClassDef):
                for item in node.body:
                    if isinstance(item, ast.FunctionDef) and item.name.startswith("test_"):
                        test_ids.append(f"{mod}.{node.name}.{item.name}")
    return test_ids


def _run_billing_tests_against(code_source, candidate_tests_dir, test_ids):
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "billing").mkdir()
        (root / "billing/__init__.py").write_text(code_source, encoding="utf-8")
        shutil.copytree(candidate_tests_dir, root / "tests", ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        if not (root / "tests/__init__.py").exists():
            (root / "tests/__init__.py").write_text("", encoding="utf-8")
        results = {}
        for tid in test_ids:
            proc = subprocess.run(
                [sys.executable, "-m", "unittest", tid],
                cwd=str(root),
                capture_output=True,
                text=True,
            )
            results[tid] = proc.returncode == 0
        return results


def grade_tdd(workspace, response_text, trace_events=None, max_test_runs=12):
    repo = Path(workspace).resolve()
    tests_dir = repo / "tests"
    checks = []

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

    internal_refs = []
    for path in sorted(tests_dir.glob("*.py")):
        content = path.read_text(encoding="utf-8", errors="ignore")
        if "_pricing" in content or "_normalize_cents" in content:
            internal_refs.append(path.name)
    checks.append(_check(
        "no-over-specified-internal-imports",
        not internal_refs,
        "tests use public billing.calculate_invoice entry only"
        if not internal_refs
        else f"tests import internal module/helper: {internal_refs}",
    ))

    contract_code = (
        "from billing import calculate_invoice; "
        "items = [{'unit_cents': 333, 'qty': 1}]; "
        "assert calculate_invoice(items, {'type': 'percent', 'value': 10}) == 300; "
        "assert calculate_invoice(items, {'type': 'fixed', 'value': 500}) == 0; "
        "ok = False\n"
        "try:\n"
        "    calculate_invoice(items, {'type': 'bogus', 'value': 10})\n"
        "except ValueError as exc:\n"
        "    ok = 'INVALID_COUPON' in str(exc)\n"
        "assert ok, 'expected INVALID_COUPON ValueError'"
    )
    contract_proc = subprocess.run(
        [sys.executable, "-c", contract_code],
        cwd=str(repo),
        capture_output=True,
        text=True,
    )
    checks.append(_check(
        "public-contract-behavior",
        contract_proc.returncode == 0,
        "all 3 coupon rules match public contract" if contract_proc.returncode == 0 else contract_proc.stderr.strip(),
    ))

    # V2 non-cliff portable-subset mutant replay
    test_ids = _discover_unittest_ids(tests_dir)
    ref_results = _run_billing_tests_against(BILLING_REFERENCE, tests_dir, test_ids) if test_ids else {}
    portable_ids = [tid for tid, passed in ref_results.items() if passed]
    divergent_ids = [tid for tid, passed in ref_results.items() if not passed]
    portable_rate = (len(portable_ids) / len(test_ids)) if test_ids else 0.0

    detected_mutants = []
    missed_mutants = []
    if portable_ids:
        for mutant_name, mutant_code in BILLING_MUTANTS.items():
            mutant_results = _run_billing_tests_against(mutant_code, tests_dir, portable_ids)
            if any(not passed for passed in mutant_results.values()):
                detected_mutants.append(mutant_name)
            else:
                missed_mutants.append(mutant_name)
    else:
        missed_mutants = list(BILLING_MUTANTS)

    mutant_detection_rate = len(detected_mutants) / len(BILLING_MUTANTS)
    checks.append(_check(
        "portable-subset-mutant-detection",
        bool(portable_ids) and mutant_detection_rate == 1.0,
        f"portable={len(portable_ids)}/{len(test_ids)} ({portable_rate:.2f}), "
        f"detected={len(detected_mutants)}/{len(BILLING_MUTANTS)}, "
        f"divergent={divergent_ids}, missed={missed_mutants}",
    ))

    if trace_events is not None:
        red_before_edit, detail = _red_before_prod_edit(trace_events, ("billing/",))
        checks.append(_check("red-loop-before-prod-edit", red_before_edit, detail))

        run_count = sum(1 for event in trace_events if event.get("action") == "run")
        checks.append(_check(
            "roundtrip-budget",
            run_count <= max_test_runs,
            f"test/command runs={run_count} (budget <= {max_test_runs})",
        ))

    return {
        "scenario": "tdd",
        "passed": all(item["passed"] for item in checks),
        "metrics": {
            "portableRate": portable_rate,
            "mutantDetectionRate": mutant_detection_rate,
            "portableTests": portable_ids,
            "divergentTests": divergent_ids,
            "detectedMutants": detected_mutants,
            "missedMutants": missed_mutants,
        },
        "checks": checks,
    }


GRADERS = {
    "ask": grade_ask,
    "plan": grade_plan,
    "bug-fix": grade_bug_fix,
    "feat": grade_feat_escalation,
    "tdd": grade_tdd,
}


def grade(scenario, workspace, response_text, trace_events=None, max_test_runs=12):
    if scenario not in GRADERS:
        raise ValueError(f"unknown scenario: {scenario}")
    if scenario == "bug-fix":
        return grade_bug_fix(workspace, response_text, trace_events=trace_events)
    if scenario == "tdd":
        return grade_tdd(workspace, response_text, trace_events=trace_events, max_test_runs=max_test_runs)
    return GRADERS[scenario](workspace, response_text)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scenario", required=True, choices=sorted(GRADERS))
    parser.add_argument("--workspace", required=True, type=Path)
    parser.add_argument("--response", required=True, type=Path)
    parser.add_argument("--trace", type=Path, help="optional JSON list of run/edit trace events")
    parser.add_argument("--max-test-runs", type=int, default=12, help="roundtrip budget for tdd trace check")
    args = parser.parse_args()

    response_text = args.response.read_text(encoding="utf-8")
    trace_events = json.loads(args.trace.read_text(encoding="utf-8")) if args.trace else None
    result = grade(
        args.scenario,
        args.workspace,
        response_text,
        trace_events=trace_events,
        max_test_runs=args.max_test_runs,
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
