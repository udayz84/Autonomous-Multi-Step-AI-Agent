/*
ARCHITECTURE NOTE:
- This file is the "orchestrator" that wires together:
  planner (decompose task) + executor (run each step) + tool calls (mock APIs)
- Keeping orchestration separate helps you explain:
  "planning" vs "execution" vs "tooling" in interviews.
*/

import type { AgentRunSummary, AgentStep, AgentStreamEvent } from "@agent/shared";
import { createPlanner } from "../agent/planner";
import { createExecutor } from "../agent/executor";
import { createToolbox } from "../tools/toolbox";

export async function runTaskInBackground(args: {
  runId: string;
  task: string;
  publish: (event: AgentStreamEvent) => void;
}) {
  const { runId, task, publish } = args;

  const planner = createPlanner();
  const toolbox = createToolbox();
  const executor = createExecutor({ toolbox, maxRetries: 2 });

  const plan = planner.decompose(task);

  publish({
    type: "run.started",
    runId,
    task,
    steps: plan.steps,
    timestampMs: Date.now(),
  });

  const stepResults = await executor.executePlan({
    runId,
    task,
    steps: plan.steps,
    onStepUpdate: (update) => {
      publish({ type: "step.updated", runId, update });
    },
  });

  const succeeded = stepResults.every((r) => r.finalStatus === "succeeded");

  const summary: AgentRunSummary = {
    runId,
    task,
    status: succeeded ? "succeeded" : "failed",
    steps: stepResults.map((r) => ({
      step: r.step,
      finalStatus: r.finalStatus,
      attempts: r.attempts,
    })),
  };

  publish({
    type: "run.completed",
    runId,
    summary,
  });
}

