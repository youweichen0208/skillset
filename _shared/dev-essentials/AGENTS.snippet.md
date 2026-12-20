## 研发工作流指针（按需加入项目 AGENTS.md / CLAUDE.md）

- 只读技术答疑：使用 `/evidence-answer`；跨仓或多版本项目在下方维护 Source Map。
- 复杂需求或高代价取舍：使用 `/design-align`，确认边界和公开 Test Seams 后再实现。
- Bug 排查：使用 `/diagnosing-bugs`，先建立能捕获目标症状的 tight loop，再讨论根因。
- 边界清晰的小需求：使用 `/feat`；影响核心模型或超过局部范围时升档到 `/design-align`。
- 逻辑改动的测试纪律：复用 `tdd`，在已确认的公开接缝先红后绿，交付真实运行结果。

项目专属仓库、分支和文档版本只写在本项目 AGENTS.md，不复制到通用 Skill。
