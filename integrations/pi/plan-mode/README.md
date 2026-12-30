# Pi Plan Mode

基于 Pi 官方 `plan-mode` 1.12.0 的轻量扩展，为当前项目提供 `/plan` → 计划审查 → 显式执行 → 进度跟踪与会话恢复。计划生成遵循项目 `AGENTS.md` 的 Plan 规范，执行遵循其中的 TDD / Walkthrough 规范；本扩展不复制这些项目规则。

## 运行与安装

需要 Node.js 22.19+ 和支持相同 ExtensionAPI 的 Pi（已验证 1.12.0）。

从 Skillset 仓库一次性试用，不挂载其他 Skill：

```bash
pi --no-extensions --no-skills \
  --extension <skillset-root>/integrations/pi/plan-mode/index.ts
```

持久安装到 Pi：

```bash
pi install <skillset-root>/integrations/pi/plan-mode
```

该包不属于 `install.sh` 的 2 个 Skill；Pi 扩展只由 `pi install` 或 `--extension` 管理。

## 工作流

1. 输入 `/plan`、按 `Ctrl+Alt+P`，或启动时传入 `--plan` 进入计划模式。再次使用 `/plan` 或快捷键可退出。
2. Agent 先读取当前项目 `AGENTS.md` 并遵循其中的 Plan 规范。若文件或 Plan 规范缺失，Agent 保持计划模式，说明项目需要包含 Plan 规则的 `AGENTS.md`，并提示直接补齐该文件；不会给出可执行实施计划。
3. 可执行计划保留 `Goal Description`、`User Review Required`、`Proposed Changes`、`Verification Plan` 四节。只有最后一个 `Proposed Changes` 中，带 `[NEW]` / `[MODIFY]` / `[DELETE]` 的编号文件级步骤会进入执行清单；若输出了计划节但缺少带标记的编号步骤，扩展会发出格式警告并保持计划模式。只读阶段只在对话内审查并交付计划，不写入 Artifact。
4. 审查时选择：
   - `Execute the plan (track progress)`：退出计划模式，精确恢复进入前的工具集，并发送执行消息。
   - `Stay in plan mode`：保留计划模式，不执行改动。
   - `Refine the plan`：将修改意见作为后续用户消息排队，不恢复写工具。
5. 执行器恢复写权限后，先按项目 `AGENTS.md` 在首次代码或配置修改前把已批准 Plan 写入 Artifact 目录的 `walkthrough.md`，再按 TDD / Walkthrough 与统一任务记录规范实施并验证每一步，完成验证后把 Walkthrough 追加到同一文件；无 Artifact 目录时两者均在对话交付，不另建 `plan.md`。执行中使用 `[DONE:n]` 标记进度；`/todos` 显示当前清单。
6. 会话恢复会还原计划模式、执行状态、原工具集和已完成进度。

## 防误操作边界

计划模式禁用内置 `edit` / `write`，保留其他活动工具，并用只读 allowlist 拦截 Bash。复合命令、命令替换、重定向、破坏性命令，以及 `find -delete` / `-exec` / `-execdir`、`rg --pre`、`sort -o`、`tree -o` 等参数会被拒绝。

**这只是工作流级防误操作，不是恶意命令或自定义扩展工具的安全沙箱。** 自定义工具在计划模式中仍然活动，扩展不会也无法保证它们只读；不要将此机制当作强隔离。需要安全隔离时应使用项目自己的容器或沙箱，而不是扩展内的 shell 解析器。

## 测试

```bash
npm --prefix <skillset-root>/integrations/pi/plan-mode test
```

测试使用 Node 内置 `node:test`，无运行时或测试框架依赖。
