/*
ARCHITECTURE NOTE:
- A Toolbox is the agent's abstraction over external capabilities ("tools").
- The executor/handlers depend on the toolbox interface, not on HTTP details.
- This makes tools mockable, swappable, and easy to explain in interviews.
*/
import { createParserTool } from "./tools/parserTool";
import { createCalendarTool } from "./tools/calendarTool";
import { createNotificationTool } from "./tools/notificationTool";
export function createToolbox() {
    return {
        parser: createParserTool(),
        calendar: createCalendarTool(),
        notification: createNotificationTool(),
        delay: (ms) => new Promise((r) => setTimeout(r, ms)),
    };
}
//# sourceMappingURL=toolbox.js.map