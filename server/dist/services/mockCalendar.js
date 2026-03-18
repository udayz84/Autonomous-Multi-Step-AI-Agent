/*
ARCHITECTURE NOTE:
- Mock services simulate external dependencies while keeping your demo deterministic.
- We intentionally add a small failure probability to demonstrate retries in the UI.
*/
export async function mockCalendarCreateMeeting(input) {
    await sleep(250);
    // ~20% failure rate to visibly trigger retry logic.
    if (Math.random() < 0.2) {
        throw new Error("Calendar service temporary failure");
    }
    const meetingId = "mtg_" + Math.random().toString(16).slice(2);
    void input;
    return { meetingId };
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
//# sourceMappingURL=mockCalendar.js.map