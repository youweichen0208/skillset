import test from "node:test";
import assert from "node:assert/strict";
import type { AgentMessage } from "@earendil-works/pi-agent-core";
import type { AssistantMessage } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import planModeExtension from "../index.ts";

const ONE_STEP_PLAN = `## Goal Description
Update the readme.

## User Review Required
**WARNING** No other files are in scope.

## Proposed Changes
1. [MODIFY] README.md: add the approved line

## Verification Plan
1. Read README.md and confirm the new line`;

const TWO_STEP_PLAN = ONE_STEP_PLAN.replace(
	"## Verification Plan",
	"2. [NEW] README.test.md: document the verification result\n\n## Verification Plan",
);

function createThinkingAssistantMessage(thinking: string): AssistantMessage {
	return {
		...createAssistantMessage("Visible summary"),
		content: [
			{ type: "thinking", thinking },
			{ type: "text", text: "Visible summary" },
		],
	};
}

type CommandHandler = (args: string, ctx: ExtensionContext) => Promise<void> | void;
type ExtensionEvent = {
	type: string;
	messages?: AgentMessage[];
	message?: AgentMessage;
	messageType?: string;
};
type EventHandler = (event: ExtensionEvent, ctx: ExtensionContext) => Promise<unknown> | unknown;

function createAssistantMessage(text: string): AssistantMessage {
	return {
		role: "assistant",
		content: [{ type: "text", text }],
		api: "anthropic-messages",
		provider: "anthropic",
		model: "mock",
		usage: {
			input: 0,
			output: 0,
			cacheRead: 0,
			cacheWrite: 0,
			totalTokens: 0,
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
		},
		stopReason: "stop",
		timestamp: Date.now(),
	};
}

function setup(
	options: { activeTools?: string[]; selectChoice?: string; editorText?: string; planFlag?: boolean; sessionEntries?: unknown[] } = {},
) {
	let activeTools = options.activeTools ?? ["read", "bash", "edit", "write"];
	const commands = new Map<string, CommandHandler>();
	const handlers = new Map<string, EventHandler>();
	const sendMessages: { message: { customType?: string; content?: string }; options?: unknown }[] = [];
	const sentUserMessages: { text: string; options?: unknown }[] = [];
	const appendedEntries: { type: string; data?: unknown }[] = [];
	const selectCalls: string[][] = [];
	const notifications: string[] = [];
	const notificationDetails: { message: string; level?: string }[] = [];
	const uiEvents: string[] = [];
	const editorCalls: string[] = [];
	const widgetUpdates: { key: string; lines?: string[] }[] = [];
	const sessionEntries = options.sessionEntries ?? [];

	const api = {
		registerFlag() {},
		registerCommand(name: string, command: { handler: CommandHandler }) {
			commands.set(name, command.handler);
		},
		registerShortcut() {},
		on(event: string, handler: EventHandler) {
			handlers.set(event, handler);
		},
		getFlag: () => options.planFlag === true,
		getActiveTools: () => [...activeTools],
		setActiveTools(toolNames: string[]) {
			activeTools = [...toolNames];
		},
		sendMessage(message: { customType?: string; content?: string }, options?: unknown) {
			sendMessages.push({ message, options });
		},
		sendUserMessage(text: string, options?: unknown) {
			sentUserMessages.push({ text, options });
		},
		appendEntry(type: string, data?: unknown) {
			appendedEntries.push({ type, data });
		},
	} as unknown as ExtensionAPI;

	planModeExtension(api);

	const ctx = {
		hasUI: true,
		ui: {
			notify(message: string, level?: string) {
				notifications.push(message);
				notificationDetails.push({ message, level });
				uiEvents.push("notify");
			},
			async select(_title: string, choices: string[]) {
				selectCalls.push(choices);
				uiEvents.push("select");
				return options.selectChoice;
			},
			async editor(title: string) {
				editorCalls.push(title);
				return options.editorText;
			},
			setStatus() {},
			setWidget(key: string, lines?: string[]) {
				widgetUpdates.push({ key, lines });
			},
			theme: {
				fg: (_name: string, text: string) => text,
				strikethrough: (text: string) => text,
			},
		},
		sessionManager: { getEntries: () => sessionEntries },
	} as unknown as ExtensionContext;

	async function runCommand(name: string): Promise<void> {
		const command = commands.get(name);
		assert.ok(command, `Missing command: ${name}`);
		await command("", ctx);
	}

	async function emit(type: string, event: Omit<ExtensionEvent, "type"> = {}): Promise<unknown> {
		const handler = handlers.get(type);
		assert.ok(handler, `Missing ${type} handler`);
		return handler({ type, ...event }, ctx);
	}

	return {
		activeTools: () => activeTools,
		appendedEntries,
		editorCalls,
		emit,
		notifications,
		notificationDetails,
		runCommand,
		selectCalls,
		uiEvents,
		sendMessages,
		sentUserMessages,
		widgetUpdates,
	};
}

function assistantEvent(text: string): { messages: AgentMessage[] } {
	return { messages: [createAssistantMessage(text)] };
}

test("preserves custom active tools while toggling plan mode", async () => {
	const harness = setup({ activeTools: ["read", "bash", "edit", "write", "echo_tool"] });

	await harness.runCommand("plan");
	assert.deepEqual(harness.activeTools(), [
		"read",
		"bash",
		"echo_tool",
		"grep",
		"find",
		"ls",
	]);

	await harness.runCommand("plan");
	assert.deepEqual(harness.activeTools(), ["read", "bash", "edit", "write", "echo_tool"]);
});

test("does not prompt or restore tools without newly extracted plan steps", async () => {
	const harness = setup({ selectChoice: "Stay in plan mode" });
	await harness.runCommand("plan");

	await harness.emit("agent_end", assistantEvent("This file defines the command-line parser."));
	assert.equal(harness.selectCalls.length, 0);
	assert.equal(harness.sendMessages.length, 0);

	await harness.emit("agent_end", assistantEvent(ONE_STEP_PLAN));
	assert.equal(harness.selectCalls.length, 1);
	await harness.emit("agent_end", assistantEvent("The refined response has no implementable plan."));
	assert.equal(harness.selectCalls.length, 1);
	assert.ok(!harness.activeTools().includes("edit"));
	assert.ok(!harness.activeTools().includes("write"));
});

test("shows the exact thinking-derived plan before offering execution", async () => {
	const harness = setup({ selectChoice: "Stay in plan mode" });
	await harness.runCommand("plan");

	await harness.emit("agent_end", { messages: [createThinkingAssistantMessage(ONE_STEP_PLAN)] });
	assert.deepEqual(harness.uiEvents, ["notify", "notify", "select"]);
	assert.equal(harness.notifications.length, 2);
	assert.match(harness.notifications[1] ?? "", /\[MODIFY\] README\.md: add the approved line/);
});

test("context removes stale extension messages and preserves real user prompts", async () => {
	const harness = setup();
	const userMessage = {
		role: "user",
		content: "Explain why [PLAN MODE ACTIVE] appeared",
		timestamp: Date.now(),
	} as AgentMessage;
	const messages = [
		{ role: "custom", customType: "plan-mode-context", content: "old plan", display: false },
		{ role: "custom", customType: "plan-execution-context", content: "old execution", display: false },
		userMessage,
	] as unknown as AgentMessage[];

	const normalResult = (await harness.emit("context", { messages })) as { messages: AgentMessage[] };
	assert.deepEqual(normalResult.messages, [userMessage]);

	await harness.runCommand("plan");
	const planResult = (await harness.emit("context", { messages })) as { messages: AgentMessage[] };
	assert.deepEqual(planResult.messages, [userMessage]);
});

test("reinjects current mode instructions for custom-message runs", async () => {
	const plan = setup();
	await plan.runCommand("plan");
	const planInjection = (await plan.emit("before_agent_start", { messageType: "custom" })) as {
		message: { content: string };
	};
	assert.match(planInjection.message.content, /\[PLAN MODE ACTIVE\]/);

	const execution = setup({ selectChoice: "Execute the plan (track progress)" });
	await execution.runCommand("plan");
	await execution.emit("agent_end", assistantEvent(ONE_STEP_PLAN));
	const executionInjection = (await execution.emit("before_agent_start", { messageType: "custom" })) as {
		message: { content: string };
	};
	assert.match(executionInjection.message.content, /\[EXECUTING PLAN/);
});

test("injects project Plan rules and queues refinement without restoring tools", async () => {
	const harness = setup({ selectChoice: "Refine the plan", editorText: "Add a regression test." });
	await harness.runCommand("plan");

	const injection = (await harness.emit("before_agent_start", { messageType: "user" })) as {
		message: { content: string };
	};
	assert.match(injection.message.content, /AGENTS\.md/);
	assert.match(injection.message.content, /project needs an AGENTS\.md with Plan rules/);
	assert.doesNotMatch(injection.message.content, /\/init[-]agents/);
	assert.doesNotMatch(injection.message.content, /questionnaire/i);
	assert.match(injection.message.content, /Ask clarifying questions directly in your reply/);
	for (const heading of ["Goal Description", "User Review Required", "Proposed Changes", "Verification Plan"]) {
		assert.match(injection.message.content, new RegExp(`## ${heading}`));
	}
	assert.match(
		injection.message.content,
		/While read-only, deliver the Plan in the conversation\. After approval, follow AGENTS\.md to persist the approved Plan and Walkthrough in the same task artifact\./,
	);
	assert.doesNotMatch(injection.message.content, /Do not write a Plan file unless the user explicitly asks/);

	await harness.emit("agent_end", assistantEvent(ONE_STEP_PLAN));
	assert.deepEqual(harness.editorCalls, ["Refine the plan:"]);
	assert.deepEqual(harness.sentUserMessages, [
		{ text: "Add a regression test.", options: { deliverAs: "followUp" } },
	]);
	assert.ok(!harness.activeTools().includes("edit"));
	assert.ok(!harness.activeTools().includes("write"));
});

test("Execute restores the exact tools and triggers project-guided execution", async () => {
	const harness = setup({
		activeTools: ["read", "bash", "edit", "write", "echo_tool"],
		selectChoice: "Execute the plan (track progress)",
	});
	await harness.runCommand("plan");
	await harness.emit("agent_end", assistantEvent(ONE_STEP_PLAN));

	assert.deepEqual(harness.activeTools(), ["read", "bash", "edit", "write", "echo_tool"]);
	const execute = harness.sendMessages.find(({ message }) => message.customType === "plan-mode-execute");
	assert.ok(execute);
	assert.deepEqual(execute.options, { triggerTurn: true, deliverAs: "followUp" });
	assert.match(execute.message.content ?? "", /approved plan/);
	assert.match(execute.message.content ?? "", /TDD \/ Walkthrough/);
	assert.match(execute.message.content ?? "", /unified task-artifact rules/);
	assert.match(execute.message.content ?? "", /completed and verified/);
	assert.match(execute.message.content ?? "", /\[DONE:n\]/);

	const injection = (await harness.emit("before_agent_start", { messageType: "user" })) as {
		message: { content: string };
	};
	assert.match(injection.message.content, /AGENTS\.md/);
	assert.match(injection.message.content, /TDD \/ Walkthrough/);
	assert.match(injection.message.content, /unified task-artifact rules/);
	assert.match(injection.message.content, /completed and verified/);
});

test("explicit --plan overrides persisted disabled execution state", async () => {
	const harness = setup({
		planFlag: true,
		sessionEntries: [
			{
				type: "custom",
				customType: "plan-mode",
				data: {
					enabled: false,
					executing: true,
					todos: [{ step: 1, text: "[MODIFY] README.md: old step", completed: false }],
				},
			},
		],
	});

	await harness.emit("session_start");
	assert.ok(!harness.activeTools().includes("edit"));
	assert.ok(!harness.activeTools().includes("write"));
	const injection = (await harness.emit("before_agent_start", { messageType: "user" })) as {
		message: { content: string };
	};
	assert.match(injection.message.content, /\[PLAN MODE ACTIVE\]/);
	assert.doesNotMatch(injection.message.content, /\[EXECUTING PLAN/);
});

test("warns without offering execution when plan sections lack file-tagged steps", async () => {
	const harness = setup({ selectChoice: "Execute the plan (track progress)" });
	await harness.runCommand("plan");

	const untaggedPlan = `## Goal Description
Implement the feature.

## User Review Required
**IMPORTANT** Confirm scope.

## Proposed Changes
- Update src/index.ts to handle the new option

## Verification Plan
1. Run npm test`;

	await harness.emit("agent_end", assistantEvent(untaggedPlan));
	assert.equal(harness.selectCalls.length, 0);
	assert.equal(harness.sendMessages.length, 0);
	assert.ok(!harness.activeTools().includes("edit"));
	assert.ok(!harness.activeTools().includes("write"));
	const warning = harness.notificationDetails.at(-1);
	assert.equal(warning?.level, "warning");
	assert.match(warning?.message ?? "", /Plan sections found.*\[NEW\]\/\[MODIFY\]\/\[DELETE\]/);

	const prevNotificationCount = harness.notifications.length;
	await harness.emit(
		"agent_end",
		assistantEvent("Before writing ## Proposed Changes, please clarify whether empty values are allowed."),
	);
	assert.equal(harness.notifications.length, prevNotificationCount);
	assert.equal(harness.selectCalls.length, 0);
});

test("agent_end honors only affirmative whole-plan completion summaries", async () => {
	const completed = setup({ selectChoice: "Execute the plan (track progress)" });
	await completed.runCommand("plan");
	await completed.emit("agent_end", assistantEvent(ONE_STEP_PLAN));
	await completed.emit("agent_end", assistantEvent("All steps are complete."));
	assert.ok(completed.sendMessages.some(({ message }) => message.customType === "plan-complete"));

	const bareDone = setup({ selectChoice: "Execute the plan (track progress)" });
	await bareDone.runCommand("plan");
	await bareDone.emit("agent_end", assistantEvent(ONE_STEP_PLAN));
	await bareDone.emit("agent_end", assistantEvent("Implementation finished.\nDONE"));
	assert.ok(bareDone.sendMessages.some(({ message }) => message.customType === "plan-complete"));

	const incomplete = setup({ selectChoice: "Execute the plan (track progress)" });
	await incomplete.runCommand("plan");
	await incomplete.emit("agent_end", assistantEvent(ONE_STEP_PLAN));
	await incomplete.emit("agent_end", assistantEvent("not all steps done"));
	assert.ok(!incomplete.sendMessages.some(({ message }) => message.customType === "plan-complete"));
});

test("DONE markers update the progress widget and persisted execution state", async () => {
	const harness = setup({ selectChoice: "Execute the plan (track progress)" });
	await harness.runCommand("plan");
	await harness.emit("agent_end", assistantEvent(TWO_STEP_PLAN));
	await harness.emit("turn_end", { message: createAssistantMessage("First step verified [DONE:1]") });

	const widget = harness.widgetUpdates.findLast(({ key }) => key === "plan-todos");
	assert.ok(widget?.lines);
	assert.match(widget.lines[0] ?? "", /☑/);
	assert.match(widget.lines[1] ?? "", /☐/);
	const persisted = harness.appendedEntries.findLast(({ type }) => type === "plan-mode");
	assert.deepEqual(persisted, {
		type: "plan-mode",
		data: {
			enabled: false,
			executing: true,
			toolsBeforePlanMode: undefined,
			todos: [
				{ step: 1, text: "[MODIFY] README.md: add the approved line", completed: true },
				{ step: 2, text: "[NEW] README.test.md: document the verification result", completed: false },
			],
		},
	});
});
