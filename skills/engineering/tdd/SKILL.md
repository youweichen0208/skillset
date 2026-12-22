---
name: tdd
description: "Test-driven development (测试驱动、先写失败测试、红绿循环、回归测试). Use when building features or fixing bugs test-first, writing integration tests, or verifying behavior at public seams."
---

# Test-Driven Development

TDD is the red → green loop through **public behavior seams**. Follow these rules on every cycle; check `GLOSSARY.md` or local ADRs only if present in the repo.

## 1. Test at public seams

- A **seam** is the public interface where behavior is observed without reaching into internals. Never import private helpers or test implementation details.
- **Confirm seams only when ambiguous:** If seams are already agreed in the current workflow (`/plan` Test Seams, `/bug-fix` repro entry, low-risk `/feat`), or the user gave a complete written spec / unattended task, state the chosen public seams briefly and proceed immediately. Only pause to ask when requirements are genuinely ambiguous.

## 2. Anti-patterns to avoid

- **Implementation-coupled:** mocking internal collaborators, importing private helpers, or asserting internal state instead of public outcomes.
- **Tautological:** recomputing expected values with the same formula as production code; use independent known-good literals or worked examples.
- **Mock drift:** letting boundary mocks return shapes/errors the real dependency never would.
- **Over-specified:** asserting uncontracted error phrasing, private exports, or unpromised timing. Assert only documented public outcomes and explicit error codes.
- **Horizontal slicing:** writing an entire test suite upfront before implementing anything. Use vertical behavior slices instead.

## 3. Rules of the loop

- **Red before green (hard gate):** Write the failing test(s) first and **run the test command directly** (do not pipe `npm test | grep/tail` without `pipefail`, which masks red exit codes). Confirm it fails for the expected missing behavior or target bug—not a syntax/import error—before editing production code.
- **Batch by behavior seam & pace multi-stage work:** Group related assertions into **1–3 focused tests** per red → green cycle. For small contracts, **1–2 cycles** suffice; for multi-module or multi-stage tasks, aim for **1–2 core cycles per public module/stage** instead of 10+ micro-roundtrips that inflate context re-reads.
- **Bounded & leak-free test runs:** For tests involving HTTP servers, child processes, timers, or async queues, always close active connections/handles in `finally` and enforce a short test/command timeout so one hung test never stalls the session.
- **Refactor only after green:** Skip refactoring if minimal passing code is already clean; if you clean up duplication, re-run tests once.
- **When TDD doesn't fit:** Only pure UI styling/copy, declarative config, or repos without a test runner—state why briefly and fall back to typecheck, build, or smoke check.

*(On-demand only: read [tests.md](tests.md) or [mocking.md](mocking.md) only when unsure how to structure tests or mock boundaries; do **not** pre-read.)*
