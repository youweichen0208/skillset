#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
USER_INVOKED = {"ask", "plan", "bug-fix", "feat", "init-agents"}
MODEL_INVOKED = {"tdd", "walkthrough", "huawei-ppt", "draw"}
BUCKETS = ("engineering", "presentation", "visualization")
DOC_SECTIONS = ("## 功能说明", "## 何时使用", "## 常见问题", "## 生效标志")
LINK = re.compile(r"\[[^\]]+\]\(([^)]+)\)")
INSTALL_SKILLS_BLOCK = re.compile(r"SKILLS=\((.*?)\)", re.DOTALL)
QUOTED_ITEM = re.compile(r'"([^"]+)"')


def frontmatter(path, content, errors, root):
    lines = content.splitlines()
    if not lines or lines[0].strip() != "---":
        errors.append(f"{path.relative_to(root)}: missing YAML frontmatter")
        return {}
    try:
        end = lines[1:].index("---") + 1
    except ValueError:
        errors.append(f"{path.relative_to(root)}: unterminated YAML frontmatter")
        return {}
    result = {}
    for line in lines[1:end]:
        if ":" in line:
            key, value = line.split(":", 1)
            result[key.strip()] = value.strip().strip('"').strip("'")
    return result


def validate_links(path, content, errors, root):
    for target in LINK.findall(content):
        target = target.strip().split()[0]
        if target.startswith(("http://", "https://", "mailto:", "#")):
            continue
        target = target.split("#", 1)[0]
        if not target or target.startswith("<"):
            continue
        resolved = (path.parent / target).resolve()
        root_resolved = root.resolve()
        if root_resolved not in resolved.parents and resolved != root_resolved:
            errors.append(f"{path.relative_to(root)}: link escapes skillset: {target}")
        elif not resolved.exists():
            errors.append(f"{path.relative_to(root)}: broken local link: {target}")


def iter_skill_markdown_files(skill_dir):
    for md_file in sorted(skill_dir.rglob("*.md")):
        if "node_modules" in md_file.parts:
            continue
        yield md_file


def validate_install_script(root, discovered_skills, errors):
    install_path = root / "install.sh"
    if not install_path.is_file():
        errors.append("install.sh: missing")
        return
    text = install_path.read_text(encoding="utf-8")
    match = INSTALL_SKILLS_BLOCK.search(text)
    if not match:
        errors.append("install.sh: missing SKILLS=(...) array")
        return
    listed = set(QUOTED_ITEM.findall(match.group(1)))
    missing_in_install = sorted(discovered_skills - listed)
    extra_in_install = sorted(listed - discovered_skills)
    for item in missing_in_install:
        errors.append(f"install.sh: missing skill entry: {item}")
    for item in extra_in_install:
        errors.append(f"install.sh: unknown skill entry: {item}")


def validate_repo(root=ROOT):
    root = Path(root).resolve()
    errors = []

    def fail(path, message):
        errors.append(f"{path.relative_to(root)}: {message}")

    skill_files = sorted(root.glob("skills/*/*/SKILL.md"))
    names = {}
    discovered_rel_dirs = set()
    expected_names = USER_INVOKED | MODEL_INVOKED

    readme_path = root / "README.md"
    readme = readme_path.read_text(encoding="utf-8") if readme_path.is_file() else None
    if readme is None:
        errors.append("README.md: missing")
    else:
        validate_links(readme_path, readme, errors, root)

    for path in skill_files:
        skill_dir = path.parent
        relative_skill = skill_dir.relative_to(root).as_posix()
        discovered_rel_dirs.add(relative_skill)
        content = path.read_text(encoding="utf-8")
        meta = frontmatter(path, content, errors, root)
        name = meta.get("name")
        if not name:
            fail(path, "missing skill name")
            continue
        if name in names:
            fail(path, f"duplicate skill name also used by {names[name].relative_to(root)}")
        names[name] = path
        if not meta.get("description"):
            fail(path, "missing description")
        disabled = meta.get("disable-model-invocation", "").lower() == "true"
        if name in USER_INVOKED and not disabled:
            fail(path, "entry skill must set disable-model-invocation: true")
        if name in MODEL_INVOKED and disabled:
            fail(path, "reusable skill must remain model-invocable")
        if name not in expected_names:
            fail(path, "skill is not registered in the invocation policy map")

        agent_file = skill_dir / "agents/openai.yaml"
        if not agent_file.is_file():
            fail(path, "missing agents/openai.yaml")
        else:
            policy = agent_file.read_text(encoding="utf-8")
            expected = "false" if name in USER_INVOKED else "true"
            if f"allow_implicit_invocation: {expected}" not in policy:
                fail(path, f"openai invocation policy must be {expected}")

        if name in {"huawei-ppt", "draw"} and not (skill_dir / "examples.md").is_file():
            fail(path, "visual skill requires GOOD/BAD examples.md")

        for md_file in iter_skill_markdown_files(skill_dir):
            md_text = md_file.read_text(encoding="utf-8")
            if "/Users/" in md_text:
                fail(md_file, "contains a machine-specific /Users path")
            if "dev-essentials/skills" in md_text:
                fail(md_file, "contains a legacy nested source path")
            validate_links(md_file, md_text, errors, root)

        examples_dir = skill_dir / "examples"
        if examples_dir.is_dir():
            for json_file in sorted(examples_dir.glob("*.json")):
                try:
                    json.loads(json_file.read_text(encoding="utf-8"))
                except json.JSONDecodeError as exc:
                    fail(json_file, f"invalid JSON: {exc}")

        bucket = skill_dir.parent.name
        if bucket not in BUCKETS:
            fail(path, f"unknown bucket: {bucket}")
        if readme is not None and f"(./{relative_skill}/SKILL.md)" not in readme:
            fail(readme_path, f"missing skill link: {relative_skill}/SKILL.md")

        bucket_readme = skill_dir.parent / "README.md"
        if not bucket_readme.is_file():
            fail(path, "missing bucket README.md")
        else:
            bucket_text = bucket_readme.read_text(encoding="utf-8")
            if f"(./{skill_dir.name}/SKILL.md)" not in bucket_text:
                fail(bucket_readme, f"missing link to {skill_dir.name}/SKILL.md")

        doc_path = root / "docs" / bucket / f"{name}.md"
        if not doc_path.is_file():
            fail(path, f"missing docs page: docs/{bucket}/{name}.md")
        else:
            doc_text = doc_path.read_text(encoding="utf-8")
            positions = []
            for section in DOC_SECTIONS:
                pos = doc_text.find(section)
                if pos == -1:
                    fail(doc_path, f"missing section: {section}")
                else:
                    positions.append(pos)
            if len(positions) == len(DOC_SECTIONS) and positions != sorted(positions):
                fail(doc_path, "docs sections are out of required order")

    missing_registered = sorted(expected_names - set(names))
    for missing_name in missing_registered:
        errors.append(f"skills: registered skill not found on disk: {missing_name}")

    for bucket in BUCKETS:
        bucket_readme = root / "skills" / bucket / "README.md"
        if bucket_readme.is_file():
            validate_links(bucket_readme, bucket_readme.read_text(encoding="utf-8"), errors, root)
        docs_dir = root / "docs" / bucket
        if docs_dir.is_dir():
            for doc_path in sorted(docs_dir.glob("*.md")):
                validate_links(doc_path, doc_path.read_text(encoding="utf-8"), errors, root)
                if doc_path.stem not in names:
                    fail(doc_path, f"orphan docs page has no matching skill: {doc_path.stem}")

    validate_install_script(root, discovered_rel_dirs, errors)

    lock_path = root / "sources.lock.json"
    if not lock_path.is_file():
        errors.append("sources.lock.json: missing")
    else:
        lock = json.loads(lock_path.read_text(encoding="utf-8"))
        covered_skills = set()
        for relative in lock.get("localSkills", []):
            covered_skills.add(relative)
            if not (root / relative / "SKILL.md").is_file():
                fail(lock_path, f"missing local skill: {relative}")
        for source in lock.get("sources", {}).values():
            for key in ("licenseFile", "localPatch"):
                if key in source and not (root / source[key]).is_file():
                    fail(lock_path, f"missing {key}: {source[key]}")
            for relative in source.get("importedFiles", []):
                if not (root / relative).is_file():
                    fail(lock_path, f"missing imported file: {relative}")
                parts = Path(relative).parts
                if len(parts) >= 3 and parts[0] == "skills":
                    covered_skills.add("/".join(parts[:3]))
        for missing_skill in sorted(discovered_rel_dirs - covered_skills):
            fail(lock_path, f"skill is not tracked in localSkills or importedFiles: {missing_skill}")

    return errors


def main():
    errors = validate_repo(ROOT)
    if errors:
        print("Skillset validation failed:\n")
        print("\n".join(f"- {error}" for error in errors))
        return 1
    skill_count = len(list(ROOT.glob("skills/*/*/SKILL.md")))
    print(f"Skillset validation passed: {skill_count} skills, invocation policies, README/docs links, install.sh and sources verified")
    return 0


if __name__ == "__main__":
    sys.exit(main())
