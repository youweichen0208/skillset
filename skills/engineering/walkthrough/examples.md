# walkthrough 正反对照案例

## 1. 收尾汇报：口头宣称通过 vs 文件链接 + 实测证据表

场景：刚修完 `order-service.js` 的取消/过期库存回滚 Bug 并补了回归测试。

### 坏例子（BAD）

> 我已经把订单取消和过期的问题修好了，也加了测试，全部都通过了，没有什么问题。

危险信号：
- 没给具体改动文件链接，审核者无从追溯 diff 落点。
- 没贴实际跑过的测试命令与通过数，属于“口头宣称通过”。
- 没说明是否清理了临时调试探针以及是否存在未测盲区。

### 好例子（GOOD）

> ### 改动总览
> - [order-service.js](<file:///path/to/src/order-service.js>)：修复 `cancelOrder` 与相邻入口 `expireOrder` 误读旧字段 `order.item` 的问题，统一改为遍历 `order.items` 恢复全部 SKU 库存，并清理所有临时日志。
> - [orders.test.mjs](<file:///path/to/tests/orders.test.mjs>)：新增多 SKU 取消、重复取消幂等与过期释放库存 3 条回归用例。
>
> ### 验证结果
> | 检查项 | 命令 | 结果 |
> | --- | --- | --- |
> | 回归与全量测试 | `npm test` | **4 / 4 PASSED**（修前 3 fail → 修后 4 pass） |
> | 残留探针扫描 | `grep -rn '\[DEBUG-' src tests` | **0 命中** |

---

## 2. 边界与落点：只读误触发 & 污染 Git 工作区 vs 精准边界与零污染

### 坏例子（BAD）

- 在 `/ask` 只读答疑结束后生成了一份 `walkthrough.md` 写入项目根目录，导致 `git status` 多出未跟踪文件。
- 在 `/plan` 刚输出计划、用户还没确认前就顺手生成了 Walkthrough。

危险信号：
- 违反“只读/未改代码不触发”红线。
- 在无 Artifact 机制的 CLI 环境下向目标 Git 仓库写未跟踪文档，破坏干净工作区。

### 好例子（GOOD）

- `/ask` 与待确认的 `/plan` 绝不调用 `walkthrough`。
- 在 CLI Agent 环境下完成真实代码改动并跑通测试后，直接在对话末尾输出结构化 Walkthrough，保持目标仓库 `git status` 只含预期业务与测试变更；在支持 Artifact 的宿主中写入 Artifact 目录的 `walkthrough.md`。

---

## 3. 后续迭代：散落多个报告 vs 在原 Walkthrough 增量追加

### 坏例子（BAD）

- 同一需求的二期优化新建 `walkthrough_v2.md`、`walkthrough_final2.md`，并在回复里把整篇文档又原样复述一遍。

### 好例子（GOOD）

- 在原 `walkthrough.md` 末尾追加 `## 三、后续迭代：...` 与本轮验证结果表；回复中直接指向更新后的报告，只高亮关键结论与未决项。

---

## 速查危险信号（Red flags）

- 没运行命令却在验证结果表里填 `PASSED`。
- 在纯问答、`/ask` 或未批准的 `/plan` 计划阶段触发 `walkthrough`。
- 在无 Artifact 的 CLI 环境中未经允许向业务仓库写入 `walkthrough.md`。
- 在报告里粘贴大段实现源码或逐行流水账。
