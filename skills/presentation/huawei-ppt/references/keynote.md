# Huawei Keynote PPT JSON reference

在 `meta` 中设置 `design: "keynote"` 启用高级设计模式；不设置时使用旧版兼容渲染。完整示例见 `examples/ai-knowledge-keynote.json`。

```json
{
  "meta": {
    "design": "keynote",
    "title": "AI 知识库问答技术方案",
    "author": "AI 平台技术组",
    "date": "2026.12",
    "brand": "HUAWEI",
    "footer": "AI 知识库问答技术方案 · 架构评审"
  },
  "slides": []
}
```

每页需要 `type` 和 `title`。常用可选字段：

- `kicker`：页眉短英文栏目标签。
- `subtitle`：对图形关系的补充说明。
- `takeaway`：底部结论带。
- `callouts`：2–4 个编号说明，格式为 `{title, detail}`。
- `source`：数据、口径或演示标记。
- `speakerNotes`：演讲者备注字符串。不要把对象数组放在该字段。

## cover

`watermark`、`keyword`、`chips`、`cover_note` 均为可选字段；仅在显式提供 `watermark` 时绘制右侧大号浅色英文标识。

```json
{
  "type": "cover",
  "title": "AI 知识库问答\n技术方案",
  "subtitle": "从证据质量到链路治理的 RAG 工程设计",
  "keyword": "检索增强生成，不止于接入模型",
  "watermark": "RAG",
  "statement": "让回答可信、链路可控、优化可证。",
  "chips": ["证据可溯", "弹性解耦", "全链路观测"],
  "cover_note": "从“能回答”走向“可信地回答”",
  "author": "AI 平台技术组",
  "date": "2026.12"
}
```

## agenda

```json
{
  "type": "agenda",
  "title": "今天只回答四个技术问题",
  "items": [
    {"title": "架构如何拆？", "detail": "逻辑架构与职责边界", "question": "WHY"},
    {"title": "链路如何跑？", "detail": "时序与检索深潜", "question": "HOW"},
    {"title": "故障怎么隔？", "detail": "双可用区与副本", "question": "RESILIENCE"},
    {"title": "效果怎么证？", "detail": "基线与质量门槛", "question": "EVIDENCE"}
  ],
  "takeaway": "先整体，再深潜，最后用证据闭环"
}
```

## problem

需要 3 个问题项；`impact` 是问题造成的直接影响。

```json
{
  "type": "problem",
  "title": "RAG 的难点，不在模型接入，而在证据质量与链路治理",
  "items": [
    {"title": "召回噪声", "detail": "相关但不可回答的切片稀释上下文。", "impact": "输入质量下降"},
    {"title": "证据断裂", "detail": "结果无法定位原文。", "impact": "结果难以核验"},
    {"title": "链路失控", "detail": "低置信结果没有回退。", "impact": "错误直接放大"}
  ],
  "callouts": [{"title": "相关不等于可回答", "detail": "重排要面向当前问题"}],
  "takeaway": "先建立证据约束，再讨论模型能力上限"
}
```

## decisions

需要 2–4 项，每项说明决策、收益和 tradeoff。

```json
{
  "type": "decisions",
  "title": "三项解耦决策，把质量问题拆成可独立优化的子问题",
  "items": [
    {"title": "检索与推理解耦", "detail": "两侧独立替换和扩展。", "tradeoff": "增加一次调用，换取独立优化"},
    {"title": "生成与校验解耦", "detail": "独立判断结果能否返回。", "tradeoff": "增加校验成本，换取可控回退"},
    {"title": "离线与在线解耦", "detail": "索引离线构建，在线只读。", "tradeoff": "维护索引任务，换取在线稳定"}
  ],
  "takeaway": "复杂度放进可治理的边界里"
}
```

## architecture

需要 2–5 层，每层 1–5 个组件。字符串是普通组件，`{label, active}` 可强调关键组件；`description` 是层职责，`flow` 标记向下调用。

```json
{
  "type": "architecture",
  "title": "检索与推理解耦，让性能瓶颈可以独立治理",
  "layers": [
    {"label": "接入层", "items": [{"label": "API 网关", "active": true}, "身份鉴权"], "description": "建立调用链标识", "flow": "请求"},
    {"label": "能力层", "items": ["向量检索", "重排服务", "模型推理"], "description": "独立优化与扩展", "flow": "证据"},
    {"label": "数据层", "items": ["文档库", "向量索引"], "description": "保存知识与证据"}
  ],
  "callouts": [{"title": "接口只传必要上下文", "detail": "避免共享隐式状态"}],
  "takeaway": "服务边界也是优化边界和故障边界"
}
```

## sequence

需要 3–6 个角色、2–6 条消息。`type: "data"` 表示证据／数据返回，`type: "fallback"` 表示失败回退。

```json
{
  "type": "sequence",
  "title": "一次回答经历 6 个受控步骤，低置信结果不会直接返回",
  "actors": [
    {"id": "user", "label": "调用方"},
    {"id": "orchestrator", "label": "编排服务", "active": true},
    {"id": "retrieval", "label": "检索服务"},
    {"id": "inference", "label": "推理服务"},
    {"id": "validator", "label": "校验服务", "active": true}
  ],
  "messages": [
    {"from": "user", "to": "orchestrator", "label": "提交问题"},
    {"from": "orchestrator", "to": "retrieval", "label": "生成条件并检索"},
    {"from": "retrieval", "to": "orchestrator", "label": "返回证据切片", "type": "data"},
    {"from": "validator", "to": "retrieval", "label": "低置信：调整条件重试", "type": "fallback"}
  ],
  "takeaway": "通过才返回；证据不足时进入受控回退"
}
```

角色 ID 必须唯一，消息端点必须引用已声明角色。

## flow

需要 3–5 步；`feedback.from` / `to` 使用步骤 ID。

```json
{
  "type": "flow",
  "title": "低置信结果通过受控回退重新获得证据",
  "steps": [
    {"id": "parse", "label": "查询解析", "detail": "识别意图"},
    {"id": "retrieve", "label": "知识检索", "detail": "召回与重排"},
    {"id": "generate", "label": "模型推理", "detail": "生成与引用"},
    {"id": "validate", "label": "结果校验", "detail": "证据覆盖检查"}
  ],
  "feedback": {"from": "validate", "to": "retrieve", "label": "证据不足，调整条件重试"},
  "callouts": [{"title": "回退不是重复", "detail": "必须更新检索条件"}],
  "takeaway": "失败是显式分支，不是隐式异常"
}
```

## funnel

需要 3–5 级、2–3 条解释和 `source`。

```json
{
  "type": "funnel",
  "title": "先重排，再压缩：把有限上下文留给真正可用的证据",
  "stages": [
    {"value": "200", "label": "初筛候选", "detail": "扩大召回"},
    {"value": "40", "label": "混合召回", "detail": "去重合并"},
    {"value": "8", "label": "重排入选", "detail": "按可回答性排序"},
    {"value": "4", "label": "进入上下文", "detail": "保留完整证据"}
  ],
  "notes": [
    {"title": "重排决定证据质量", "detail": "先判断能否回答，再考虑长度。"},
    {"title": "压缩不能破坏证据", "detail": "保留结论、条件和定位。"}
  ],
  "takeaway": "提高单位 token 的有效证据密度",
  "source": "演示数量，不代表生产配置"
}
```

## deployment

固定为 2 个可用区，每区 2–3 个服务，持久化组件 2–3 个。

```json
{
  "type": "deployment",
  "title": "无状态副本跨可用区部署，单点故障不会扩散为服务中断",
  "clientLabel": "调用方",
  "zones": [
    {"label": "可用区 A", "services": ["编排副本 A", "检索副本 A", "推理副本 A"]},
    {"label": "可用区 B", "services": ["编排副本 B", "检索副本 B", "推理副本 B"]}
  ],
  "storeLabel": "持久化与观测",
  "stores": ["向量索引集群", "文档与审计存储", "指标与链路追踪"],
  "failoverLabel": "健康检查失败 → 切换流量",
  "callouts": [{"title": "副本无状态", "detail": "实例可替换"}],
  "takeaway": "入口隔离故障，服务支持扩展，数据独立持久化"
}
```

## evidence

需要 2–3 项指标、2–3 条验证口径和 `source`。数值字段必须是数字，`unit` 仅用于显示。

```json
{
  "type": "evidence",
  "title": "先固定测试口径，再判断每次优化是否有效",
  "metrics": [
    {"label": "Recall@5", "unit": "%", "baseline": 62, "target": 78, "max": 100, "delta": "+16pp"},
    {"label": "引用覆盖率", "unit": "%", "baseline": 71, "target": 95, "max": 100, "delta": "+24pp"},
    {"label": "P95 延迟", "unit": "s", "baseline": 4.8, "target": 3.2, "max": 5.5, "delta": "−33%"}
  ],
  "method": {
    "title": "验证口径",
    "items": [
      {"title": "固定问题集", "detail": "覆盖事实、跨文档和无答案场景。"},
      {"title": "固定对照配置", "detail": "每次只调整一个变量。"}
    ]
  },
  "takeaway": "没有固定基线，所谓优化就只是主观体验",
  "source": "演示数据，不代表真实项目结果"
}
```

## timeline

需要 3–5 阶段。`deliverable` 是阶段交付物，`gate` 是放行条件；旧字段 `duration` 仍兼容。

```json
{
  "type": "timeline",
  "title": "每个阶段都设置质量门槛，避免优化只停留在演示效果",
  "steps": [
    {"title": "建立基线", "detail": "固定测试集和配置。", "deliverable": "基线报告", "gate": "门槛：结果可重复"},
    {"title": "优化检索", "detail": "每次只调整一个变量。", "deliverable": "对照实验报告", "gate": "门槛：质量提升且延迟达标"},
    {"title": "持续回归", "detail": "定期重放高风险问题。", "deliverable": "回归看板", "gate": "门槛：退化可发现、可回滚"}
  ],
  "takeaway": "每个阶段都有交付物和放行条件"
}
```

## section / summary

```json
{"type": "section", "number": "02", "title": "核心链路", "subtitle": "从请求到证据，再到回答"}
```

```json
{
  "type": "summary",
  "title": "技术决策回顾",
  "takeaway": "让证据质量、服务弹性与验证口径成为同一套工程体系。",
  "items": [
    {"title": "检索与推理解耦", "detail": "独立优化证据质量与答案表达。"},
    {"title": "生成与校验解耦", "detail": "低置信结果进入受控回退。"},
    {"title": "优化与验证绑定", "detail": "固定口径判断收益与代价。"}
  ],
  "closing": "谢谢"
}
```

旧版 `content`、`twoColumn`、`metrics`、`table` 等字段仍可参考原兼容示例 `examples/ai-knowledge-technical.json`。
