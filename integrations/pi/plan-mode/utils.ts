/**
 * Pure utility functions for plan mode.
 * Extracted for testability.
 */

// Destructive commands blocked in plan mode
const DESTRUCTIVE_PATTERNS = [
	/\brm\b/i,
	/\brmdir\b/i,
	/\bmv\b/i,
	/\bcp\b/i,
	/\bmkdir\b/i,
	/\btouch\b/i,
	/\bchmod\b/i,
	/\bchown\b/i,
	/\bchgrp\b/i,
	/\bln\b/i,
	/\btee\b/i,
	/\btruncate\b/i,
	/\bdd\b/i,
	/\bshred\b/i,
	/(^|[^<])>(?!>)/,
	/>>/,
	/\bnpm\s+(install|uninstall|update|ci|link|publish)/i,
	/\byarn\s+(add|remove|install|publish)/i,
	/\bpnpm\s+(add|remove|install|publish)/i,
	/\bpip\s+(install|uninstall)/i,
	/\bapt(-get)?\s+(install|remove|purge|update|upgrade)/i,
	/\bbrew\s+(install|uninstall|upgrade)/i,
	/\bgit\s+(add|commit|push|pull|merge|rebase|reset|checkout|branch\s+-[dD]|stash|cherry-pick|revert|tag|init|clone)/i,
	/\bsudo\b/i,
	/\bsu\b/i,
	/\bkill\b/i,
	/\bpkill\b/i,
	/\bkillall\b/i,
	/\breboot\b/i,
	/\bshutdown\b/i,
	/\bsystemctl\s+(start|stop|restart|enable|disable)/i,
	/\bservice\s+\S+\s+(start|stop|restart)/i,
	/\b(vim?|nano|emacs|code|subl)\b/i,
];

// Safe read-only commands allowed in plan mode
const SAFE_PATTERNS = [
	/^\s*cat\b/,
	/^\s*head\b/,
	/^\s*tail\b/,
	/^\s*less\b/,
	/^\s*more\b/,
	/^\s*grep\b/,
	/^\s*find\b/,
	/^\s*ls\b/,
	/^\s*pwd\b/,
	/^\s*echo\b/,
	/^\s*printf\b/,
	/^\s*wc\b/,
	/^\s*sort\b/,
	/^\s*uniq\b/,
	/^\s*diff\b/,
	/^\s*file\b/,
	/^\s*stat\b/,
	/^\s*du\b/,
	/^\s*df\b/,
	/^\s*tree\b/,
	/^\s*which\b/,
	/^\s*whereis\b/,
	/^\s*type\b/,
	/^\s*env\b/,
	/^\s*printenv\b/,
	/^\s*uname\b/,
	/^\s*whoami\b/,
	/^\s*id\b/,
	/^\s*date\b/,
	/^\s*cal\b/,
	/^\s*uptime\b/,
	/^\s*ps\b/,
	/^\s*top\b/,
	/^\s*htop\b/,
	/^\s*free\b/,
	/^\s*git\s+(status|log|diff|show|branch|remote|config\s+--get)/i,
	/^\s*git\s+ls-/i,
	/^\s*npm\s+(list|ls|view|info|search|outdated|audit)/i,
	/^\s*yarn\s+(list|info|why|audit)/i,
	/^\s*node\s+--version/i,
	/^\s*python\s+--version/i,
	/^\s*curl\s/i,
	/^\s*wget\s+-O\s*-/i,
	/^\s*jq\b/,
	/^\s*sed\s+-n/i,
	/^\s*awk\b/,
	/^\s*rg\b/,
	/^\s*fd\b/,
	/^\s*bat\b/,
	/^\s*eza\b/,
];

const COMPOUND_COMMAND_PATTERN = /[;&\r\n`|]|\$\(/;
const EXECUTING_OR_WRITING_ARGUMENT_PATTERNS = [
	/^\s*find\b.*\s-(?:delete|exec|execdir|ok|okdir)(?=\s|$)/i,
	/^\s*rg\b.*\s--pre(?:=\S*)?(?=\s|$)/i,
	/^\s*sort\b.*(?:\s-o\S*|\s--output(?:=\S*)?)(?=\s|$)/i,
	/^\s*tree\b.*(?:\s-o\S*|\s--output(?:=\S*)?)(?=\s|$)/i,
	/^\s*curl\b.*(?:\s-o\S*|\s--output(?:=\S*)?|\s--remote-name\b)(?=\s|$)/i,
	/^\s*git\s+remote\s+(?:add|remove|rename|set-url|set-head|prune|update)(?=\s|$)/i,
	/^\s*git\s+branch\s+(?:[^-\s]|-[dDmMcCf]\b|--(?:delete|move|copy|force|set-upstream-to|unset-upstream|edit-description)\b)/i,
	/^\s*npm\s+audit\s+fix(?=\s|$)/i,
];

export function isSafeCommand(command: string): boolean {
	// Fail closed before the allowlist: a safe prefix must never authorize another command.
	if (COMPOUND_COMMAND_PATTERN.test(command)) return false;
	if (EXECUTING_OR_WRITING_ARGUMENT_PATTERNS.some((p) => p.test(command))) return false;

	const isDestructive = DESTRUCTIVE_PATTERNS.some((p) => p.test(command));
	const isSafe = SAFE_PATTERNS.some((p) => p.test(command));
	return !isDestructive && isSafe;
}

export interface TodoItem {
	step: number;
	text: string;
	completed: boolean;
}

function stripFencedCodeBlocks(message: string): string {
	const lines = message.split(/\r?\n/);
	const out: string[] = [];
	let fenceChar: string | null = null;
	let fenceLen = 0;

	for (const line of lines) {
		const openMatch = /^[\t ]*(`{3,}|~{3,})/.exec(line);
		if (fenceChar === null) {
			if (openMatch) {
				fenceChar = openMatch[1][0];
				fenceLen = openMatch[1].length;
				continue;
			}
			out.push(line);
		} else if (
			openMatch &&
			openMatch[1][0] === fenceChar &&
			openMatch[1].length >= fenceLen &&
			/^[\t ]*(`{3,}|~{3,})[\t ]*$/.test(line)
		) {
			fenceChar = null;
			fenceLen = 0;
		}
	}
	return out.join("\n");
}

const PLAN_SECTION_HEADING_PATTERN =
	/^[\t ]*#{2,3}[\t ]+(?:\d+[.)][\t ]+)?(?:Goal Description|User Review Required|Proposed Changes|Verification Plan)\b/im;

export function hasPlanSectionHeading(message: string): boolean {
	return PLAN_SECTION_HEADING_PATTERN.test(stripFencedCodeBlocks(message));
}

export function extractPlanSteps(message: string): TodoItem[] {
	const headers = [...message.matchAll(/^##[\t ]+(?:\d+[.)][\t ]+)?Proposed Changes[\t ]*#*[\t ]*$/gim)];
	const lastHeader = headers.at(-1);
	if (!lastHeader || lastHeader.index === undefined) return [];

	const sectionStart = lastHeader.index + lastHeader[0].length;
	const remainder = message.slice(sectionStart);
	const nextHeader = /^##[\t ]+/m.exec(remainder);
	const planSection = remainder.slice(0, nextHeader?.index ?? remainder.length);
	const items: TodoItem[] = [];

	for (const match of planSection.matchAll(/^[\t ]*(\d+)[.)][\t ]+(.+)$/gm)) {
		const text = match[2]?.trim();
		if (!text || !/\[(?:NEW|MODIFY|DELETE)\]/.test(text)) continue;
		items.push({ step: items.length + 1, text, completed: false });
	}
	return items;
}

export function extractDoneSteps(message: string): number[] {
	const steps: number[] = [];
	// Canonical and bracket variants: [DONE:1], [DONE: 1], [DONE 1], [Done:1]
	for (const match of message.matchAll(/\[DONE\s*:?\s*(\d+)\]/gi)) {
		steps.push(Number(match[1]));
	}
	// "Done: 1" without brackets
	for (const match of message.matchAll(/\bDone\s*:\s*(\d+)\b/gi)) {
		steps.push(Number(match[1]));
	}
	// "Step 1 done", "Step 2 is complete", "Step 3 finished" — adjacency-anchored,
	// so "Step 9 is not done" / "Step 9 incomplete" never match.
	for (const match of message.matchAll(/\bStep\s*(\d+)\s+(?:is\s+)?(?:done|complete|completed|finished)\b/gi)) {
		steps.push(Number(match[1]));
	}
	return [...new Set(steps)];
}

export function markCompletedSteps(text: string, items: TodoItem[]): number {
	const doneSteps = extractDoneSteps(text);
	let marked = 0;
	for (const step of doneSteps) {
		const item = items.find((t) => t.step === step && !t.completed);
		if (item) {
			item.completed = true;
			marked++;
		}
	}
	return marked;
}

// Whole-plan completion phrasing, used as a fallback when the model summarizes
// without [DONE:n] tags. Only consulted on the run's final message (agent_end).
export function allStepsComplete(message: string): boolean {
	const sanitized = stripFencedCodeBlocks(message);
	const completionPatterns = [
		/\b(?:all|every)\s+steps?\s+(?:(?:are|is)\s+)?(?:done|complete|completed|finished)\b/gi,
		/\b(?:the\s+)?plan\s+(?:is\s+)?(?:complete|completed|done)\b/gi,
		/^\s*DONE\s*$/gm,
	];
	return completionPatterns.some((pattern) =>
		[...sanitized.matchAll(pattern)].some((match) => !/\bnot\s*$/i.test(sanitized.slice(0, match.index))),
	);
}
