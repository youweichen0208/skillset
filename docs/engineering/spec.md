# spec

## 功能说明

`/spec` 是写代码前的低摩擦设计对齐与评审流程。它先自主查代码，再用少量高价值问题确认边界与取舍，交付一份 **Antigravity 4 节结构计划**（`Goal Description`、`User Review Required`、`Proposed Changes`、`Verification Plan` 含公开 `Test Seams`），获确认后按 `tdd` 竖向切片落地。

## 何时使用

- 复杂需求、性能优化、跨模块重构或多方案权衡，改错代价高、AI 猜不准。
- 需要先置顶确认关键取舍、明确不做红线（Non-goals）、意图级改动范围与公开 Test Seams 再动手。
- 小需求如果波及核心数据模型、共享视图/缓存契约、3 个以上核心模块或存在明显权衡，也会从 `feat` 升档到这里。

| 你的情况 | 去哪里 |
| --- | --- |
| 边界清晰的小改动 | [`feat`](./feat.md) |
| 先查证据不改代码 | [`ask`](./ask.md) |
| 计划确认后的测试纪律 | [`tdd`](./tdd.md) |
| 多层架构或正式评审配图 | [`draw`](../visualization/draw.md) |

## 常见问题

**为什么要先查代码再提问？** 能从代码库查到的事实一律不问用户；提问预算最多 2 轮、每轮 3 题、总量 6 题，每题附推荐方案和一句话理由。

**计划要写多长、要不要存成文档？** 采用双档弹性控制：普通需求轻量版约 ≤ 150 行（省略诊断表）；复杂排障或分轨重构可按需展开取证诊断与分轨 Track。默认只在对话中交付，仅当你明确要求保存时才写入指定 Markdown 文件；完整排版范本按需见 `references/plan-template.md`。

**`Proposed Changes` 会不会写满冗长伪代码？** 不会。`[NEW]` / `[MODIFY]` / `[DELETE]` 只说明问题、意图与不变边界，严禁贴大段实现伪代码和字段类型表。

## 生效标志

- 只问高代价业务问题，每题带推荐答案，且不超过提问预算。
- 计划具备 `Goal Description`、`User Review Required`（含 `IMPORTANT` 决策与 `WARNING` 明确不做）、意图级 `Proposed Changes` 与 `Verification Plan`（含公开 `Test Seams` 与验证命令）。
- 输出计划后停下来等确认，确认前不改代码。
- 落地时拆成 2~4 个可独立验证的小步骤，且在正式写业务代码前先加载并执行 `tdd`（按行为接缝先红后绿）。
