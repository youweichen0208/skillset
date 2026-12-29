# Skillset 触发评测

本目录保存 `model-invoked` Skill 的隐式触发样本，不随 `install.sh` 安装。当前唯一资产是 `triggers.json`，用于检查 `huawei-ppt` 与 `draw` 的触发、意译、消歧和负控制行为。

## 样本结构

`triggers.json` 的 `modelInvokedSkills` 必须与校验器的 `MODEL_INVOKED` 一致。`cases` 固定包含 7 个样本：

| 类别 | 数量 | 核对目标 |
| --- | --- | --- |
| `positive-direct` | 2 | 明确请求分别触发对应 Skill |
| `positive-paraphrase` | 1 | 未直接说出 Skill 名称时仍能识别意图 |
| `disambiguation` | 2 | 演示文稿与手绘配图同时相关时选择正确能力 |
| `negative-control` | 2 | 普通文字修改或概念解释不触发任何 Skill |

每个样本的 `expected` 列出应触发的 Skill，`forbidden` 列出不得触发的 Skill；负控制的两个字段共同要求零触发。

## description 变更后的核对

1. 运行 `python3 -m unittest discover -s tests -v`，确认样本 JSON、Skill 覆盖和消歧/负控制结构通过确定性测试。
2. 修改任一 Skill 的 `description` 后，在隔离会话中逐条发送 `prompt`，记录实际触发的 Skill。
3. 核对实际结果与 `expected`、`forbidden` 完全一致，重点检查架构配图与架构演示文稿不会互相串台；若不一致，调整描述后重跑全部 7 个样本，而不是只重跑失败项。
