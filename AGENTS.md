# Skillset 仓库约定

本仓库是本地 Skill 的权威来源库。分类与调用机制参考 [mattpocock/skills](https://github.com/mattpocock/skills)。

## 目录结构

- `skills/engineering/`：日常代码工作流技能（`ask`、`plan`、`bug-fix`、`feat`、`init-agents`、`tdd`、`walkthrough`）。
- `skills/presentation/`：技术演示与汇报技能（`huawei-ppt`）。
- `skills/visualization/`：手绘可视化技能（`draw`）。
- `docs/<bucket>/<skill>.md`：面向人的技能文档页，目录与 `skills/` 下的 bucket 对应。
- `scripts/validate_skillset.py`：结构校验脚本。
- `tests/`：校验器、安装脚本与评测脚手架单元测试。
- `evals/`：维护者盲测微仓库夹具与不变量评分器（不随 `install.sh` 安装）。
- `install.sh`：安装到本地 Agent skill 目录的统一入口。
- `sources.lock.json`：上游来源的 commit 与引入文件记录。

每个 bucket 有 `README.md`，列出该分类的全部 Skill（名称链接到 `SKILL.md`），并按 **User-invoked** / **Model-invoked** 分组。

## Skill 约定

每个 Skill 是一个目录，至少包含 `SKILL.md` 与 `agents/openai.yaml`；按需包含 `examples.md`、`references/`、`scripts/`。

- `SKILL.md`：YAML frontmatter 的 `name` 唯一；写清触发条件、执行步骤、完成条件；附件用相对链接。
- 调用方式二选一：
  - **User-invoked**：`disable-model-invocation: true`，且 `agents/openai.yaml` 中 `allow_implicit_invocation: false`。
  - **Model-invoked**：frontmatter 不设 `disable-model-invocation`，`allow_implicit_invocation: true`。
- `examples.md`：场景化 GOOD / BAD、失败原因和验收信号；两个视觉 Skill 必须有。
- `references/`：按需读取的结构化参数或专题规则。
- `scripts/`：真实可执行能力；真实输出必须验收，不能只看命令成功。
- `agents/openai.yaml`：展示信息与调用策略。

同一规则只维护一个权威位置。项目仓库、分支、手册版本等实例信息写入各项目的 `AGENTS.md`，不硬编码进通用 Skill。

## 新增、重命名或删除 Skill

同步更新以下位置：

1. 根 `README.md` 的 Skill 表（链接到 `skills/<bucket>/<skill>/SKILL.md`）和目录树。
2. 对应 bucket 的 `README.md`。
3. `docs/<bucket>/<skill>.md` 四节文档页。
4. `scripts/validate_skillset.py` 中的调用策略映射。
5. `install.sh` 的 `SKILLS` 列表（新增时）。
6. `sources.lock.json` 的 `localSkills` 与 `importedFiles`（如涉及上游来源）。

## 文档页格式

`docs/<bucket>/<skill>.md` 固定四节，顺序不变：

- `## 功能说明`
- `## 何时使用`
- `## 常见问题`
- `## 生效标志`

## 校验

```bash
python3 scripts/validate_skillset.py
python3 -m unittest discover -s tests -v
python3 -m unittest discover -s skills/visualization/draw/scripts -p "test_*.py" -v
cd skills/presentation/huawei-ppt && npm test
```

校验覆盖：frontmatter、唯一名称、调用策略、根 README 与 bucket README 链接、docs 文档页及四节结构、附件链接、本机绝对路径和上游来源文件。两个视觉 Skill 还需运行真实渲染示例，不能只依赖静态检查。