---
name: tdd
description: "Test-driven development (测试驱动、先写失败测试、红绿循环、回归测试). Use when building features or fixing bugs test-first, writing integration tests, or verifying behavior at public seams."
---

# Test-Driven Development

TDD is the red → green loop. This skill is the reference that makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Every section applies on every cycle: consult them before and during the loop, not after.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the user — unless the seam is already agreed in the current workflow (e.g. `/spec` Test Seams, `/bug-fix` repro entry, or a low-risk `/feat` boundary), or the user has already supplied a complete written specification / unattended task (in which case, state the chosen public seams briefly and proceed). No test is written at an unconfirmed seam when requirements are ambiguous. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

When the shape of that interface is itself in question (module depth, where the seam belongs, what the interface should expose), flag the design choice briefly to the user instead of guessing.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Mock drift**: a boundary mock returns, raises or writes something the real dependency never would, so the test passes against behaviour that doesn't exist. Take the mock's behaviour from an independent source of truth too: a recorded response, the dependency's docs or types, a contract test.
- **Over-specified**: asserts details the public contract/spec never promised—such as uncontracted error phrasing, private helper exports, or unpromised sync-vs-async / intermediate timing details. The tell: another valid implementation of the exact same public spec fails your test. Assert only documented public outcomes and explicit error codes.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical behavior slices** instead: one coherent behavior seam (a small focused batch of 1–3 tests for that seam) → one minimal implementation → repeat, each slice a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first and actually run it to confirm it fails for the expected missing behavior or target bug (not a syntax or import error), then write only enough code to pass it. Don't anticipate future tests or add speculative features.
- **Slice by behavior seam, not single assertion.** Group closely related assertions for one behavior seam into a single red → green cycle (typically 1–3 focused tests per seam) instead of running a full tool roundtrip for every tiny assertion. This preserves tracer-bullet feedback without multiplying agent roundtrips and context re-reads.
- **Refactor only after green.** Do not refactor mid-loop; after all slices pass, do a light cleanup only for obvious duplication or unclear naming and re-run tests (skip if nothing warrants cleanup).
- **When TDD doesn't fit:** Only for pure UI styling/copy, declarative config, or repos without a test runner—state why briefly and fall back to typecheck, build, or a minimal smoke check. Do not skip red-before-green on logic changes simply because an edit looks small.
