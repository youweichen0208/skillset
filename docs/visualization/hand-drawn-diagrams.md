# hand-drawn-diagrams

## 功能说明

`hand-drawn-diagrams` 把文字步骤或技术方案整理成中文手绘风流程图、分层图和系统架构图，输出可编辑 SVG 与 PNG。视觉特征为奶油白背景、黑色手写字、轻微不规则圆角框和开放式箭头、低饱和填色；简洁模式使用点阵背景与纯文字节点。

## 何时使用

- 需要中文手绘、手账笔记风格的流程图、步骤图、循环图、分层图或系统架构图。
- 需要把文字步骤、技术方案或系统分层转成配图。
- 希望交付可编辑 SVG 和 PNG 用于分享。

## 常见问题

**支持哪些布局？** `horizontal`、`vertical`、`layers`、`architecture`；风格可选 `color` 或 `minimal`。

**怎么生成？** 在输出目录写 JSON（字段见 `references/schema.md`），运行 `python3 <skill-dir>/scripts/render_diagram.py input.json -o output.svg --png`。PNG 导出依赖 `rsvg-convert`、ImageMagick 或 macOS `sips`，都不可用时交付 SVG 并说明。

**如何验收？** 必须打开真实 PNG 检查中文字体、文字溢出、节点裁切、箭头方向、回环标签、点阵背景和颜色职责；有问题就改 JSON 重新渲染。

## 生效标志

- 一张图表达一个核心观点，主流程、异常分支和关键责任准确。
- 标题、节点标签简洁，图内使用短标签，补充说明放在 detail。
- 已打开真实 PNG 检查并修正所有清晰度问题。
- 交付 JSON 源文件、可编辑 SVG 和成功生成时的 PNG。