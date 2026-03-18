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
    attempt: number;
    message?: string;
    error?: string;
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
export type AgentStreamEvent = {
    type: "run.started";
    runId: string;
    task: string;
    steps: AgentStep[];
    timestampMs: number;
} | {
    type: "step.updated";
    runId: string;
    update: AgentStepUpdate;
} | {
    type: "run.completed";
    runId: string;
    summary: AgentRunSummary;
} | {
    type: "run.error";
    runId: string;
    message: string;
    timestampMs: number;
};
//# sourceMappingURL=contracts.d.ts.map