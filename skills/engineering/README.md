# Engineering

日常代码工作流技能。

## User-invoked

仅由用户显式触发（Claude Code：`disable-model-invocation: true`；Codex：`agents/openai.yaml` 中 `policy.allow_implicit_invocation: false`）。

- **[ask](./ask/SKILL.md)**：只读证据核查与版本对齐。
- **[plan](./plan/SKILL.md)**：复杂需求的设计对齐与 Test Seams 确认。
- **[bug-fix](./bug-fix/SKILL.md)**：证据驱动的 Bug 诊断与最小修复。
- **[feat](./feat/SKILL.md)**：边界清晰的小需求直出。
- **[init-agents](./init-agents/SKILL.md)**：为新 Workspace 初始化或增量蒸馏自包含 `AGENTS.md`。

## Model-invoked

模型或用户均可触发（用清晰的触发描述让模型主动取用）。

- **[tdd](./tdd/SKILL.md)**：可复用的红→绿测试纪律。
- **[walkthrough](./walkthrough/SKILL.md)**：代码改动后的 Antigravity 风格交付与验证报告。