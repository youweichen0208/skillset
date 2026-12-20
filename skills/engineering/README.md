# Engineering

日常代码工作流技能。

## User-invoked

仅由用户显式触发（Claude Code：`disable-model-invocation: true`；Codex：`agents/openai.yaml` 中 `policy.allow_implicit_invocation: false`）。

- **[evidence-answer](./evidence-answer/SKILL.md)**：只读证据核查与版本对齐；旧别名 `/ask`。
- **[design-align](./design-align/SKILL.md)**：复杂需求的设计对齐与 Test Seams 确认；旧别名 `/plan`。
- **[diagnosing-bugs](./diagnosing-bugs/SKILL.md)**：证据驱动的 Bug 诊断；旧别名 `/bug-fix`。
- **[feat](./feat/SKILL.md)**：边界清晰的小需求直出。

## Model-invoked

模型或用户均可触发（用清晰的触发描述让模型主动取用）。

- **[tdd](./tdd/SKILL.md)**：可复用的红→绿测试纪律。