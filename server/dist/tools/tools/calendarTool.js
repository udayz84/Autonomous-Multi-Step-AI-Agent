/*
ARCHITECTURE NOTE:
- This tool calls our mock Calendar API via HTTP.
- Why HTTP (even though it's the same backend)?
  Because it simulates a real integration boundary:
  the agent "tool call" looks like it would in production.
*/
const BASE_URL = process.env.MOCK_API_BASE_URL ?? "http://localhost:3001/api/mock";
export function createCalendarTool() {
    return {
        async createMeeting(input) {
            const res = await fetch(`${BASE_URL}/calendar/create-meeting`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(input),
            });
            if (!res.ok) {
                const text = await res.text().catch(() => "");
                throw new Error(`Calendar API failed (${res.status}): ${text || res.statusText}`);
            }
            return (await res.json());
        },
    };
}
//# sourceMappingURL=calendarTool.js.map