/*
ARCHITECTURE NOTE:
- This route layer is an "adapter": HTTP/SSE in, agent-core out.
- The agent itself lives in `src/agent/*` and knows nothing about Express.
- That separation is important because it keeps your business logic portable.
*/

import express from "express";
import { z } from "zod";
import type { AgentRunRequest, AgentStreamEvent } from "@agent/shared";
import { createInMemoryRunStore } from "../runtime/runStore";
import { runTaskInBackground } from "../runtime/runTaskInBackground";
import { runAgent } from "../../agent/agent.js";

export const agentRouter = express.Router();

// In-memory store is enough for a college demo; in production you'd use Redis/DB.
const runStore = createInMemoryRunStore<AgentStreamEvent>();

const RunRequestSchema = z.object({
  task: z.string().min(1),
}) satisfies z.ZodType<AgentRunRequest>;

agentRouter.post("/run", async (req: express.Request, res: express.Response) => {
  const parsed = RunRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.message });
  }

  /*
  SSE (Server-Sent Events) — what it is:
  - SSE is a standard HTTP feature where the server keeps the response open and continuously
    "pushes" messages to the client over a single long-lived connection.
  - The browser can receive these messages in real-time and update the UI as the agent runs.

  Why SSE over WebSockets here:
  - Our use case is one-way streaming (server → client): step updates + completion event.
  - SSE is simpler than WebSockets (no custom protocol, easier proxies, easy to debug).
  - WebSockets are great when you need frequent two-way messages, but they add more moving parts.

  Why real-time feedback matters for agentic systems:
  - User trust: users can see progress instead of "loading..." for 10 seconds.
  - Debuggability: you can see exactly which step failed and why.
  - It feels like the system is "thinking" because you can observe the execution trace.

  Production scaling note:
  - This demo runs everything in one Node process and streams from memory.
  - At scale, you'd likely:
    - enqueue work (Redis/BullMQ, SQS, Kafka),
    - run agents in worker processes,
    - publish step events to a message bus (Redis pub/sub, Kafka),
    - stream to clients from an API gateway that subscribes to those events.
  */

  // Set up SSE headers.
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  // Optional: send a quick "connected" event so the UI can confirm the stream is live.
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const task = parsed.data.task;

  // Stream each status update as it happens.
  const execution = await runAgent(task, (update: unknown) => {
    res.write(`event: step\ndata: ${JSON.stringify(update)}\n\n`);
  });

  // Final "done" event contains the full execution log (useful for debugging / final UI state).
  res.write(`event: done\ndata: ${JSON.stringify(execution)}\n\n`);

  // Close the SSE response.
  return res.end();
});

agentRouter.get("/stream/:runId", (req: express.Request, res: express.Response) => {
  const runIdParam = req.params.runId;
  const runId = Array.isArray(runIdParam) ? runIdParam[0] : runIdParam;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  // Send a newline to establish the stream quickly in some proxies.
  res.write("\n");

  const unsubscribe = runStore.subscribe(runId, (event: AgentStreamEvent) => {
    // SSE format: `data: <json>\n\n`
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  });

  req.on("close", () => {
    unsubscribe();
  });
});

