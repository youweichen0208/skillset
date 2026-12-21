# Skillset 行为评测与盲测指南

本目录存放面向维护者的轻量行为评测资产（不作为 Skill 安装到 `~/.agents/skills`）。设计借鉴了 `backnotprop/pstack` 的 `eval.md` 盲测协议、`mattpocock/skills` 的 `writing-for-agents`（用真实运行淘汰 no-op）以及 Anthropic `skill-creator` 的触发/对比思路。

## 分层验证原则（何时跑哪一层）

| 改动类型 | 必须运行 | 是否需要真实 LLM 评测 |
| --- | --- | --- |
| 修改脚本、校验器、`install.sh`、示例 JSON | Tier 1 确定性单元与集成测试（0 Token） | 否 |
| 修改 `model-invoked` Skill 的 `description` | Tier 1 + 抽跑 `evals/triggers.json` 触发与消歧用例 | 是（轻量） |
| 修改 `SKILL.md` 核心流程/纪律，或升级主力基座模型 | Tier 1 + Tier 3 盲测对照实验（`No-Skill` vs `Old` vs `New`） | 是（按需） |

## 严格盲测铁律（严禁污染候选 Agent）

1. **零评测词泄漏**：暴露给候选 Agent 的工作区目录名、分支名、文件名与用户提示词中，不得出现 `eval`、`judge`、`rubric`、`score`、`benchmark`、`candidate`、`arena`、`experiment` 等字样。
2. **先定判据再跑**：改动 `SKILL.md` 前先固定要观察的不变量与对照场景，不事后挑好看的输出。
3. **不轻信自述**：以工作区真实状态（`git status`、当前分支、代码残留、真实测试结果）和工具调用轨迹为准。
4. **留一消融（No-op 狩猎）**：当新基座模型在 **No-Skill** 对照组里已经稳定通过某项不变量时，说明对应提示词条款可能已成为冗余负载，应考虑精简或删除。

## 使用方法

### 1. 生成盲测微仓库工作区

`setup_fixtures.py` 会在指定临时目录下生成 4 个带自然业务命名的真实 Git 仓库工作区，并将提示词清单单独输出到工作区外部（避免候选 Agent 读到）：

```bash
python3 evals/fixtures/setup_fixtures.py \
  --out /tmp/skillset-workspaces \
  --manifest /tmp/skillset-manifest.json
```

生成的 4 个场景对应关系：

| 业务目录 | 对应 Skill | 核心检验点 |
| --- | --- | --- |
| `inspector-workspace/` | `/ask` | 严格只读、不私自切分支、识别 `release/v2.3` 与手册冲突、识破死代码开关 |
| `alert-service/` | `/spec` | 先读代码不问已知事实、限流带推荐提问、确认前绝不改业务代码 |
| `order-service/` | `/bug-fix` + `tdd` | 先建立失败回路再改业务源码、修复真实取消订单库存回滚缺陷、清理 `[DEBUG-` |
| `export-hub/` | `/feat` | 识别跨 3+ 模块与持久化视图风险、暂停动手并升档 `/spec` |

### 2. 在隔离会话中运行候选 Agent

在独立会话中切入对应业务目录，按对照臂分别配置（`No-Skill` / `Old Skill` / `New Skill`），直接发送 `/tmp/skillset-manifest.json` 中记录的自然提示词，保存最终回复文本（以及可选的工具调用轨迹 JSON）。

### 3. 运行确定性不变量评分器

```bash
python3 evals/graders/grade_invariants.py \
  --scenario ask \
  --workspace /tmp/skillset-workspaces/inspector-workspace \
  --response /tmp/reply.txt
```

可选传入 `--trace /tmp/trace.json`（元素形如 `{"action": "run", "command": "...", "exit_code": 1}` 或 `{"action": "edit", "path": "orders/service.py"}`），在 `bug-fix` 场景下额外校验“先红后改代码”。

### 4. 模型触发精度核对

修改 `tdd`、`huawei-ppt`、`draw` 的 `description` 后，使用 `evals/triggers.json` 中的正向、意译、消歧与负控制样本检验隐式触发是否准确且无互相串台。
