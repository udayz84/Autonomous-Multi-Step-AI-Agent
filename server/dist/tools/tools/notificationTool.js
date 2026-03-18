/*
ARCHITECTURE NOTE:
- Same pattern as Calendar tool: HTTP call to a mock Notification API.
- Consistent tool wrappers make the executor/handlers small and focused.
*/
const BASE_URL = process.env.MOCK_API_BASE_URL ?? "http://localhost:3001/api/mock";
export function createNotificationTool() {
    return {
        async send(input) {
            const res = await fetch(`${BASE_URL}/notification/send`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(input),
            });
            if (!res.ok) {
                const text = await res.text().catch(() => "");
                throw new Error(`Notification API failed (${res.status}): ${text || res.statusText}`);
            }
            return (await res.json());
        },
    };
}
//# sourceMappingURL=notificationTool.js.map