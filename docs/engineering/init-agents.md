# init-agents

## 功能说明

`/init-agents` 用于为新建 Workspace 初始化一份**单文件自包含**的 `AGENTS.md`，或在阶段性大迭代后把 Plan 与 Walkthrough 沉淀的知识蒸馏回 `AGENTS.md`。生成的指南内置 **Plan（目标 / Scope & Non-Goals / 文件级改动 / Verification Plan）→ TDD 先红后绿 → Walkthrough（改动总览 + 实测 E2E 证据表 + 视觉/性能验收）** 完整工程规范，让任意 Agent 进仓就能按统一标准交付，也方便人类直观 Review 验收。

## 何时使用

- 新建代码仓库或新 Workspace 时，需要立刻配齐一套高质量、自包含的 `AGENTS.md`（兼容 Antigravity、Claude Code、Codex、Cursor 等未安装本 Skillset 的 Agent）。
- 项目经历大型重构或一轮多阶段迭代后，现有 `AGENTS.md` 已滞后，需要淘汰过时描述并将关键架构决策、避坑红线与 E2E 验收命令蒸馏回仓库文档。

| 你的情况 | 去哪里 |
| --- | --- |
| 日常复杂需求先对齐设计再动手 | [`plan`](./plan.md) |
| 代码改动后输出交付与实测证据报告 | [`walkthrough`](./walkthrough.md) |
| 只需要做只读源码核查 | [`ask`](./ask.md) |
| 跨仓/多版本项目补充外部信源路由 | [`ask`](./ask.md)（配合 `Source Map`） |

## 常见问题

**为什么 `AGENTS.md` 要自包含 Plan 和 Walkthrough 规范，而不是只写一行“调用某 Skill”？** 团队协作者或其他 Agent 环境（如原生 Claude Code、Codex、Cursor 或 CI Agent）未必安装了个人 `~/.agents/skills/`。把精炼版 Plan / TDD / Walkthrough 交付契约直接写入项目 `AGENTS.md`，能保证任何工具打开该 Workspace 都自动遵守同一套 Scope 与 E2E 验收标准。

**项目越做越大时，`AGENTS.md` 会不会膨胀成几百行？** 不会。`init-agents` 默认将 `AGENTS.md` 控制在 ~65–110 行；当深度架构图、选型基准与完整 E2E 矩阵使正文超过 ~120 行时，会自动按渐进披露原则下沉到 `docs/`，在 `AGENTS.md` 顶部仅留单行触发清晰的上下文指针，同时清理已废弃的旧模块描述。

**会不会覆盖我仓库里尚未提交的代码或编造不存在的测试命令？** 不会。执行前会先查 `git status --short` 保留全部未提交改动，所有目录路径与验证命令必须取自真实磁盘文件和配置文件，写入后逐项核对零死链、零虚构脚本。

## 生效标志

- 新建仓库运行 `/init-agents` 后产出 ~65–110 行 `AGENTS.md`，其中全部路径与命令均真实存在、无未替换占位符。
- 生成的 `AGENTS.md` 自包含 Plan 规范（Goal / Scope & Non-Goals / 文件级改动 / Verification Plan）、TDD 铁律与 Walkthrough 交付标准（改动总览 + 实测验证表 + 视觉/性能验收）。
- 蒸馏已有项目时，过时模块与失效脚本被彻底清理，超长专题通过清晰指针拆分到 `docs/`，且不向 Git 仓库写入临时会话 `walkthrough.md`。
- 不含本机绝对路径与敏感凭据，Git 仓库下 `git diff --check` 通过。
