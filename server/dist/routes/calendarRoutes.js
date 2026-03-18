/*
ARCHITECTURE NOTE (why this file exists):
- We keep the Calendar mock as its own router file because in real projects each integration
  grows independently (auth, rate limits, schemas, retries, logging).
- Splitting routes into small feature-focused files keeps the server scalable and readable:
  you can add `/api/calendar/*` endpoints without touching unrelated routes.
*/
import express from "express";
import { z } from "zod";
export const calendarRouter = express.Router();
/*
WHY SIMULATE FAILURES?
- Agents are orchestration systems, so reliability is a big deal.
- If every mock call always succeeds, you never test the most important part: retries and recovery.
- We intentionally fail 20% of the time with HTTP 503 so you can watch the agent retry in the UI.
*/
const CreateMeetingBodySchema = z.object({
    title: z.string().min(1),
    attendee: z.string().min(1),
    date: z.string().min(1), // beginner-friendly: keep as string (e.g. "2026-03-18")
    time: z.string().min(1), // beginner-friendly: keep as string (e.g. "15:00")
});
calendarRouter.post("/", (req, res) => {
    const parsed = CreateMeetingBodySchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
    }
    // 20%: simulate transient service outage / upstream downtime.
    if (Math.random() < 0.2) {
        /*
        REAL INTEGRATION NOTE:
        - A real Calendar integration would call Google Calendar / Microsoft Graph, etc.
        - Failures could be:
          - 503/502 from the provider,
          - timeouts/network errors,
          - 401/403 if your access token expired,
          - 429 rate limits (backoff needed).
        - Your agent's retry logic (with max retries) is exactly what makes this robust.
        */
        return res.status(503).json({
            error: "Calendar service temporarily unavailable (simulated)",
        });
    }
    // 80%: success response with a fake meeting ID.
    const meetingId = `mtg_${Math.random().toString(16).slice(2)}`;
    return res.json({
        ok: true,
        meetingId,
    });
});
//# sourceMappingURL=calendarRoutes.js.map