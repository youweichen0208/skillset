# Legacy JSON 兼容参考

仅用于维护未设置 `meta.design: "keynote"` 的旧配置。新增技术汇报使用 [keynote.md](keynote.md)。

## 基础结构

```json
{
  "meta": {"title": "技术方案", "author": "技术组", "brand": "HUAWEI"},
  "slides": [{"type": "cover", "title": "技术方案"}]
}
```

## 兼容页面

- `cover`：`title`、`subtitle`、`keyword`、`statement`、`cover_note`、`author`、`date`。
- `agenda`：`items`，每项含 `title`、`detail`。
- `section`：`number`、`title`、`subtitle`。
- `content`：`bullets`，可选 `highlight`、`summary`。
- `twoColumn`：`leftTitle`、`leftBullets`、`rightTitle`、`rightBullets`。
- `metrics`：2–4 个 `items`，每项含 `value`、`label`、`note`。
- `architecture`：2–5 个 `layers`，每层含 `label`、`items`、`description`；旧版右侧说明使用 `notes`。
- `flow`：3–5 个 `steps`，可含 `feedback`、`caption`、`notes`。
- `timeline`：3–5 个 `steps`，每项含 `title`、`detail`、`duration`。
- `table`：`headers` 和 `rows`，每行单元格数量与表头一致。
- `summary`：`title`、`takeaway`、`bullets`、`closing`。

完整兼容示例见 `examples/ai-knowledge-technical.json`。旧示例不代表现行视觉标准，仅用于证明旧配置仍可生成。
