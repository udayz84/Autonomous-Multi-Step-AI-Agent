/*
  ARCHITECTURE NOTE:
  - The agent core is written as plain JS for readability.
  - The server is TypeScript, so we provide this minimal .d.ts file to:
    - keep type-checking strict,
    - avoid "implicit any" errors,
    - document the shape of the agent's inputs/outputs.
*/

export type AgentStepStatusUpdate = {
  step: number;
  status: "running" | "succeeded" | "failed";
  result?: unknown;
  error?: unknown;
  timestamp: string;
};

export type AgentExecution = {
  task: string;
  steps: Array<unknown>;
  log: AgentStepStatusUpdate[];
};

export function runAgent(
  rawTask: string,
  emitStatus?: (update: AgentStepStatusUpdate) => void,
): Promise<AgentExecution>;

