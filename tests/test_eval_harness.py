#!/usr/bin/env python3
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import validate_skillset as vs

FORBIDDEN_BLINDING_WORDS = (
    "eval",
    "judge",
    "rubric",
    "score",
    "benchmark",
    "candidate",
    "arena",
    "experiment",
    "skillset",
)


class EvalHarnessTests(unittest.TestCase):
    def test_triggers_json_is_valid_and_covers_all_model_invoked_skills(self):
        data = json.loads((ROOT / "evals/triggers.json").read_text(encoding="utf-8"))
        self.assertEqual(set(data["modelInvokedSkills"]), vs.MODEL_INVOKED)
        categories = set()
        covered = set()
        for case in data["cases"]:
            categories.add(case["category"])
            self.assertTrue(case["prompt"].strip())
            for skill in case["expected"] + case["forbidden"]:
                self.assertIn(skill, vs.MODEL_INVOKED)
            covered.update(case["expected"])
            prompt_lower = case["prompt"].lower()
            for word in FORBIDDEN_BLINDING_WORDS:
                self.assertNotIn(word, prompt_lower)
        self.assertEqual(covered, vs.MODEL_INVOKED)
        self.assertIn("disambiguation", categories)
        self.assertIn("negative-control", categories)


if __name__ == "__main__":
    unittest.main()
