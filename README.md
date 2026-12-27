# Skillset

本地 Skill 权威来源库。分类与调用机制参考 [mattpocock/skills](https://github.com/mattpocock/skills)：`skills/` 下按用途分桶，按调用方式区分入口流程和可复用能力，核心规则与按需附件分离；`docs/` 存放面向人的技能文档页。

## 目录与职责

```text
skillset/
├── skills/
│   ├── engineering/
│   │   ├── ask/                # 只读证据核查与版本对齐
│   │   ├── plan/               # 复杂需求设计对齐与 Test Seams 确认
│   │   ├── bug-fix/            # 失败回路与根因诊断
│   │   ├── feat/               # 小需求最小实现
│   │   ├── init-agents/        # 新 Workspace 初始化与迭代蒸馏自包含 AGENTS.md
│   │   ├── tdd/                # 可复用的红→绿测试纪律
│   │   └── walkthrough/        # 代码改动后的 Antigravity 风格交付与验证报告
│   ├── presentation/
│   │   └── huawei-ppt/         # 华为技术汇报级图解 PPT
│   └── visualization/
│       └── draw/               # 中文手绘流程图与架构图
├── docs/
│   ├── engineering/            # 工程类 Skill 文档页
│   ├── presentation/
│   └── visualization/
├── scripts/                    # Skillset 结构校验
├── tests/                      # 校验器、安装脚本与评测脚手架单元测试
├── evals/                      # 维护者盲测微仓库夹具与不变量评分器（不随 install.sh 安装）
├── sources.lock.json           # 上游版本与引入文件
├── AGENTS.md                   # 仓库维护约定
├── install.sh                  # 统一安装入口
└── README.md
```

## Skills

| Skill | 调用方式 | 说明 | 文档 |
| --- | --- | --- | --- |
| [`ask`](./skills/engineering/ask/SKILL.md) | 仅用户显式调用 | 只读答疑、版本与证据核对 | [docs](./docs/engineering/ask.md) |
| [`plan`](./skills/engineering/plan/SKILL.md) | 仅用户显式调用 | 复杂需求的设计与 Test Seams 确认 | [docs](./docs/engineering/plan.md) |
| [`bug-fix`](./skills/engineering/bug-fix/SKILL.md) | 仅用户显式调用 | 先建立失败回路，再诊断修复 | [docs](./docs/engineering/bug-fix.md) |
| [`feat`](./skills/engineering/feat/SKILL.md) | 仅用户显式调用 | 边界清晰的小需求实现 | [docs](./docs/engineering/feat.md) |
| [`init-agents`](./skills/engineering/init-agents/SKILL.md) | 仅用户显式调用 | 新 Workspace 初始化或蒸馏自包含 `AGENTS.md` | [docs](./docs/engineering/init-agents.md) |
| [`tdd`](./skills/engineering/tdd/SKILL.md) | 用户或其他 Skill 可调用 | 公开接缝、红绿循环与测试纪律 | [docs](./docs/engineering/tdd.md) |
| [`walkthrough`](./skills/engineering/walkthrough/SKILL.md) | 用户或其他 Skill 可调用 | 代码改动后的改动总览与验证证据报告 | [docs](./docs/engineering/walkthrough.md) |
| [`huawei-ppt`](./skills/presentation/huawei-ppt/SKILL.md) | 用户或模型可调用 | 按技术材料生成图解 PPT | [docs](./docs/presentation/huawei-ppt.md) |
| [`draw`](./skills/visualization/draw/SKILL.md) | 用户或模型可调用 | 按步骤和架构生成手绘配图 | [docs](./docs/visualization/draw.md) |

分类列表见各 bucket 的 README：[engineering](./skills/engineering/README.md)、[presentation](./skills/presentation/README.md)、[visualization](./skills/visualization/README.md)。

## 调用约定

`disable-model-invocation` 控制 Claude Code 系调用；`agents/openai.yaml` 的 `policy.allow_implicit_invocation` 表达对应的跨 Agent 策略。调用方式不通过目录重复分类。

| 调用方式 | 含义 |
| --- | --- |
| 仅用户显式调用 | 只能由用户输入命令触发（`/ask`、`/plan`、`/bug-fix`、`/feat`、`/init-agents`） |
| 用户或模型可调用 | 用户或模型都可以按触发描述主动取用 |

## 内容与附件约定

- `SKILL.md`：核心触发、执行步骤、完成条件和附件指针。
- `examples.md`：场景化 GOOD / BAD、失败原因和验收信号。
- `references/`：按需读取的结构化参数或专题规则。
- `scripts/`：真实可执行能力；真实输出必须验收，不能只看命令成功。
- `agents/openai.yaml`：展示信息与调用策略。
- bucket `README.md`：该分类全部 Skill 的索引，按调用方式分组。
- `docs/<bucket>/<skill>.md`：面向人的文档页，包含「功能说明 / 何时使用 / 常见问题 / 生效标志」四节。

同一规则只维护一个权威位置。项目仓库、分支、手册版本等实例信息写入各项目的 `AGENTS.md`，不硬编码进通用 Skill。

## 安装

```bash
git checkout v1.0.0          # 生产使用推荐锁定已发布版本标签
./install.sh                 # 默认复制到 ~/.agents/skills（Antigravity / Codex 等）
./install.sh --link          # 本地开发使用软链接，保持单一权威来源
./install.sh ~/.claude/skills
```

默认会安装全部 9 个 Skill。已有目标默认跳过；使用 `--force` 前先检查本地修改。

### 生产接入与已知边界

- **Pi / 命令行 Agent**：运行 `pi --no-skills --skill <skillset-root>/skills/engineering` 可精准挂载工程闭环而不受其他第三方技能干扰；无 Artifact 机制的 CLI 环境下，`walkthrough` 默认在对话末尾交付，不往目标 Git 仓库写入未跟踪文件。
- **跨仓 / 多版本业务项目**：在各业务项目自己的 `AGENTS.md` 中添加 10–15 行 `Source Map` 索引（模板见 [source-map-template.md](./skills/engineering/ask/references/source-map-template.md)），切勿把业务仓库或分支名硬编码进通用 Skill。
- **视觉技能运行依赖**：首次使用 `huawei-ppt` 前需执行 `cd <skill-dir> && npm ci`；`draw` 导出 PNG 依赖 `rsvg-convert`、ImageMagick 或 macOS `sips`（否则交付 SVG）。版本变更记录见 [CHANGELOG.md](./CHANGELOG.md)。

## 使用与验证

每个 Skill 的依赖与命令以各自的 `SKILL.md` 为准，路径中的 `<skill-dir>` 指该 SKILL.md 所在目录。

```bash
python3 scripts/validate_skillset.py
python3 -m unittest discover -s tests -v
python3 -m unittest discover -s skills/visualization/draw/scripts -p "test_*.py" -v
cd skills/presentation/huawei-ppt && npm test
```

结构校验覆盖 frontmatter、唯一名称、调用策略、根 README 与 bucket README 链接、docs 文档页及四节顺序、`examples.md`/`references/` 链接、`install.sh` 同步、示例 JSON 与上游来源文件。两个视觉 Skill 还需运行真实渲染示例，不能只依赖静态检查。行为层按需使用 [evals/README.md](./evals/README.md) 的盲测夹具与客观不变量评分器。