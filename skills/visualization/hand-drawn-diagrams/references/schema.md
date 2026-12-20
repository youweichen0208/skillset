# Diagram JSON reference

渲染器接受 UTF-8 JSON。最小配置：

```json
{
  "layout": "horizontal",
  "nodes": [
    {"id": "a", "label": "理解问题", "color": "blue"},
    {"id": "b", "label": "制定方案", "color": "green"},
    {"id": "c", "label": "执行验证", "color": "orange"}
  ]
}
```

`horizontal` 和 `vertical` 在未提供 `edges` 时自动顺序连线；其他布局默认不自动连线。

## 顶层字段

| 字段 | 可选值／含义 |
| --- | --- |
| `title` | 可选标题 |
| `description` | SVG 无障碍描述，默认使用标题 |
| `layout` | `horizontal`、`vertical`、`layers`、`architecture`，默认 `horizontal` |
| `style` | `color` 或 `minimal`，默认 `color` |
| `width`、`height` | 像素尺寸；高度可按布局自动计算 |
| `background` | 背景色，默认 `#FAF7F2` |
| `footer` | 底部一句结论 |
| `title_align` | `left` 或 `center`；横向和架构默认左对齐，其余默认居中 |
| `title_size` | 标题首选字号，过长时自动缩小 |
| `title_emphasis` | 是否在标题两侧添加放射线 |
| `dots` | 彩色模式也显示点阵背景 |
| `font_family` | 正文 CSS font-family 字体栈 |
| `title_font_family` | 标题 CSS font-family 字体栈 |
| `auto_connect` | 是否自动顺序连接顶层节点 |
| `nodes` | 节点数组 |
| `edges` | 连线数组 |
| `rows` | `architecture` 布局的分组行数组 |

## 节点

```json
{
  "id": "search",
  "label": "检索服务",
  "detail": "召回与精排",
  "shape": "box",
  "color": "purple",
  "rotate": -0.4,
  "x": 500,
  "y": 300,
  "w": 250,
  "h": 130
}
```

- `id`：必填且唯一；`architecture` 行内节点省略时自动生成。
- `label`：主文字。
- `detail`：补充说明。普通节点显示在框内；`layers` 布局显示在色块右侧，可用 `\n` 分行。
- `shape`：`box`、`text`、`ellipse`、`database`。`minimal` 默认 `text`，其余默认 `box`。
- `color`：`blue`、`green`、`orange`、`purple`、`yellow`、`pink`、`white`，也可直接写 CSS 颜色。
- `stroke`：可选描边颜色。
- `rotate`：文字旋转角度，默认有很小的确定性倾斜；设为 `0` 可关闭。
- `x`、`y`、`w`、`h`：可选显式位置和尺寸，单位 px，用于精细调整。

## 连线

```json
{
  "from": "recurse",
  "to": "explore",
  "label": "逐层收敛",
  "curve": 1,
  "dashed": true,
  "arrow": true,
  "stroke": "#171716",
  "stroke_width": 4
}
```

- `from`、`to` 必须引用存在的节点 ID。
- `curve: 0` 为普通直线；非零值产生二次曲线。绝对值越大越弯，常用 `0.6`–`1.4`。
- 横向回环中，正曲线与负曲线分别向相反方向弯曲；直接查看结果并调整符号。
- `dashed` 用于反馈、回环或可选路径。
- `arrow: false` 可画无箭头关系线。

## 分层图

```json
{
  "title": "上下文按需加载",
  "title_align": "center",
  "title_emphasis": true,
  "layout": "layers",
  "footer": "先看摘要，再决定要不要读全文",
  "nodes": [
    {"id": "l0", "label": "L0 摘要", "detail": "256 字符\n快速过滤", "color": "blue"},
    {"id": "l1", "label": "L1 概览", "detail": "4000 字符\n精排与导航", "color": "green"},
    {"id": "l2", "label": "L2 详情", "detail": "无上限\n完整内容", "color": "orange"}
  ]
}
```

## 分组系统架构

`rows` 每行包含一个标签和多个节点。节点 ID 可被 `edges` 引用。

```json
{
  "title": "内容检索系统架构",
  "layout": "architecture",
  "rows": [
    {
      "label": "接入层",
      "color": "blue",
      "nodes": [
        {"id": "web", "label": "Web 应用"},
        {"id": "api", "label": "开放 API"}
      ]
    },
    {
      "label": "服务层",
      "color": "green",
      "nodes": [
        {"id": "gateway", "label": "API 网关", "detail": "鉴权与路由"},
        {"id": "search", "label": "检索服务", "detail": "召回与精排"}
      ]
    },
    {
      "label": "数据层",
      "color": "orange",
      "nodes": [
        {"id": "vector", "label": "向量数据库", "shape": "database"}
      ]
    }
  ],
  "edges": [
    {"from": "web", "to": "gateway"},
    {"from": "api", "to": "gateway"},
    {"from": "gateway", "to": "search"},
    {"from": "search", "to": "vector"}
  ]
}
```

更多可运行配置见 `examples/flow.json`、`examples/architecture.json`、`examples/minimal.json` 和 `examples/system-architecture.json`。
