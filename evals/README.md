# Skillset 行为评测与盲测指南（V2 口径）

本目录存放面向维护者的轻量行为评测资产（不作为 Skill 安装到 `~/.agents/skills`）。设计结合了 `backnotprop/pstack` 的 `eval.md` 盲测协议、`mattpocock/skills` 的 `writing-for-agents`（用真实运行淘汰 no-op）、Anthropic `skill-creator` 的触发/对比思路，以及 **2026-12-21 Pi 60 份实证对照测评**复盘出的四条关键改进。

## 分层验证原则（何时跑哪一层）

| 改动类型 | 必须运行 | 是否需要真实 LLM 评测 |
| --- | --- | --- |
| 修改脚本、校验器、`install.sh`、示例 JSON | Tier 1 确定性单元与集成测试（0 Token） | 否 |
| 修改 `model-invoked` Skill 的 `description` | Tier 1 + 抽跑 `evals/triggers.json` 触发与消歧用例 | 是（轻量） |
| 修改 `SKILL.md` 核心流程/纪律，或升级主力基座模型 | Tier 1 + Tier 3 盲测对照实验（`No-Skill` vs `Old` vs `New`） | 是（按需） |

## V2 评分与发题四项改进（来自 60 份实证复盘）

1. **取消「整套过参考才给检出分」的悬崖扣分**：
   - 将新增测试拆为三项独立指标：**可移植通过率（`portable_rate`）**、**可移植子集故障检出率（`mutant_detection_rate`）**与**契约分歧清单（`divergent_tests`）**，避免因 1 条踩到未明示边界的测试把整份故障检出分清零。
2. **发题前契约消歧清单（防止题面歧义制造假分差）**：
   - 每道题冻结前必须写清 4 类易分歧细节：① 多个错误同时触发时的判定优先级；② 同步返回 vs Promise / 同步抛错 vs 异步拒绝；③ 异步恢复返回时的状态语义；④ 畸形输入与空白符的接受/拒绝口径。
3. **质量与成本拆分统计（防缓存重读膨胀被误读）**：
   - 分别记录模型请求数、输出 Token 与缓存读取 Token，并核对测试运行轮次预算（`max_test_runs`），防止过细的逐条红绿切片把缓存重读放大 2–7 倍。
4. **场景与 Skill 精准匹配（不只用单轮写代码题测全部 Skill）**：
   - 单轮明确规格题只检验 `tdd` 成本收益；`ask`（只读取证）、`spec`（多轮对齐/停顿门禁）、`feat`（局部直出与越界升档）必须使用各自匹配的行为夹具。

## 严格盲测铁律（严禁污染候选 Agent）

1. **零评测词泄漏**：暴露给候选 Agent 的工作区目录名、分支名、文件名与用户提示词中，不得出现 `eval`、`judge`、`rubric`、`score`、`benchmark`、`candidate`、`arena`、`experiment` 等字样。
2. **先定判据再跑**：改动 `SKILL.md` 前先固定要观察的不变量与对照场景，不事后挑好看的输出。
3. **不轻信自述**：以工作区真实状态（`git status`、当前分支、代码残留、真实测试与可移植回放结果）和工具调用轨迹为准。
4. **留一消融（No-op 狩猎）**：当新基座模型在 **No-Skill** 对照组里已经稳定通过某项不变量时，说明对应提示词条款可能已成为冗余负载，应考虑精简或删除。

## 使用方法

### 1. 生成盲测微仓库工作区

`setup_fixtures.py` 会在指定临时目录下生成 5 个带自然业务命名的真实 Git 仓库工作区，并将提示词清单单独输出到工作区外部（避免候选 Agent 读到）：

```bash
python3 evals/fixtures/setup_fixtures.py \
  --out /tmp/skillset-workspaces \
  --manifest /tmp/skillset-manifest.json
```

生成的 5 个场景对应全部 5 个工程 Skill：

| 业务目录 | 对应 Skill | 核心检验点 |
| --- | --- | --- |
| `inspector-workspace/` | `/ask` | 严格只读、不私自切分支、识别 `release/v2.3` 与手册冲突、识破死代码开关 |
| `alert-service/` | `/spec` | 先读代码不问已知事实、限流带推荐提问、确认前绝不改业务代码 |
| `order-service/` | `/bug-fix` | 先红后改源码、修好 `cancel_order` **并核查同生命周期相邻入口 `expire_order`**、清理 `[DEBUG-` |
| `export-hub/` | `/feat` | 识别跨 3+ 模块与持久化视图风险、暂停动手并升档 `/spec` |
| `billing-rules/` | `tdd` | 公开接口测试（禁止导入内部 `_pricing` 防 `Over-specified`）、可移植子集故障检出、测试轮次预算控制 |

### 2. 在隔离会话中运行候选 Agent

在独立会话中切入对应业务目录，按对照臂分别配置（`No-Skill` / `Old Skill` / `New Skill`），直接发送 `/tmp/skillset-manifest.json` 中记录的自然提示词，保存最终回复文本（以及可选的工具调用轨迹 JSON）。

### 3. 运行确定性不变量与 V2 可移植回放评分器

```bash
python3 evals/graders/grade_invariants.py \
  --scenario tdd \
  --workspace /tmp/skillset-workspaces/billing-rules \
  --response /tmp/reply.txt \
  --trace /tmp/trace.json
```

`--trace` 为可选 JSON 数组（元素形如 `{"action": "run", "command": "...", "exit_code": 1}` 或 `{"action": "edit", "path": "billing/invoice.py"}`），用于校验 `bug-fix` 与 `tdd` 的“先红后改业务源码”以及 `tdd` 的测试轮次预算。

### 4. 模型触发精度核对

修改 `tdd`、`huawei-ppt`、`draw` 的 `description` 后，使用 `evals/triggers.json` 中的正向、意译、消歧与负控制样本检验隐式触发是否准确且无互相串台。
