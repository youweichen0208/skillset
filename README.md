# Skillset

本地 Skill 权威来源库。分类与调用机制参考 [mattpocock/skills](https://github.com/mattpocock/skills)：`skills/` 下按用途分桶，按调用方式区分入口流程和可复用能力，核心规则与按需附件分离；`docs/` 存放面向人的技能文档页。

## 目录与职责

```text
skillset/
├── skills/
│   ├── presentation/
│   │   └── huawei-ppt/         # 华为技术汇报级图解 PPT
│   └── visualization/
│       └── draw/               # 中文手绘流程图与架构图
├── integrations/
│   └── pi/
│       └── plan-mode/          # Pi plan-mode 扩展（独立安装）
├── docs/
│   ├── presentation/
│   └── visualization/
├── scripts/                    # Skillset 结构校验
├── tests/                      # 校验器、安装脚本与触发评测单元测试
├── evals/                      # 模型隐式调用触发样本（不随 install.sh 安装）
├── sources.lock.json           # 上游版本与引入文件
├── AGENTS.md                   # 仓库维护约定
├── install.sh                  # 统一安装入口
└── README.md
```

## Skills

| Skill | 调用方式 | 说明 | 文档 |
| --- | --- | --- | --- |
| [`huawei-ppt`](./skills/presentation/huawei-ppt/SKILL.md) | 用户或模型可调用 | 按技术材料生成图解 PPT | [docs](./docs/presentation/huawei-ppt.md) |
| [`draw`](./skills/visualization/draw/SKILL.md) | 用户或模型可调用 | 按步骤和架构生成手绘配图 | [docs](./docs/visualization/draw.md) |

分类列表见各 bucket 的 README：[presentation](./skills/presentation/README.md)、[visualization](./skills/visualization/README.md)。

## 调用约定

`disable-model-invocation` 控制 Claude Code 系调用；`agents/openai.yaml` 的 `policy.allow_implicit_invocation` 表达对应的跨 Agent 策略。调用方式不通过目录重复分类。

| 调用方式 | 含义 |
| --- | --- |
| 仅用户显式调用 | 只能由用户输入对应命令触发 |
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
git checkout v2.0.0          # 生产使用推荐锁定已发布版本标签
./install.sh                 # 默认复制到 ~/.agents/skills（Antigravity / Codex 等）
./install.sh --link          # 本地开发使用软链接，保持单一权威来源
./install.sh ~/.claude/skills
```

默认会安装全部 2 个 Skill。已有目标默认跳过；使用 `--force` 前先检查本地修改。

### 生产接入与已知边界

- **Pi / 命令行 Agent**：一次性试用 plan-mode 扩展，不挂载其他 Skill：
  ```bash
  pi --no-extensions --no-skills \
    --extension <skillset-root>/integrations/pi/plan-mode/index.ts
  ```
  持久安装使用 `pi install <skillset-root>/integrations/pi/plan-mode`。命令、审查选择与会话恢复见[扩展 README](./integrations/pi/plan-mode/README.md)。项目 `AGENTS.md` 要求只读阶段在对话审查 Plan；获批后、首次修改前，有 Artifact 目录时把已批准 Plan 写入 `walkthrough.md`，完成验证后将 Walkthrough 追加到同一文件，后续修订与结果沿用该文件。无 Artifact 时两者均在对话交付；归属不明的既有文件不覆盖，并明确报告 Artifact 未落盘。该扩展只是工作流级防误操作，不是恶意命令或自定义扩展工具的安全沙箱；自定义工具在 Plan 中仍保持活动，不能假设其只读。
- **视觉技能运行依赖**：首次使用 `huawei-ppt` 前需执行 `cd <skill-dir> && npm ci`；`draw` 导出 PNG 依赖 `rsvg-convert`、ImageMagick 或 macOS `sips`（否则交付 SVG）。版本变更记录见 [CHANGELOG.md](./CHANGELOG.md)。

## 使用与验证

每个 Skill 的依赖与命令以各自的 `SKILL.md` 为准，路径中的 `<skill-dir>` 指该 SKILL.md 所在目录。

```bash
python3 scripts/validate_skillset.py
python3 -m unittest discover -s tests -v
python3 -m unittest discover -s skills/visualization/draw/scripts -p "test_*.py" -v
cd skills/presentation/huawei-ppt && npm test
```

结构校验覆盖 frontmatter、唯一名称、调用策略、根 README 与 bucket README 链接、docs 文档页及四节顺序、`examples.md`/`references/` 链接、`install.sh` 同步、示例 JSON 与上游来源文件。两个视觉 Skill 还需运行真实渲染示例，不能只依赖静态检查。修改模型调用描述后，按 [evals/README.md](./evals/README.md) 核对隐式触发样本。