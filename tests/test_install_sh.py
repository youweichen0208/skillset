#!/usr/bin/env python3
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INSTALL_SH = ROOT / "install.sh"
EXPECTED_SKILLS = (
    "ask",
    "plan",
    "bug-fix",
    "feat",
    "init-agents",
    "tdd",
    "walkthrough",
    "huawei-ppt",
    "draw",
)


class InstallScriptTests(unittest.TestCase):
    def test_copy_mode_installs_all_skills_without_node_modules(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "skills"
            proc = subprocess.run(
                [str(INSTALL_SH), str(target)],
                capture_output=True,
                text=True,
                check=True,
            )
            for name in EXPECTED_SKILLS:
                skill_dir = target / name
                self.assertTrue(skill_dir.is_dir(), f"missing installed skill: {name}")
                self.assertFalse(skill_dir.is_symlink(), f"copy mode should not symlink {name}")
                self.assertTrue((skill_dir / "SKILL.md").is_file())
            self.assertFalse((target / "huawei-ppt/node_modules").exists())
            self.assertIn("Copied: tdd", proc.stdout)

    def test_link_mode_creates_symlinks_to_source_skills(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "skills"
            proc = subprocess.run(
                [str(INSTALL_SH), "--link", str(target)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertIn("Linked: plan", proc.stdout)
            linked = target / "plan"
            self.assertTrue(linked.is_symlink())
            self.assertEqual(linked.resolve(), (ROOT / "skills/engineering/plan").resolve())
            self.assertEqual((target / "ask").resolve(), (ROOT / "skills/engineering/ask").resolve())
            self.assertEqual((target / "bug-fix").resolve(), (ROOT / "skills/engineering/bug-fix").resolve())

    def test_existing_targets_are_skipped_unless_force_is_set(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "skills"
            custom = target / "feat"
            custom.mkdir(parents=True)
            marker = custom / "local-marker.txt"
            marker.write_text("keep-me", encoding="utf-8")

            first = subprocess.run(
                [str(INSTALL_SH), str(target)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertIn("Skip:", first.stdout)
            self.assertTrue(marker.is_file())

            second = subprocess.run(
                [str(INSTALL_SH), "--force", str(target)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertIn("Copied: feat", second.stdout)
            self.assertFalse(marker.exists())
            self.assertTrue((custom / "SKILL.md").is_file())

    def test_rejects_unknown_option(self):
        proc = subprocess.run(
            [str(INSTALL_SH), "--bogus-flag"],
            capture_output=True,
            text=True,
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("Unknown option", proc.stderr)


if __name__ == "__main__":
    unittest.main()
