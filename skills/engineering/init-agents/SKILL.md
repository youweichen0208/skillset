---
name: init-agents
description: "为新 Workspace 初始化或为已有项目增量蒸馏单文件自包含的 AGENTS.md（内置 Plan、Scope、TDD 与 Walkthrough/E2E 验收标准）。"
disable-model-invocation: true
---

# /init-agents — 初始化与蒸馏项目 `AGENTS.md`

`/init-agents` 用于为新建 Workspace 生成一份**单文件自包含、开箱即用**的 `AGENTS.md`，或在阶段性大迭代后把 Plan / Walkthrough 中的长期契约与 E2E 标准蒸馏回 `AGENTS.md`，让任意 Agent（即使未安装本 Skillset）都能按统一的 **Scope → TDD → E2E Walkthrough** 标准高效工作，并让人类直观 Review 验收。

## 1. 先查环境，判定模式

执行前只读扫描目标仓库，**严禁编造任何路径或命令**：

1. 运行 `git status --short`（如在 Git 仓内），完整保留用户已有未提交改动。
2. 探测项目构建与测试脚本（`package.json`、`pyproject.toml`、`Cargo.toml`、`go.mod`、`Makefile`、`.github/workflows/*`）与一级核心目录。
3. 判定执行模式：
   - **新建模式**（目标仓库尚无 `AGENTS.md` 或用户明确要求重建）：读取 [references/agents-template.md](references/agents-template.md)，用真实探测结果填充模板。
   - **蒸馏模式**（已有 `AGENTS.md`，或用户指定了一组本会话/历史 Plan 与 Walkthrough 产物）：逐条比对现行源码，**删除已废弃模块、失效脚本与流水账**，将长期有效的架构边界、避坑红线与 E2E 命令提炼合并。

## 2. 生成或更新单文件自包含 `AGENTS.md`

目标篇幅控制在 **~65–110 行**（高信噪比，避免稀释每轮上下文注意力），必须涵盖以下 5 块内容：

1. **项目定位与按改动查入口**：1–2 句明确产品范围与非目标边界 + 真实存在的模块入口表；跨仓或多版本项目按需附精简 `Source Map`（不写死本机绝对路径）。
2. **核心契约与高频雷区**：仅记录代码与配置本身不会明说的约束（如进程/安全边界、打包坑点、架构取舍与禁用方案），不抄写配置文件全文。
3. **Plan 规范（动手前对齐）**：跨文件功能、排障优化或架构调整前必须先输出结构化 Plan（`Goal & 根因取证`、`Scope / Non-Goals / 待拍板决策附推荐`、文件级 `[NEW]/[MODIFY]/[DELETE]` 意图改动、`Verification Plan` 含公开 `Test Seams` 与精确命令），获批再改代码。
4. **实现、TDD 与真实 E2E 铁律**：保留未提交改动；修 Bug 先复现并写出变红回归测试再修绿；所有通过结论必须基于本轮真实命令输出；UI/布局改动必须验证宽窄屏、明暗主题与真实截图/几何尺寸；持久化改动须重开核盘。
5. **Walkthrough 交付规范（改后直观验收）**：代码/配置改动验证通过后必须输出结构化 Walkthrough——`改动总览`（文件链接 + 改了什么与解决什么问题）、`验证结果表`（`检查项 | 命令 | 实测结果`，未跑项显式标为未验证/盲区）、`视觉或性能实测证据`；不向目标 Git 仓库写入临时会话 `walkthrough.md`。

**渐进披露规则**：当项目成熟导致 `AGENTS.md` 超过 ~120 行时，将深度架构图/选型基准下沉至 `docs/`（如 `docs/architecture.md`、`docs/e2e-verification.md`），在 `AGENTS.md` 顶部仅保留单行触发清晰的上下文指针（写明「改什么时读哪份」）。

## 3. 真实性自检与交付

写入前/后必须完成以下核查（全部通过方为完成）：

1. **零死链与零幻觉脚本**：核对 `AGENTS.md`（及本次拆分出的 `docs/`）中出现的每一个仓库相对路径和命令，确认在磁盘与脚本配置中 100% 真实存在。
2. **零本机泄漏与格式清洁**：不含个人绝对路径与凭据；如为 Git 仓库，运行 `git diff --check` 通过。
3. **简洁汇报**：列出新增/更新的文件链接、最终行数、剔除的过时项（蒸馏模式）以及待用户确认的边界假设（如有）。

*(按需查阅：标准模板见 [references/agents-template.md](references/agents-template.md)，正反示例见 [examples.md](examples.md)，勿在非必要时预读。)*
