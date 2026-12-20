# Local TDD patch

Upstream reviewed at commit `6634aff3416b6cd9cc6ac825ab68349096ff35eb`.

The original import was supplied in `lean-skills-5skills-v2.zip`; its exact upstream import commit was not recorded. The local files were compared with the commit above on 2026-12-20.

Local changes in `engineering/tdd/SKILL.md`:

1. YAML description uses double quotes with escaped inner quotes; behavior is unchanged.
2. Pre-agreed seams also accept boundaries established by `design-align`, `diagnosing-bugs`, or low-risk `feat` workflows.
3. Missing `codebase-design` and `code-review` skills are replaced with a direct design checkpoint and post-green cleanup guidance.
4. The red step must run and fail for the expected behavior, not a syntax or import error.
5. Pure styling, declarative configuration, and repositories without a test runner use honest build/typecheck/smoke fallbacks.

`tests.md` and `mocking.md` remain upstream reference material. `agents/openai.yaml` adds local display and invocation metadata without changing the TDD discipline.

Aliases `plan` and `bug-fix` may appear in historical examples; canonical workflow names are `design-align` and `diagnosing-bugs`.
