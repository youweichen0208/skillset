#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ERRORS = []
USER_INVOKED = {"evidence-answer", "design-align", "diagnosing-bugs", "feat"}
MODEL_INVOKED = {"tdd", "huawei-ppt", "hand-drawn-diagrams"}
LINK = re.compile(r"\[[^\]]+\]\(([^)]+)\)")


def fail(path, message):
    ERRORS.append(f"{path.relative_to(ROOT)}: {message}")


def frontmatter(path, content):
    lines = content.splitlines()
    if not lines or lines[0].strip() != "---":
        fail(path, "missing YAML frontmatter")
        return {}
    try:
        end = lines[1:].index("---") + 1
    except ValueError:
        fail(path, "unterminated YAML frontmatter")
        return {}
    result = {}
    for line in lines[1:end]:
        if ":" in line:
            key, value = line.split(":", 1)
            result[key.strip()] = value.strip().strip('"').strip("'")
    return result


def validate_links(path, content):
    for target in LINK.findall(content):
        target = target.strip().split()[0]
        if target.startswith(("http://", "https://", "mailto:", "#")):
            continue
        target = target.split("#", 1)[0]
        if not target or target.startswith("<"):
            continue
        resolved = (path.parent / target).resolve()
        if ROOT not in resolved.parents and resolved != ROOT:
            fail(path, f"link escapes skillset: {target}")
        elif not resolved.exists():
            fail(path, f"broken local link: {target}")


def main():
    skill_files = sorted(ROOT.glob("*/*/SKILL.md"))
    names = {}
    if len(skill_files) != 7:
        ERRORS.append(f"expected 7 skills, found {len(skill_files)}")
    for path in skill_files:
        content = path.read_text(encoding="utf-8")
        meta = frontmatter(path, content)
        name = meta.get("name")
        if not name:
            fail(path, "missing skill name")
            continue
        if name in names:
            fail(path, f"duplicate skill name also used by {names[name].relative_to(ROOT)}")
        names[name] = path
        if not meta.get("description"):
            fail(path, "missing description")
        disabled = meta.get("disable-model-invocation", "").lower() == "true"
        if name in USER_INVOKED and not disabled:
            fail(path, "entry skill must set disable-model-invocation: true")
        if name in MODEL_INVOKED and disabled:
            fail(path, "reusable skill must remain model-invocable")
        if name not in USER_INVOKED | MODEL_INVOKED:
            fail(path, "skill is not registered in the invocation policy map")
        agent_file = path.parent / "agents/openai.yaml"
        if not agent_file.is_file():
            fail(path, "missing agents/openai.yaml")
        else:
            policy = agent_file.read_text(encoding="utf-8")
            expected = "false" if name in USER_INVOKED else "true"
            if f"allow_implicit_invocation: {expected}" not in policy:
                fail(path, f"openai invocation policy must be {expected}")
        if name in {"huawei-ppt", "hand-drawn-diagrams"} and not (path.parent / "examples.md").is_file():
            fail(path, "visual skill requires GOOD/BAD examples.md")
        if "/Users/" in content:
            fail(path, "contains a machine-specific /Users path")
        if "dev-essentials/skills" in content:
            fail(path, "contains a legacy nested source path")
        validate_links(path, content)

    lock_path = ROOT / "sources.lock.json"
    if not lock_path.is_file():
        ERRORS.append("sources.lock.json: missing")
    else:
        lock = json.loads(lock_path.read_text(encoding="utf-8"))
        for source in lock.get("sources", {}).values():
            for key in ("licenseFile", "localPatch"):
                if key in source and not (ROOT / source[key]).is_file():
                    fail(lock_path, f"missing {key}: {source[key]}")
            for relative in source.get("importedFiles", []):
                if not (ROOT / relative).is_file():
                    fail(lock_path, f"missing imported file: {relative}")

    if ERRORS:
        print("Skillset validation failed:\n")
        print("\n".join(f"- {error}" for error in ERRORS))
        return 1
    print(f"Skillset validation passed: {len(skill_files)} skills, invocation policies, links and sources verified")
    return 0


if __name__ == "__main__":
    sys.exit(main())
