# Walkthrough 报告模板参考（Antigravity 风格）

> 按需参考文档：局部小改用「轻量版」，多阶段 `/spec`、重构或含视觉/UI 渲染用「完整版」。

## 完整版模板（多阶段 / 复杂改造）

```markdown
# <任务主题> Walkthrough

按已批准的 [<plan>.md](<file:///abs/path/to/plan.md>) 完成全部阶段改造，实现 <一句话结果摘要>。

---

## 一、已完成改动总览

### Phase 1：<模块或阶段名>
- **<子模块 / 关注点>**：
  - [fileA.ts](<file:///abs/path/to/fileA.ts>)：改了什么、为什么改（不贴整段源码）。
  - [fileB.test.ts](<file:///abs/path/to/fileB.test.ts>)：补充了哪些公开边界测试（N 项）。

### Phase 2：<模块或阶段名>
- [fileC.py](<file:///abs/path/to/fileC.py>)：……

---

## 二、验证结果

### 自动化测试（全部通过，X / X）

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 单元测试 | `npm test` | **12 / 12 PASSED**（0.8s） |
| 类型与构建 | `npm run typecheck && npm run build` | **PASSED** |

### （可选，UI / 视觉渲染或多阶段架构重构时保留）视觉 / 架构验收

以下图片均由改造后的真实脚本/页面或 `draw` skill 渲染（仅写入 Artifact 目录或用户指定路径）并逐张核查：

````carousel
![验收说明 1](</abs/path/to/artifact/verify_1.png>)
<!-- slide -->
![验收说明 2](</abs/path/to/artifact/verify_2.png>)
````

### （可选，有未覆盖项时保留）剩余盲区 / 未运行项
- <显式列出受环境限制未运行的测试或人工联调项>
```

## 轻量版模板（局部 `/feat` / 单点 `/bug-fix`）

```markdown
### 改动总览
- [target.js](<file:///abs/path/to/target.js>)：一句话根因/改动意图与最小 diff 说明。
- [target.test.js](<file:///abs/path/to/target.test.js>)：新增回归用例覆盖 `<核心边界>`。

### 验证结果
| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 回归与全量测试 | `node --test tests/target.test.js` | **6 / 6 PASSED**（红 → 绿） |
```

## 后续相关迭代增量追加示范

在同一任务后续继续优化时，直接在已有 `walkthrough.md` 末尾追加新节，保留前序记录：

```markdown
---

## 三、后续迭代：<迭代主题>（`<short-commit>`）

### 改动清单
- [file.md](<file:///abs/path/to/file.md>)：……

### 验证结果
| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 校验与回归 | `<command>` | **PASSED** |
```
