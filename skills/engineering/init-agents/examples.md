# `init-agents` 正反示例

## 示例 1：为新建 Workspace 初始化 `AGENTS.md`

### GOOD
- 先检查 `git status --short`，读取仓库实际的 `pyproject.toml`、`Makefile` 与 `src/`、`tests/` 目录。
- 将探测到的真实命令（如 `uv run pytest`、`uv run ruff check .`）与真实模块目录填入 [references/agents-template.md](references/agents-template.md)。
- 完整保留自包含的 **Plan → TDD → Walkthrough** 三段协作规范，未安装外部 Skill 的 Agent 进仓即可执行。
- 省略尚未存在的 `docs/` 指针，避免生成死链；最后核对所有引用的路径与命令全部真实存在。

### BAD
- 直接把带 `<npm run test:e2e>`、`docs/architecture.md` 占位符的空壳模板原样写入 `AGENTS.md`。
- 在没有前端 UI 的纯后端 CLI 仓库里硬塞大段前端组件目录，或凭空编造不存在的 `npm run lint` 命令。
- 只写了“请按 Plan 和 Walkthrough 规范开发”，未把具体字段（Scope/Non-Goals、文件级改动、实测验证表）写进 `AGENTS.md`，导致换用其他 Agent 时标准失效。

---

## 示例 2：阶段性大迭代后蒸馏 Plan & Walkthrough

### GOOD
- 对比当前仓库真实文件，彻底删除旧版 `AGENTS.md` 中已经移除的模块路径、废弃协议号和失效测试脚本。
- 将 5 份 Plan 与 30+ 节 Walkthrough 压缩为：
  1. `AGENTS.md`（~90 行）：高信号核心契约（如打包防回归插件、安全白名单、不重写架构红线）、现行入口表、Plan/Walkthrough 规范与门禁命令；
  2. `docs/ide-architecture.md` 与 `docs/e2e-verification.md`（按需读取）：完整架构图、选型实测数据与分模块 E2E 验收矩阵，由 `AGENTS.md` 顶部指针精准触发。
- 核对零死链后通过 `git diff --check`。

### BAD
- 把 200 KB 的会话 `walkthrough.md` 流水账和 5 份历史 Plan 原文整段粘贴进 `AGENTS.md`，造成每轮对话上下文严重膨胀。
- 只追加新段落、不删除旧段落，导致新旧两套架构描述在 `AGENTS.md` 里互相打架。
- 往仓库写入临时的 `walkthrough.md` 污染 Git 工作区。
