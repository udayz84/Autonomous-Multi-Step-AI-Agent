/*
ARCHITECTURE NOTE:
- The executor runs steps sequentially (simple + easy to explain).
- Each step is effectively a "tool call" (calendar/notification/etc.).
- We implement retries here because retry policy is an execution concern, not planning.
*/
import { buildStepHandler } from "./stepHandlers";
export function createExecutor(args) {
    const { toolbox, maxRetries } = args;
    return {
        async executePlan(input) {
            const results = [];
            for (const step of input.steps) {
                const handler = buildStepHandler(step.id, toolbox);
                let attempt = 0;
                let finalStatus = "failed";
                let lastError;
                // attempt 1 + up to maxRetries additional tries => total attempts = 1 + maxRetries
                for (attempt = 1; attempt <= 1 + maxRetries; attempt++) {
                    input.onStepUpdate({
                        stepId: step.id,
                        status: "running",
                        attempt,
                        message: attempt === 1 ? "Starting step" : `Retrying (attempt ${attempt})`,
                        timestampMs: Date.now(),
                    });
                    try {
                        await handler({ task: input.task, runId: input.runId });
                        finalStatus = "succeeded";
                        input.onStepUpdate({
                            stepId: step.id,
                            status: "succeeded",
                            attempt,
                            message: "Step completed",
                            timestampMs: Date.now(),
                        });
                        break;
                    }
                    catch (e) {
                        lastError = e;
                        const message = e instanceof Error ? e.message : "Unknown error";
                        const isLastAttempt = attempt === 1 + maxRetries;
                        input.onStepUpdate({
                            stepId: step.id,
                            status: isLastAttempt ? "failed" : "running",
                            attempt,
                            error: message,
                            message: isLastAttempt ? "Step failed (no retries left)" : "Step failed, will retry",
                            timestampMs: Date.now(),
                        });
                        if (isLastAttempt) {
                            finalStatus = "failed";
                        }
                        else {
                            // Small backoff for realism (and to make the UI trace easier to follow).
                            await sleep(400);
                        }
                    }
                }
                results.push({
                    step,
                    finalStatus,
                    attempts: attempt,
                });
                // If a step fails, we stop the plan (typical agent behavior: fail-fast).
                // You can explain this as "prevent cascading failures".
                if (finalStatus !== "succeeded") {
                    // Attach last error for logs (not sent as hidden reasoning).
                    void lastError;
                    break;
                }
            }
            return results;
        },
    };
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
//# sourceMappingURL=executor.js.map