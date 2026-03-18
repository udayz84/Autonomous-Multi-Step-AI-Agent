/*
ARCHITECTURE NOTE:
- server.ts is the process entrypoint (bootstraps HTTP and starts listening).
- Keeping this file tiny makes it easy to:
  - swap Express for another adapter later (Fastify, serverless, etc.)
  - test the app without opening a port (by importing `createApp`).
*/
import { createApp } from "./app";
const PORT = Number(process.env.PORT ?? 3001);
const app = createApp();
app.listen(PORT, () => {
    // Intentionally a single clear log line for demos.
    console.log(`[backend] listening on http://localhost:${PORT}`);
});
//# sourceMappingURL=server.js.map