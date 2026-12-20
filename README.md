# Skillset

本地 Skill 权威来源库。分类与调用机制参考 [mattpocock/skills](https://github.com/mattpocock/skills)：按用途组织目录，按调用方式区分入口流程和可复用能力，核心规则与按需附件分离。

## 目录与职责

```text
skillset/
├── engineering/
│   ├── evidence-answer/        # 只读证据核查；别名 /ask
│   ├── design-align/           # 复杂需求设计对齐；别名 /plan
│   ├── diagnosing-bugs/        # 失败回路与根因诊断；别名 /bug-fix
│   ├── feat/                   # 小需求最小实现
│   └── tdd/                    # 可复用的红→绿测试纪律
├── presentation/
│   └── huawei-ppt/             # 华为技术发布会级图解 PPT
├── visualization/
│   └── hand-drawn-diagrams/    # 中文手绘流程图与架构图
├── _shared/dev-essentials/     # 研发集合说明与项目 AGENTS 模板
├── _sources/                   # 上游许可证与本地 patch 说明
├── scripts/                    # Skillset 结构校验
├── sources.lock.json           # 上游版本与引入文件
└── install.sh                  # 统一安装入口
```

## 调用约定

| Skill | 调用方式 | 说明 |
| --- | --- | --- |
| `evidence-answer` | 仅用户显式调用 | 只读答疑、版本与证据核对 |
| `design-align` | 仅用户显式调用 | 复杂需求的设计与 Test Seams 确认 |
| `diagnosing-bugs` | 仅用户显式调用 | 先建立失败回路，再诊断修复 |
| `feat` | 仅用户显式调用 | 边界清晰的小需求实现 |
| `tdd` | 用户或其他 Skill 可调用 | 公开接缝、红绿循环与测试纪律 |
| `huawei-ppt` | 用户或模型可调用 | 按技术材料生成图解 PPT |
| `hand-drawn-diagrams` | 用户或模型可调用 | 按步骤和架构生成手绘配图 |

`disable-model-invocation` 控制 Claude Code 系调用；`agents/openai.yaml` 的 `policy.allow_implicit_invocation` 表达对应的跨 Agent 策略。调用方式不通过目录重复分类。

## 内容与附件约定

- `SKILL.md`：核心触发、执行步骤、完成条件和附件指针。
- `examples.md`：场景化 GOOD / BAD、失败原因和验收信号。
- `references/`：按需读取的结构化参数或专题规则。
- `scripts/`：真实可执行能力；真实输出必须验收，不能只看命令成功。
- `agents/openai.yaml`：展示信息与调用策略。
- `_sources/`：上游许可证和本地修改；`sources.lock.json` 记录 commit 与引入文件。

同一规则只维护一个权威位置。项目仓库、分支、手册版本等实例信息写入各项目的 `AGENTS.md`，不硬编码进通用 Skill。

## 安装

```bash
cd <skillset-root>
./install.sh                 # 复制安装到 ~/.agents/skills
./install.sh --link          # 本地开发使用软链接，保持单一来源
./install.sh ~/.claude/skills
```

默认会安装全部 7 个 canonical Skill，并创建兼容别名：`ask`、`plan`、`bug-fix`。已有目标默认跳过；使用 `--force` 前先检查本地修改。

## 使用与验证

每个 Skill 的依赖与命令以各自的 `SKILL.md` 为准，路径中的 `<skill-dir>` 指该 SKILL.md 所在目录。

```bash
python3 scripts/validate_skillset.py
```

结构校验覆盖 frontmatter、唯一名称、调用策略、附件链接、本机绝对路径和上游来源文件。两个视觉 Skill 还需运行真实渲染示例，不能只依赖静态检查。
