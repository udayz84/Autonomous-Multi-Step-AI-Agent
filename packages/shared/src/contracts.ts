/*
ARCHITECTURE NOTE:
- This file holds "contracts": the shared language between frontend and backend.
- In industry, contracts are owned either by:
  1) an OpenAPI schema repo, or
  2) a shared TS package (like this), or
  3) a generated client (e.g., from protobuf).
- For a placement project, a small shared TS package is the simplest professional approach.
*/

export type AgentRunRequest = {
  task: string;
};

export type AgentRunResponse = {
  runId: string;
};

export type StepStatus = "pending" | "running" | "succeeded" | "failed" | "skipped";

export type AgentStep = {
  id: string;
  title: string;
  tool?: "calendar" | "notification" | "parser" | "other";
};

export type AgentStepUpdate = {
  stepId: string;
  status: StepStatus;
  attempt: number; // attempt 1 is first try; retries increment this
  message?: string; // user-facing explanation (NOT hidden reasoning)
  error?: string; // error message if any
  timestampMs: number;
};

export type AgentRunSummary = {
  runId: string;
  task: string;
  status: "running" | "succeeded" | "failed";
  steps: Array<{
    step: AgentStep;
    finalStatus: StepStatus;
    attempts: number;
  }>;
};

/*
SSE EVENT MODEL:
- We stream "events" so the UI can render a live execution trace.
- This is the safe alternative to exposing raw chain-of-thought.
*/
export type AgentStreamEvent =
  | {
      type: "run.started";
      runId: string;
      task: string;
      steps: AgentStep[];
      timestampMs: number;
    }
  | {
      type: "step.updated";
      runId: string;
      update: AgentStepUpdate;
    }
  | {
      type: "run.completed";
      runId: string;
      summary: AgentRunSummary;
    }
  | {
      type: "run.error";
      runId: string;
      message: string;
      timestampMs: number;
    };

