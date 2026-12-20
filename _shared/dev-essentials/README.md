# Dev Essentials

研发工作流集合：4 个用户显式入口和 1 个可复用测试纪律。各 Skill 已平铺到 `engineering/`，不再保留嵌套来源包副本。

## 入口与复用关系

- `engineering/evidence-answer`：只读证据核查，旧别名 `/ask`。
- `engineering/design-align`：复杂需求设计对齐，旧别名 `/plan`。
- `engineering/diagnosing-bugs`：失败回路与根因诊断，旧别名 `/bug-fix`。
- `engineering/feat`：小需求最小实现；复杂任务升档到 `design-align`。
- `engineering/tdd`：由上述写代码流程复用，也可直接调用。

`design-align`、`diagnosing-bugs`、`feat` 和 `evidence-answer` 的 `examples.md` 采用“场景 → BAD → 危险信号 → GOOD”的教学结构。实际使用中遇到新的失败模式，优先补充对应案例，不在主文件重复堆禁令。

## 项目配置

- `AGENTS.snippet.md`：可选的项目级工作流指针。
- `SOURCE_MAP.template.md`：仅跨仓、多版本项目使用；记录去哪找证据，不复制手册正文。

安装、来源与目录规则统一见根 `README.md`。TDD 上游版本与本地修改见 `sources.lock.json` 和 `_sources/mattpocock-skills/PATCH.md`。
