#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEFAULT_TARGET="${HOME:+$HOME/.agents/skills}"
MODE="copy"
FORCE=0
TARGET_DIR=""
SKILLS=(
  "skills/engineering/evidence-answer"
  "skills/engineering/design-align"
  "skills/engineering/diagnosing-bugs"
  "skills/engineering/feat"
  "skills/engineering/tdd"
  "skills/presentation/huawei-ppt"
  "skills/visualization/hand-drawn-diagrams"
)
ALIASES=(
  "ask:evidence-answer"
  "plan:design-align"
  "bug-fix:diagnosing-bugs"
)

usage() {
  cat <<'EOF'
Usage: ./install.sh [--link] [--force] [target_skills_dir]

Options:
  --link   Link source skills for local development; aliases link to canonical skills
  --force  Replace existing canonical skills and aliases after checking local changes
  -h       Show this help

Default target: ~/.agents/skills
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --link) MODE="link"; shift ;;
    --force) FORCE=1; shift ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "Error: Unknown option: $1" >&2; usage >&2; exit 1 ;;
    *)
      if [[ -n "$TARGET_DIR" ]]; then echo "Error: Multiple target directories" >&2; exit 1; fi
      TARGET_DIR="$1"; shift ;;
  esac
done

TARGET_DIR="${TARGET_DIR:-$DEFAULT_TARGET}"
if [[ -z "$TARGET_DIR" ]]; then echo "Error: HOME is not set; pass a target explicitly" >&2; exit 1; fi
mkdir -p "$TARGET_DIR"

prepare_target() {
  local dst="$1"
  if [[ -e "$dst" || -L "$dst" ]]; then
    if [[ "$FORCE" -eq 1 ]]; then
      rm -rf "$dst"
      return 0
    fi
    echo "Skip: $dst already exists (use --force to replace)"
    return 1
  fi
  return 0
}

for relative in "${SKILLS[@]}"; do
  src="$SCRIPT_DIR/$relative"
  name="$(basename "$relative")"
  dst="$TARGET_DIR/$name"
  if [[ ! -f "$src/SKILL.md" ]]; then echo "Error: Missing $src/SKILL.md" >&2; exit 1; fi
  if ! prepare_target "$dst"; then continue; fi
  if [[ "$MODE" == "link" ]]; then
    ln -s "$src" "$dst"
    echo "Linked: $name"
  else
    mkdir -p "$dst"
    (cd "$src" && tar --exclude=node_modules --exclude=.DS_Store -cf - .) | tar -C "$dst" -xf -
    echo "Copied: $name"
  fi
done

for mapping in "${ALIASES[@]}"; do
  alias="${mapping%%:*}"
  canonical="${mapping##*:}"
  canonical_dst="$TARGET_DIR/$canonical"
  alias_dst="$TARGET_DIR/$alias"
  if [[ ! -d "$canonical_dst" ]]; then
    echo "Skip alias: $alias (canonical $canonical is unavailable)"
    continue
  fi
  if ! prepare_target "$alias_dst"; then continue; fi
  ln -s "$canonical_dst" "$alias_dst"
  echo "Alias: $alias -> $canonical"
done
