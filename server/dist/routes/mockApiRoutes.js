/*
ARCHITECTURE NOTE:
- These are mock "tool APIs" that simulate external services:
  - Calendar API: create meeting
  - Notification API: send message
- We keep them behind `/api/mock/*` so the agent calls them just like real integrations.
*/
import express from "express";
import { z } from "zod";
import { mockCalendarCreateMeeting } from "../services/mockCalendar";
import { mockNotificationSend } from "../services/mockNotification";
export const mockApiRouter = express.Router();
mockApiRouter.post("/calendar/create-meeting", async (req, res) => {
    const schema = z.object({
        with: z.string().min(1),
        startIso: z.string().min(1),
        durationMinutes: z.number().int().positive().default(30),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.message });
    const result = await mockCalendarCreateMeeting(parsed.data);
    res.json(result);
});
mockApiRouter.post("/notification/send", async (req, res) => {
    const schema = z.object({
        channel: z.enum(["team", "email", "slack"]).default("team"),
        message: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: parsed.error.message });
    const result = await mockNotificationSend(parsed.data);
    res.json(result);
});
//# sourceMappingURL=mockApiRoutes.js.map