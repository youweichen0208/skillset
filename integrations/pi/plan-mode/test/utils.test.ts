import test from "node:test";
import assert from "node:assert/strict";
import { allStepsComplete, extractPlanSteps, hasPlanSectionHeading, isSafeCommand } from "../utils.ts";

test("isSafeCommand allows allowlisted read-only commands", () => {
	assert.equal(isSafeCommand("git status --short"), true);
	assert.equal(isSafeCommand('rg "Plan" AGENTS.md'), true);
	assert.equal(isSafeCommand("curl https://example.com"), true);
	assert.equal(isSafeCommand("git branch --show-current"), true);
	assert.equal(isSafeCommand("git remote -v"), true);
	assert.equal(isSafeCommand("npm audit --json"), true);
});

test("isSafeCommand rejects compound commands and arguments that write or execute", () => {
	const commands = [
		"git commit -m 'change'",
		"cat AGENTS.md > /tmp/x",
		"cat AGENTS.md; git status",
		"cat AGENTS.md && git status",
		"cat AGENTS.md || git status",
		"cat AGENTS.md\ngit status",
		"printf x | bash",
		"echo $(git status)",
		"echo `git status`",
		"find . -delete",
		"find . -exec cat {} +",
		"find . -execdir cat {} +",
		"rg --pre 'cmd' pattern",
		"sort -o /tmp/x",
		"tree -o /tmp/x",
		"curl -o /tmp/plan-mode-review https://example.com",
		"git remote add origin https://example.com/repo.git",
		"git branch review-branch",
		"npm audit fix",
	];

	for (const command of commands) {
		assert.equal(isSafeCommand(command), false, command);
	}
});

test("allStepsComplete accepts affirmative summaries and rejects negated ones", () => {
	assert.equal(allStepsComplete("All steps are complete."), true);
	assert.equal(allStepsComplete("Every step is done."), true);
	assert.equal(allStepsComplete("The plan is complete."), true);
	assert.equal(allStepsComplete("Implementation finished.\nDONE"), true);
	assert.equal(allStepsComplete("DONE"), true);
	assert.equal(allStepsComplete("DONE: 1"), false);
	assert.equal(allStepsComplete("NOT DONE"), false);
	assert.equal(allStepsComplete("Example:\n```\nDONE\n```"), false);
	assert.equal(allStepsComplete("not all steps done"), false);
	assert.equal(allStepsComplete("not every step complete"), false);
	assert.equal(allStepsComplete("The plan is not complete."), false);
});

test("hasPlanSectionHeading detects line-anchored plan headings and ignores inline or fenced mentions", () => {
	assert.equal(hasPlanSectionHeading("## Goal Description\nFix parser."), true);
	assert.equal(hasPlanSectionHeading("## 3. Proposed Changes\n- update file"), true);
	assert.equal(hasPlanSectionHeading("### Verification Plan\n1. Run tests"), true);
	assert.equal(hasPlanSectionHeading("I will output ## Proposed Changes after you confirm."), false);
	assert.equal(hasPlanSectionHeading("Template:\n```md\n## Proposed Changes\n```"), false);
});

test("extractPlanSteps reads three file-tagged steps from a complete four-section plan", () => {
	const message = `## Goal Description
Add the requested feature.

## User Review Required
**IMPORTANT** Confirm the scope.

## Proposed Changes
1. [MODIFY] \`src/feature.ts\`: add the behavior
2. [NEW] test/feature.test.ts: cover the public behavior
3. [DELETE] src/obsolete.ts: remove the old implementation

## Verification Plan
1. Run the focused feature test
2. [MODIFY] verification-only.ts must not become a step`;

	assert.deepEqual(extractPlanSteps(message), [
		{ step: 1, text: "[MODIFY] `src/feature.ts`: add the behavior", completed: false },
		{ step: 2, text: "[NEW] test/feature.test.ts: cover the public behavior", completed: false },
		{ step: 3, text: "[DELETE] src/obsolete.ts: remove the old implementation", completed: false },
	]);
});

test("extractPlanSteps reads only the last Proposed Changes section", () => {
	const message = `Plan:
1. [MODIFY] draft.ts: ignore this thinking draft

## Proposed Changes
7. [MODIFY] old.ts: ignore this superseded plan
## Verification Plan
1. Run the old test

## Proposed Changes
4) [NEW] final.ts: keep this final step
8. [DELETE] old-final.ts: keep this second final step
## Verification Plan
1. [MODIFY] verification.ts: do not extract verification work`;

	assert.deepEqual(extractPlanSteps(message), [
		{ step: 1, text: "[NEW] final.ts: keep this final step", completed: false },
		{ step: 2, text: "[DELETE] old-final.ts: keep this second final step", completed: false },
	]);
});

test("extractPlanSteps supports numbered and case-insensitive Proposed Changes headings", () => {
	const message = `## 3. proposed changes
1. [MODIFY] src/app.ts: fix edge case
## 4. Verification Plan
1. Run unit tests`;

	assert.deepEqual(extractPlanSteps(message), [
		{ step: 1, text: "[MODIFY] src/app.ts: fix edge case", completed: false },
	]);
});

test("extractPlanSteps rejects unmarked, verification-only, and legacy Plan items", () => {
	assert.deepEqual(
		extractPlanSteps(`## Proposed Changes
1. Modify src/feature.ts without a file marker
## Verification Plan
1. [MODIFY] verification-only.ts is not an implementation step`),
		[],
	);
	assert.deepEqual(
		extractPlanSteps(`## Verification Plan
1. [NEW] verification-only.ts is not an implementation step`),
		[],
	);
	assert.deepEqual(extractPlanSteps("Plan:\n1. [MODIFY] legacy.ts: old format"), []);
});
