/*
ARCHITECTURE NOTE:
- app.ts composes the Express application:
  middleware (cors, json), then routes.
- This separation is industry standard because it makes:
  - integration testing easier (you can import the app without listening),
  - routing modular (feature routes can live in `routes/`),
  - concerns clearer for reviewers.
*/

import cors from "cors";
import express from "express";
import { agentRouter } from "./routes/agentRoutes";
import { mockApiRouter } from "./routes/mockApiRoutes";
import { calendarRouter } from "./routes/calendarRoutes";
import { notifyRouter } from "./routes/notifyRoutes";

export function createApp() {
  const app = express();

  app.use(
    cors({
      // In production you'd lock this down; for a college demo we keep it simple.
      origin: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req: express.Request, res: express.Response) => {
    res.json({ ok: true });
  });

  // Feature routes:
  app.use("/api/agent", agentRouter);
  app.use("/api/mock", mockApiRouter);
  /*
  ARCHITECTURE NOTE:
  - These two routes are "mock integrations" that the agent can call.
  - Keeping them as first-class endpoints (`/api/calendar`, `/api/notify`) mirrors how real
    microservices or external providers would be called.
  */
  app.use("/api/calendar", calendarRouter);
  app.use("/api/notify", notifyRouter);

  // Central error fallback:
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: message });
  });

  return app;
}

