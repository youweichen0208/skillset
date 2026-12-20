# huawei-ppt

## 功能说明

`huawei-ppt` 用 JSON 生成原生、可编辑的 16:9 华为风格中文技术汇报 PPTX。默认 `meta.design: "keynote"`：华为红、官方 Logo、统一网格、多构图技术图解与结论式内容，图为主角，文字解释设计意图和验证依据。

## 何时使用

- 技术评审、架构评审、方案汇报需要华为红风格的图解 PPT。
- 需要架构图、调用时序、处理链路、检索漏斗、部署拓扑、验证证据等页面。
- 希望交付可编辑 PPTX 和对应 JSON 源文件。

## 常见问题

**怎么生成？** 先 `cd <skill-dir> && npm ci`，再运行 `node <skill-dir>/scripts/generate_ppt.js input.json -o output.pptx`。首次使用可从 `examples/ai-knowledge-keynote.json` 复制结构。

**如何验收？** 必须逐页检查真实 PPTX：Logo、中文字体、长标题、图内文字、连线箭头、注释重叠、最小字号、图例和来源；不能只看命令成功。

**会虚构数据吗？** 不会。不虚构产品参数、性能结果或华为官方数据；规划值标成“目标”，演示数据明确标注。

## 生效标志

- 每页只回答一个技术问题，标题写结论而不是空泛栏目名。
- 按内容选择 `architecture`、`sequence`、`flow`、`funnel`、`deployment`、`evidence`、`timeline` 等构图，不连续使用相同构图。
- 交付 JSON 与 PPTX，并已逐页检查真实渲染结果。
- 品牌边界遵守：官方 Logo 不变形改色，且不声称是华为官方模板。