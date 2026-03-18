/*
  Server Entry Point (Express)
  ===========================

  This file is a simple, beginner-readable "app entry point" that starts the agent server.

  NOTE ABOUT THIS ENTRYPOINT:
  - This file is intentionally self-contained and does NOT import `dist/` or `src/`.
  - Why? Because the TypeScript build output may use bundler-style imports that Node cannot
    execute without a bundler (missing `.js` extensions in internal imports).
  - A self-contained entry point is the easiest to run and explain in interviews:
      node server/index.js
*/

import express from "express";
import cors from "cors";
import { runAgent } from "./agent/agent.js";
// Imported to document runtime config in one place (even if not all are used directly in this file).
import { MAX_RETRIES, RETRY_DELAY_MS, API_TIMEOUT } from "./constants.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

/*
  Why middleware order matters in Express
  --------------------------------------
  Express runs middleware top-to-bottom in the order you register it.
  That means:
  - If you mount routes BEFORE `express.json()`, then `req.body` will be undefined.
  - If you add your error handler too early, it won't catch errors from routes registered later.
*/

/*
  CORS (Cross-Origin Resource Sharing)
  -----------------------------------
  Browsers block requests from one origin to another by default for safety.
  Example: your React dev server runs at http://localhost:3000 but your API runs at http://localhost:3001.
  Without CORS, the browser will refuse the call even if the backend is working correctly.

  In local development we allow the frontend origin explicitly.
*/
app.use(
  cors({
    origin: "http://localhost:3000",
  }),
);

// Parse incoming JSON bodies. Must come before routes that read `req.body`.
app.use(express.json({ limit: "1mb" }));

/*
  Health check endpoint (standard in production)
  ----------------------------------------------
  A health check is a tiny endpoint used by:
  - load balancers / Kubernetes to know if the service is alive,
  - uptime monitors,
  - your own debugging ("is the server running?").

  Keeping it simple and fast is the goal.
*/
app.get("/", (_req, res) => {
  res.json({ status: "Agent server running" });
});

/*
  Why we separate routes (even in one file)
  ----------------------------------------
  In larger apps you put each route group in its own file (scalability).
  For this college entry point, we still keep the same mental model by grouping
  endpoints under clear prefixes:
    /api/calendar
    /api/notify
    /api/agent
*/

// -------------------------
// /api/calendar (mock)
// -------------------------
app.post("/api/calendar", (req, res) => {
  const { title, attendee, date, time } = req.body ?? {};

  if (!title || !attendee || !date || !time) {
    return res.status(400).json({
      error: "Missing required fields: { title, attendee, date, time }",
    });
  }

  /*
    Why simulate failures?
    ---------------------
    - Agents need retries and resilience.
    - If your mock always succeeds, you never test retry behavior.
    - Real upstream services do fail (503s, timeouts, rate limits).
    - So we simulate a 20% 503 failure rate to validate retry logic end-to-end.
  */
  if (Math.random() < 0.2) {
    return res.status(503).json({
      error: "Calendar service temporarily unavailable (simulated)",
    });
  }

  const meetingId = `mtg_${Math.random().toString(16).slice(2)}`;
  return res.json({ ok: true, meetingId });
});

// -------------------------
// /api/notify (mock)
// -------------------------
app.post("/api/notify", (req, res) => {
  const { recipient, message, channel } = req.body ?? {};

  if (!recipient || !message || !channel) {
    return res.status(400).json({
      error: "Missing required fields: { recipient, message, channel }",
    });
  }

  /*
    What would a real integration look like?
    ----------------------------------------
    - Send to Slack/Email/SMS providers with API keys/OAuth.
    - Handle rate limits (429) and provider outages (5xx).
    - Use a queue (BullMQ/Redis, SQS) so notifications retry in the background.
    - Persist delivery status for audit/debugging.
  */
  const notificationId = `ntf_${Math.random().toString(16).slice(2)}`;
  return res.json({ ok: true, notificationId });
});

// -------------------------
// /api/agent/run (SSE)
// -------------------------
app.post("/api/agent/run", async (req, res, next) => {
  try {
    const { task } = req.body ?? {};
    if (typeof task !== "string" || task.trim().length === 0) {
      return res.status(400).json({ error: "Task must be a non-empty string." });
    }

    /*
      SSE (Server-Sent Events) — what it is
      ------------------------------------
      - SSE is a standard way for a server to stream events to a browser over HTTP.
      - The server keeps the response open and writes multiple messages over time.

      Why SSE over WebSockets for this project?
      - Our updates are one-way (server → client).
      - SSE is simpler than WebSockets and easy to debug (it's just HTTP text).
      - Works nicely for "live logs" / progress updates.

      Why real-time feedback matters for agentic systems:
      - Trust: users see progress, not a frozen UI.
      - Debuggability: you can see which step failed and why.
      - Observability: the system is understandable while it runs.

      How this scales in production:
      - You wouldn't run long agent jobs inside a single API request forever.
      - Common approach:
        1) API enqueues work (Redis/BullMQ, SQS, Kafka)
        2) Worker executes the agent
        3) Worker publishes step events to Redis pub/sub / Kafka
        4) API streams those events to the correct client (SSE/WebSocket)
    */
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    // A quick handshake event so the client knows the stream is live.
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    const execution = await runAgent(task.trim(), (update) => {
      res.write(`event: step\ndata: ${JSON.stringify(update)}\n\n`);
    });

    // Final event signals completion and includes the full execution log.
    res.write(`event: done\ndata: ${JSON.stringify(execution)}\n\n`);
    return res.end();
  } catch (err) {
    return next(err);
  }
});

/*
  Browser compatibility note:
  - The browser EventSource API only supports GET requests (not POST).
  - So we also expose a GET version that accepts `?task=...` for the frontend component.
  - In production, you'd usually POST to create a runId, then GET /stream/:runId for events.
*/
app.get("/api/agent/run", async (req, res, next) => {
  try {
    const task = req.query?.task;
    const taskString = Array.isArray(task) ? task[0] : task;
    if (typeof taskString !== "string" || taskString.trim().length === 0) {
      return res.status(400).json({ error: "Query param 'task' must be a non-empty string." });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    const execution = await runAgent(taskString.trim(), (update) => {
      res.write(`event: step\ndata: ${JSON.stringify(update)}\n\n`);
    });

    res.write(`event: done\ndata: ${JSON.stringify(execution)}\n\n`);
    return res.end();
  } catch (err) {
    return next(err);
  }
});

/*
  Error handling middleware
  ------------------------
  This MUST be last so it can catch errors from any route above it.
  It provides a consistent JSON error response shape.
*/
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err, _req, res, _next) => {
  const message = err instanceof Error ? err.message : "Unknown server error";
  res.status(500).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`[agent-server] listening on http://localhost:${PORT}`);
});

