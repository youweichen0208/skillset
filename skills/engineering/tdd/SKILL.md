---
name: tdd
description: "Test-driven development (测试驱动、先写失败测试、红绿循环、回归测试). Use when building features or fixing bugs test-first, writing integration tests, or verifying behavior at public seams."
---

# Test-Driven Development

TDD is the red → green loop through **public behavior seams**. Follow these rules on every cycle; check `GLOSSARY.md` or local ADRs only if present in the repo.

## 1. Test at public seams

- A **seam** is the public interface where behavior is observed without reaching into internals. Never import private helpers or test implementation details.
- **Confirm seams only when ambiguous:** If seams are already agreed in the current workflow (`/plan` Test Seams, `/bug-fix` repro entry, low-risk `/feat`), or the user gave a complete written spec / unattended task, state the chosen public seams in 1–2 lines and proceed immediately. Only pause to ask when the public interface or requirements are genuinely ambiguous.

## 2. Anti-patterns to avoid

- **Implementation-coupled:** mocking internal collaborators, importing private helpers, or asserting internal state instead of public outcomes.
- **Tautological:** recomputing expected values with the same formula as production code; use independent known-good literals or worked examples.
- **Mock drift:** letting boundary mocks return shapes/errors the real dependency never would.
- **Over-specified:** asserting uncontracted error phrasing, private exports, or unpromised internal timing. Assert only documented public outcomes and explicit error codes so any valid implementation passes.
- **Horizontal slicing:** writing an entire test suite upfront before implementing anything. Use vertical behavior slices instead.

## 3. Rules of the loop

- **Red before green (hard gate):** Write the failing test(s) first and **run the test command directly** (do not pipe `npm test | grep/tail` without `pipefail`, which masks red exit codes). Confirm it fails for the expected missing behavior or target bug—not a syntax/import error—before editing production code.
- **Batch by behavior seam (keep roundtrips tight):** Group closely related assertions for one behavior seam into **1–3 focused tests** per red → green cycle. For small single-module contracts, **1–2 total cycles** usually suffice—do not run a separate shell roundtrip for every tiny assertion.
- **Refactor only after green:** Skip refactoring if the minimal passing code is already clean; if you clean up obvious duplication, re-run the suite once.
- **When TDD doesn't fit:** Only pure UI styling/copy, declarative config, or repos without a test runner—state why briefly and fall back to typecheck, build, or smoke check.

*(On-demand only: read [tests.md](tests.md) or [mocking.md](mocking.md) only when unsure how to structure a test or when mocking an external boundary; do **not** pre-read them on routine tasks.)*
