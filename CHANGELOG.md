# Changelog

## v2.0.0 (2026-12-29)

### 破坏性变更
- 移除 `skills/engineering/` 下的 `ask`、`plan`、`bug-fix`、`feat`、`init-agents`、`tdd` 与 `walkthrough`；`install.sh` 现在只安装 `huawei-ppt` 和 `draw`。
- 工程 Plan 工作流迁移到独立的 Pi plan-mode 扩展，不再随通用 Skill 安装入口分发。

### 新增与维护
- 新增 `integrations/pi/plan-mode/`，支持四节 Plan 契约、文件标签步骤提取、执行进度跟踪，以及复合命令的 fail-closed 只读拦截。
- 精简触发评测与仓库结构校验，保留两个视觉 Skill 的文档、安装和真实渲染验收。
- `sources.lock.json` 更新为 Pi 上游来源及本地适配记录。

## v1.0.0 (2026-12-22)

首个生产可用版本基线，包含 **6 个工程工作流 Skill + 2 个视觉生成 Skill**，核心 `SKILL.md` 全员精简且附件按需加载。

### 正式技能清单（8 Skills）
- **User-invoked 工程入口（4 个）**：
  - `ask`：只读证据核查、跨仓版本对齐与 `Source Map` 索引。
  - `plan`：Antigravity 4 节计划对齐（`Goal Description`、`User Review Required`、`Proposed Changes`、`Verification Plan` 含公开 `Test Seams`）、按需 `draw` 分级配图，以及无人值守完整书面规格直出规则。
  - `bug-fix`：证据驱动 tight loop 复现、可证伪假设、同生命周期相邻入口核查与临时 `[DEBUG-` 探针清理。
  - `feat`：边界清晰小需求低摩擦直出，内置共享视图/缓存契约反绕过越界拦截（自动升档 `/plan`）。
- **Model-invoked 工程闭环（2 个）**：
  - `tdd`：前置红绿硬门禁、按行为接缝批量切片、防 `Over-specified` 脆弱断言、异步/网络测试超时与连接清理。
  - `walkthrough`：代码改动验证通过后的 Antigravity 风格收尾交付报告（改动总览 + 实测命令证据表 + 按需视觉验收），CLI 环境默认对话内输出不污染业务仓库 `git status`，只读或未批准阶段严禁触发。
- **Model-invoked 视觉工具（2 个）**：
  - `huawei-ppt`：华为红 16:9 原生可编辑技术汇报 PPTX 生成与版式校验。
  - `draw`：中文手绘风 SVG / PNG 流程图、分层图与系统架构图生成。

### 质量验证基线
- **确定性门禁**：`validate_skillset.py` 与 **29 / 29** 自动化单元测试通过（仓库结构、安装脚本、盲测不变量评分器、`draw` SVG XML 与 `huawei-ppt` PPTX XML 坐标断言）及真实视觉渲染验收。
- **真实模型盲测（54 组 L1–L5，DeepSeek V4.1 / Qwen4 Max / Kimi K3.1 Pro）**：
  - 全量 9 题均分三模型全面领先原生基线：DeepSeek **`99.6%` vs `83.3%`**（`+16.3%`）、Qwen4 **`99.6%` vs `89.8%`**（`+9.7%`）、Kimi **`94.1%` vs `88.4%`**（`+5.7%`）。
  - L3 越界拦截与模糊对齐净提升 **`+30.7%`**；L4 跨仓核查与排障净提升 **`+8.3%`**；`walkthrough` 在 L1–L4 正向交付 **15/15（100%）**、负控防误触发 **9/9（100%）**、工作区 **0/27 泄漏**。

### 已知适用边界
- `huawei-ppt` 首次运行前需在技能目录执行一次 `npm ci`；`draw` 的 PNG 导出依赖 `rsvg-convert`、ImageMagick 或 macOS `sips`（均不可用时优雅降级交付 SVG）。
- 在 L5 超长多阶段演进任务（如 4 阶段后端服务演进）搭配慢思考模型时，建议在运行器层面给足单阶段墙钟超时预算。
