---
name: huawei-ppt
description: "制作华为红风格中文技术汇报 PPT，输出可编辑 16:9 PPTX。用于技术评审、方案答辩、汇报演示文稿，以及需要多页结论式标题与图解排版的幻灯片交付。"
---

# Huawei Technical PPT

用 JSON 生成原生、可编辑的华为风格技术汇报 PPTX。默认推荐 `meta.design: "keynote"`：华为红、官方 Logo、统一网格、多构图技术图解和结论式内容。**图是主角，文字解释设计意图、技术关系与验证依据。**

## 质量标准

1. 每页只回答一个技术问题。
   - 标题优先写结论，不写空泛栏目名。例如用“检索与推理解耦，让性能瓶颈可以独立治理”，不用“整体技术架构”。
   - 每页有明确 takeaway；说明文字必须提供设计意图、约束、取舍或证据，不复述节点名称。
   - 不虚构产品参数、性能结果或华为官方数据；规划值标成“目标”，演示数据必须明确标注。

2. 图与文字分工明确。
   - 整体方案用 `architecture`，跨服务时序用 `sequence`，处理链路用 `flow`，部署关系用 `deployment`。
   - 检索缩减用 `funnel`，基线与目标用 `evidence`，验证阶段用 `timeline`。
   - 图内保留组件名和极短标签；解释放在编号锚点、局部标注或底部 callouts。
   - 不连续使用相同构图。复杂架构优先全幅画布，不机械套用“左图 + 右侧灰色卡”。

3. 控制节奏与可读性。
   - 流程 3–5 步，时序 3–6 个角色／消息，架构 2–5 层，路线 3–5 阶段。
   - 华为红强调关键路径和结论，普通结构使用炭黑与蓝灰。
   - 优先精简或拆页，不用过小字号硬塞内容。
   - 推荐叙事：问题定义 → 技术决策 → 整体架构 → 核心链路 → 技术深潜 → 部署可靠性 → 验证证据 → 决策总结。

## 使用方法

1. 从 `examples/ai-knowledge-keynote.json` 复制结构，不要覆盖示例。高级字段见 [references/keynote.md](references/keynote.md)，视觉与内容正反例见 [examples.md](examples.md)。

2. 在 JSON 的 `meta` 中启用新模式：

```json
{
  "meta": {
    "design": "keynote",
    "title": "技术方案名称",
    "author": "技术团队",
    "date": "2026.12",
    "brand": "HUAWEI",
    "footer": "技术方案名称 · 架构评审"
  },
  "slides": []
}
```

3. 首次使用安装局部依赖：

```bash
cd <skill-dir>
npm ci
```

4. 生成 PPTX：

```bash
node <skill-dir>/scripts/generate_ppt.js input.json -o output.pptx
```

未设置 `design` 时保留旧版兼容渲染；旧字段见 [references/legacy.md](references/legacy.md)，新增需求默认使用 `keynote`。

## Keynote 页面选择

| 类型 | 用途 | 内容要求 |
| --- | --- | --- |
| `cover` | 技术主题与核心主张 | 一句价值陈述，最多 3 个能力标签；可选 `watermark` |
| `agenda` | 技术问题导航 | 3–5 个听众关心的问题 |
| `problem` | 问题定义与失败链 | 3 个问题及影响，说明根因而非罗列现象 |
| `decisions` | 关键技术决策 | 2–4 项决策及其 tradeoff |
| `architecture` | 逻辑架构与职责边界 | 2–5 层、独立组件、主调用方向、局部 callouts |
| `sequence` | 跨组件时序与异常回退 | 3–6 个角色，2–6 条消息 |
| `flow` | 单条处理链路与反馈 | 3–5 步，可带 feedback |
| `funnel` | 召回、重排、压缩等逐层缩减 | 3–5 级，必须有 source |
| `deployment` | 双可用区部署与故障切换 | 2 个可用区、服务副本、持久化组件 |
| `evidence` | 基线／目标和验证口径 | 2–3 项指标，必须有 method 和 source |
| `timeline` | 验证路线与质量门槛 | 3–5 阶段，包含交付物和 gate |
| `section` | 深色章节过渡 | 一个明确章节主题 |
| `summary` | 技术决策回顾 | 2–4 项决策及影响 |

`content`、`twoColumn`、`metrics`、`table` 等旧类型仍可使用，但不作为 keynote 核心图解页的替代品。

## 验收要求

- 必须检查真实 PPTX 的每一页，而不是只确认命令成功。
- 检查 Logo、中文字体、长标题、图内文字、连线语义、箭头方向、注释重叠、最小字号、图例和来源。
- macOS 可用 `qlmanage -t -s 1600 -o preview-dir output.pptx` 生成封面预览；逐页机器验收时，将每页临时生成单页 PPTX 再用 Quick Look 渲染，检查后删除临时文件。
- 内容验收还需确认：标题是否构成结论、图文是否互补、说明是否有信息增量、示例数据是否标注、整套叙事是否连续。
- 最终交付 JSON 和 PPTX；用户需要时提供逐页预览图。

## 品牌与排版边界

- `assets/huawei-logo.png` 来自[华为官网](https://www.huawei.com/cn/)页头使用的官方图片，来源记录见 `assets/SOURCE.md`。
- 白色区域使用官方彩色 Logo；红色或深色区域使用白色 `HUAWEI` 文字。不要重绘、变形或改变官方 Logo 颜色。
- 这是华为风格的技术汇报模板，不声称是华为官方模板。
- 默认中文字体为 `PingFang SC`，其他平台可替换为微软雅黑等已安装字体；字体不嵌入 PPTX。
- 用户提供官方模板或品牌手册时优先遵循其规范；当前脚本生成独立 PPTX，不自动继承 `.potx` 母版。
