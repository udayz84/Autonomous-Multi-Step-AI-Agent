/*
ARCHITECTURE NOTE:
- Step handlers are the "tool calling" layer:
  they translate a step id into an actual action using the Toolbox.
- Keeping handlers in a dedicated file gives you a clear interview story:
  Planner => Steps, Executor => Retry/Orchestration, Handlers => Tool calls.
*/
export function buildStepHandler(stepId, toolbox) {
    switch (stepId) {
        case "parse":
            return async () => {
                // Parsing happens in planner already; this step exists to make the trace explicit in the UI.
                await toolbox.delay(200);
            };
        case "calendar.book":
            return async (ctx) => {
                const extracted = toolbox.parser.extract(taskToText(ctx.task));
                const person = extracted.person ?? "John";
                const startIso = extracted.whenIso ?? new Date(Date.now() + 60 * 60 * 1000).toISOString();
                await toolbox.calendar.createMeeting({
                    with: person,
                    startIso,
                    durationMinutes: 30,
                });
            };
        case "notify.team":
            return async (ctx) => {
                const extracted = toolbox.parser.extract(taskToText(ctx.task));
                const person = extracted.person ?? "John";
                const when = extracted.whenIso ? new Date(extracted.whenIso).toLocaleString() : "soon";
                await toolbox.notification.send({
                    channel: "team",
                    message: `Meeting booked with ${person} at ${when}.`,
                });
            };
        default:
            return async (_ctx) => {
                throw new Error(`No handler registered for step '${stepId}'`);
            };
    }
}
function taskToText(task) {
    return task.trim();
}
//# sourceMappingURL=stepHandlers.js.map