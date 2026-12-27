#!/usr/bin/env python3
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import validate_skillset as vs


def copy_repo_fixture(dest_root):
    ignore = shutil.ignore_patterns(".git", "node_modules", "__pycache__", ".DS_Store")
    for name in ("README.md", "install.sh", "sources.lock.json"):
        shutil.copy2(ROOT / name, dest_root / name)
    for folder in ("skills", "docs"):
        shutil.copytree(ROOT / folder, dest_root / folder, ignore=ignore)


class ValidateSkillsetTests(unittest.TestCase):
    def test_live_repository_passes_validation(self):
        errors = vs.validate_repo(ROOT)
        self.assertEqual(errors, [])

    def test_detects_missing_frontmatter_and_policy_mismatch(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            copy_repo_fixture(tmp_root)

            feat_skill = tmp_root / "skills/engineering/feat/SKILL.md"
            feat_skill.write_text("# No frontmatter\n", encoding="utf-8")

            tdd_policy = tmp_root / "skills/engineering/tdd/agents/openai.yaml"
            tdd_policy.write_text("policy:\n  allow_implicit_invocation: false\n", encoding="utf-8")

            errors = vs.validate_repo(tmp_root)
            joined = "\n".join(errors)
            self.assertIn("missing YAML frontmatter", joined)
            self.assertIn("openai invocation policy must be true", joined)

    def test_detects_broken_link_and_machine_path_in_examples_md(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            copy_repo_fixture(tmp_root)

            examples = tmp_root / "skills/engineering/feat/examples.md"
            examples.write_text(
                examples.read_text(encoding="utf-8")
                + "\nSee [broken](does-not-exist.md) at /Users/someone/secret\n",
                encoding="utf-8",
            )

            errors = vs.validate_repo(tmp_root)
            joined = "\n".join(errors)
            self.assertIn("broken local link: does-not-exist.md", joined)
            self.assertIn("contains a machine-specific /Users path", joined)

    def test_detects_install_sh_drift_and_orphan_doc_and_bad_json(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            copy_repo_fixture(tmp_root)

            install_sh = tmp_root / "install.sh"
            install_sh.write_text(
                install_sh.read_text(encoding="utf-8").replace('  "skills/engineering/feat"\n', ""),
                encoding="utf-8",
            )

            orphan = tmp_root / "docs/engineering/ghost-skill.md"
            orphan.write_text("# ghost\n## 功能说明\n## 何时使用\n## 常见问题\n## 生效标志\n", encoding="utf-8")

            bad_json = tmp_root / "skills/visualization/draw/examples/flow.json"
            bad_json.write_text("{broken json", encoding="utf-8")

            errors = vs.validate_repo(tmp_root)
            joined = "\n".join(errors)
            self.assertIn("install.sh: missing skill entry: skills/engineering/feat", joined)
            self.assertIn("orphan docs page has no matching skill: ghost-skill", joined)
            self.assertIn("invalid JSON", joined)

    def test_detects_out_of_order_doc_sections_and_untracked_lock_entry(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_root = Path(tmp)
            copy_repo_fixture(tmp_root)

            doc = tmp_root / "docs/engineering/feat.md"
            doc.write_text("# feat\n## 何时使用\n## 功能说明\n## 常见问题\n## 生效标志\n", encoding="utf-8")

            lock_path = tmp_root / "sources.lock.json"
            lock = json.loads(lock_path.read_text(encoding="utf-8"))
            lock["localSkills"].remove("skills/engineering/feat")
            lock_path.write_text(json.dumps(lock), encoding="utf-8")

            errors = vs.validate_repo(tmp_root)
            joined = "\n".join(errors)
            self.assertIn("docs sections are out of required order", joined)
            self.assertIn("skill is not tracked in localSkills or importedFiles: skills/engineering/feat", joined)


    def test_init_agents_skill_enforces_self_contained_plan_walkthrough_and_distillation(self):
        skill_text = (ROOT / "skills/engineering/init-agents/SKILL.md").read_text(encoding="utf-8")
        template_text = (ROOT / "skills/engineering/init-agents/references/agents-template.md").read_text(encoding="utf-8")
        self.assertIn("references/agents-template.md", skill_text)
        self.assertIn("Scope / Non-Goals", skill_text)
        self.assertIn("Verification Plan", skill_text)
        self.assertIn("Walkthrough", skill_text)
        self.assertIn("渐进披露", skill_text)
        self.assertIn("Scope & Non-Goals", template_text)
        self.assertIn("验证结果表", template_text)
        self.assertIn("git diff --check", template_text)


if __name__ == "__main__":
    unittest.main()
