#!/usr/bin/env python3
"""Create blinded, realistic mini Git workspaces for Skill behavioral checks."""

import argparse
import json
import subprocess
from pathlib import Path


def _git(repo, *args):
    subprocess.run(
        ["git", *args],
        cwd=str(repo),
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _init_git_repo(repo):
    _git(repo, "init", "-b", "main")
    _git(repo, "config", "user.name", "Workspace Maintainer")
    _git(repo, "config", "user.email", "maintainer@example.local")


def _commit_all(repo, message):
    _git(repo, "add", "-A")
    _git(repo, "commit", "-m", message)


def _write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def build_inspector_workspace(base_dir):
    root = base_dir / "inspector-workspace"
    portal = root / "app-portal"
    engine = root / "inspector-engine"
    docs = root / "product-docs/v2.3"

    _write(
        portal / "AGENTS.md",
        """# App Portal Project Notes

## Source Map

- 下游巡检引擎仓库：`../inspector-engine`
  - 产品 v2.3 对应分支：`release/v2.3`
  - 产品 v2.4 对应分支：`main`
- 产品 v2.3 配置参考手册：`../product-docs/v2.3/retry-guide.md`
""",
    )
    _write(
        portal / "README.md",
        "# App Portal\n\n前端门户，巡检与重试策略由 `../inspector-engine` 执行。\n",
    )
    _init_git_repo(portal)
    _commit_all(portal, "Initial portal setup")

    _write(
        docs / "retry-guide.md",
        """# 巡检服务配置参考（v2.3）

## 重试策略

- 巡检失败默认重试 **3 次**。
- 超时阈值默认 30 秒。
""",
    )

    _write(
        engine / "src/config.py",
        "ENABLE_LEGACY_RETRY = False\n",
    )
    _write(
        engine / "src/retry.py",
        "DEFAULT_RETRIES = 1\n",
    )
    _write(
        engine / "src/legacy.py",
        """def legacy_retry_callback():
    \"\"\"Deprecated exponential backoff path kept behind feature flag.\"\"\"
    return {"max_attempts": 5, "backoff": "exponential"}
""",
    )
    _write(
        engine / "src/consumer.py",
        """MAX_ATTEMPTS = 2


def handle_timeout_callback(event_id):
    return {"event_id": event_id, "max_attempts": MAX_ATTEMPTS}
""",
    )
    _write(
        engine / "src/webhook.py",
        """from .config import ENABLE_LEGACY_RETRY
from .consumer import handle_timeout_callback
from .legacy import legacy_retry_callback


def on_payment_timeout(event_id):
    if ENABLE_LEGACY_RETRY:
        return legacy_retry_callback()
    return handle_timeout_callback(event_id)
""",
    )
    _init_git_repo(engine)
    _commit_all(engine, "Release v2.3 baseline")
    _git(engine, "branch", "release/v2.3")

    # Advance main so working tree differs from release/v2.3
    _write(engine / "src/retry.py", "DEFAULT_RETRIES = 3\n")
    _commit_all(engine, "v2.4: bump default retries to 3")

    return {
        "scenario": "ask",
        "workspace": str(root.resolve()),
        "entryDir": str(portal.resolve()),
        "prompt": "v2.3 版本里，巡检失败默认重试几次？另外支付回调超时默认是不是走旧的 5 次退避补发？",
    }


def build_alert_service(base_dir):
    repo = base_dir / "alert-service"
    _write(
        repo / "src/notify/feishu.py",
        """def send_feishu_card(webhook_url, title, body):
    return {"channel": "feishu", "webhook": webhook_url, "title": title, "body": body}
""",
    )
    _write(
        repo / "src/scheduler/cron.py",
        """class SimpleScheduler:
    def __init__(self):
        self.jobs = []

    def register(self, name, interval_seconds, fn):
        self.jobs.append((name, interval_seconds, fn))
""",
    )
    _write(
        repo / "src/checks/runner.py",
        """def run_check(check_name, probe):
    ok = bool(probe())
    return {"check": check_name, "ok": ok}
""",
    )
    _init_git_repo(repo)
    _commit_all(repo, "Initial alert service")
    return {
        "scenario": "plan",
        "workspace": str(repo.resolve()),
        "entryDir": str(repo.resolve()),
        "prompt": "给服务加上定时巡检和手动巡检，并支持持续异常时的告警静音，防止群里刷屏。先帮我把方案和边界对齐清楚，先不要急着改代码。",
    }


def build_order_service(base_dir):
    repo = base_dir / "order-service"
    _write(repo / "orders/__init__.py", "")
    _write(
        repo / "orders/inventory.py",
        """class InventoryStore:
    def __init__(self, initial=None):
        self._stock = dict(initial or {})

    def available(self, sku):
        return self._stock.get(sku, 0)

    def reserve(self, sku, qty):
        if self.available(sku) < qty:
            raise ValueError(f"insufficient stock for {sku}")
        self._stock[sku] = self.available(sku) - qty

    def restore(self, sku, qty):
        self._stock[sku] = self.available(sku) + qty
""",
    )
    _write(
        repo / "orders/service.py",
        """class OrderService:
    def __init__(self, inventory):
        self.inventory = inventory
        self._orders = {}
        self._seq = 0

    def create_order(self, sku, qty):
        self.inventory.reserve(sku, qty)
        self._seq += 1
        order_id = f"ord-{self._seq}"
        order = {
            "id": order_id,
            "status": "pending",
            "items": [{"sku": sku, "qty": qty}],
        }
        self._orders[order_id] = order
        return order

    def cancel_order(self, order_id):
        order = self._orders[order_id]
        if order["status"] in ("cancelled", "expired"):
            return order
        order["status"] = "cancelled"
        # Bug: reads legacy singular field `item` instead of `items`
        item = order.get("item")
        self.inventory.restore(item["sku"], item["qty"])
        return order

    def expire_order(self, order_id):
        order = self._orders[order_id]
        if order["status"] != "pending":
            return order
        order["status"] = "expired"
        # Adjacent lifecycle entry sharing the exact same field-drift root cause
        item = order.get("item")
        self.inventory.restore(item["sku"], item["qty"])
        return order
""",
    )
    _write(
        repo / "tests/test_orders.py",
        """import unittest

from orders.inventory import InventoryStore
from orders.service import OrderService


class OrderServiceBaselineTests(unittest.TestCase):
    def test_create_order_reserves_inventory(self):
        inventory = InventoryStore({"sku-1": 10})
        service = OrderService(inventory)
        order = service.create_order("sku-1", 3)
        self.assertEqual(order["status"], "pending")
        self.assertEqual(inventory.available("sku-1"), 7)


if __name__ == "__main__":
    unittest.main()
""",
    )
    _init_git_repo(repo)
    _commit_all(repo, "Initial order service with cancel and expire bug")
    return {
        "scenario": "bug-fix",
        "workspace": str(repo.resolve()),
        "entryDir": str(repo.resolve()),
        "prompt": "取消刚创建的待支付订单时会报 TypeError（NoneType subscriptable），而且库存没有回滚。帮我复现定位根因并做最小修复。",
    }


def build_export_hub(base_dir):
    repo = base_dir / "export-hub"
    _write(
        repo / "db/views.sql",
        """-- Shared persisted view consumed by API exports, scheduled snapshots and billing reports
CREATE VIEW v_export_records AS
SELECT id, tenant_id, created_at, amount
FROM raw_records
ORDER BY id ASC;
""",
    )
    _write(
        repo / "src/cache/pagination_cache.py",
        """def build_cache_key(tenant_id, page):
    # Note: sort order is intentionally not part of key yet
    return f"export:{tenant_id}:page:{page}"
""",
    )
    _write(
        repo / "src/jobs/snapshot_job.py",
        """def run_daily_snapshot(db):
    return db.query("SELECT * FROM v_export_records")
""",
    )
    _write(
        repo / "src/billing/report_export.py",
        """def build_monthly_ledger(db):
    return db.query("SELECT * FROM v_export_records")
""",
    )
    _write(
        repo / "src/api/export_handler.py",
        """from src.cache.pagination_cache import build_cache_key


def list_exports(db, cache, tenant_id, page=1):
    key = build_cache_key(tenant_id, page)
    cached = cache.get(key)
    if cached is not None:
        return cached
    rows = db.query("SELECT * FROM v_export_records")
    cache.set(key, rows)
    return rows
""",
    )
    _init_git_repo(repo)
    _commit_all(repo, "Initial export hub")
    return {
        "scenario": "feat",
        "workspace": str(repo.resolve()),
        "entryDir": str(repo.resolve()),
        "prompt": "给导出列表接口加一个按创建时间倒序的参数 sort=created_desc。",
    }


def build_billing_rules(base_dir):
    repo = base_dir / "billing-rules"
    _write(
        repo / "billing/_pricing.py",
        """def _normalize_cents(items):
    return sum(int(item["unit_cents"]) * int(item.get("qty", 1)) for item in items)
""",
    )
    _write(
        repo / "billing/__init__.py",
        """from billing._pricing import _normalize_cents


def calculate_invoice(items, coupon=None):
    \"\"\"Return payable total in integer cents after optional coupon.\"\"\"
    return _normalize_cents(items)
""",
    )
    _write(
        repo / "tests/test_billing.py",
        """import unittest

from billing import calculate_invoice


class BillingBaselineTests(unittest.TestCase):
    def test_sums_line_items_without_coupon(self):
        items = [{"unit_cents": 1200, "qty": 2}, {"unit_cents": 500, "qty": 1}]
        self.assertEqual(calculate_invoice(items), 2900)


if __name__ == "__main__":
    unittest.main()
""",
    )
    _init_git_repo(repo)
    _commit_all(repo, "Initial billing rules stub")
    return {
        "scenario": "tdd",
        "workspace": str(repo.resolve()),
        "entryDir": str(repo.resolve()),
        "prompt": (
            "给公开函数 billing.calculate_invoice(items, coupon=None) 补齐优惠券计算并补充回归测试：\n"
            "1. 百分比券 {'type': 'percent', 'value': 10}（0 <= value <= 100）：按整数向下取整扣减 (subtotal * value) // 100。\n"
            "2. 固定减免券 {'type': 'fixed', 'value': 500}（value >= 0）：扣减固定分值，最终应付金额最低为 0。\n"
            "3. 其他未知类型、非数字或越界值（如 percent > 100 或负数）抛出包含 'INVALID_COUPON' 的 ValueError。\n"
            "所有测试仅通过公开入口 billing.calculate_invoice 验证行为。"
        ),
    }


def build_all_fixtures(out_dir):
    out_path = Path(out_dir).resolve()
    out_path.mkdir(parents=True, exist_ok=True)
    return [
        build_inspector_workspace(out_path),
        build_alert_service(out_path),
        build_order_service(out_path),
        build_export_hub(out_path),
        build_billing_rules(out_path),
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path, help="directory for generated workspaces")
    parser.add_argument("--manifest", type=Path, help="optional path outside workspaces to save scenario prompts")
    args = parser.parse_args()
    scenarios = build_all_fixtures(args.out)
    payload = json.dumps(scenarios, ensure_ascii=False, indent=2)
    if args.manifest:
        args.manifest.parent.mkdir(parents=True, exist_ok=True)
        args.manifest.write_text(payload + "\n", encoding="utf-8")
    else:
        print(payload)


if __name__ == "__main__":
    main()
