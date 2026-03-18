# AI Agent Demo

Autonomous multi-step agent demo that **decomposes a natural-language task into steps**, executes them via **mock Calendar + Notification APIs**, and streams live progress to the UI using **Server‑Sent Events (SSE)**.  
Built to be **interview-explainable**: clear separation of concerns + lots of architectural comments.  
Focus: planning → orchestration → retries → real-time visibility.

## Recruiter quick demo (60 seconds)

- **Start backend (SSE + mock tools)**:

```bash
cd server
npm install
node index.js
```

- **Start frontend**:

```bash
cd client
npm install
npm run dev
```

- **Try this input**: `Book a meeting with John at 3pm and notify the team`
  - You should see **step-by-step events** stream in real-time.
  - The Calendar tool has a **simulated 20% failure rate** to demonstrate **retry behavior**.

## Architecture (what each part does)

- **`server/agent/agent.js` (Agent Brain)**: rule-based *task decomposition* + sequential execution + retry logic + status emitter + final execution log.
- **`server/index.js` (Demo API server)**: Express entry point with mock Calendar/Notification APIs + SSE endpoint that streams step updates.
- **`client/src/components/AgentRunner.jsx` (UI)**: task input + “reasoning chain” panel that appends step cards as SSE events arrive + summary card.
- **`client/src/components/ArchitectureDiagram.jsx` (UI)**: inline SVG diagram that explains the system flow (useful in interviews).

### Execution workflow (high level)

1. **User enters task** in the UI.
2. UI opens an **SSE stream** to the backend (`EventSource`).
3. Backend **decomposes** task into ordered steps (plan).
4. Backend executes each step by calling tools (mock APIs):
   - Calendar: create meeting
   - Notification: notify team
5. Backend **streams step updates** as they happen (running / succeeded / failed).
6. On transient failures, backend **retries** up to `MAX_RETRIES`.
7. Backend emits a final **done** event with the full execution log for the UI summary.

### Logical steps / pseudo-code

```text
function runAgent(task, emit):
  steps = decomposeTask(task)
  log = []

  for step in steps:
    for attempt in 1..(1 + MAX_RETRIES):
      emit(step, "running", attempt)
      try:
        result = callTool(step.action, step.params)
        emit(step, "succeeded", result)
        break
      catch err:
        if attempt is last:
          emit(step, "failed", err)
          return { task, steps, log }
        wait(RETRY_DELAY_MS)

  emit("done", { task, steps, log })
  return { task, steps, log }
```

## Notes (to avoid confusion)

- **The runnable demo backend is `server/index.js`** (plain Node/Express + SSE).
- The `server/src/*` + `server/dist/*` TypeScript code is an **optional/refactor path** showing a more “production-shaped” structure (routes/planner/executor/tools). The demo UI is built against the `server/index.js` SSE endpoint.

## How to run locally (exact commands)

From the repo root (`Documents/assignment/`):

### 1) Install frontend dependencies

```bash
cd client
npm install
```

### 2) Start the backend API (port 3001)

Open a new terminal:

```bash
cd server
npm install
node index.js
```

### 3) Start the React dev server (port 5173)

Open another terminal:

```bash
cd client
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173/`).

## Sample tasks to test

- `Book a meeting with John at 3pm and notify the team`
- `Schedule a meeting with Alice at 10am and notify team`
- `Book a meeting with John at 3pm` (no notify step)
- `Notify the team that the meeting is booked` (notify only)

## Tech stack

| Layer | Tech | Why |
|---|---|---|
| Frontend | React + Vite | Fast dev loop, simple UI composition |
| Real-time updates | SSE (EventSource) | One-way server → browser streaming, simple + debuggable |
| Backend | Node.js + Express | Standard college-friendly API stack |
| Mock integrations | `/api/calendar`, `/api/notify` | Simulates tool calls + failures to test retries |
| Styling | Plain CSS | No UI libraries; easy to explain |

## What I would add for production

- **Auth + access control** (JWT/session, role-based permissions)
- **Real integrations** (Google Calendar / Microsoft Graph; Slack/Email providers; secrets management)
- **Durable job queue** (Redis + BullMQ) so agent runs survive restarts and scale horizontally
- **Event streaming backbone** (Redis pub/sub, Kafka) to fan-out step events to many clients
- **Observability** (structured logs, tracing, metrics, dashboards)
- **Vector memory** (store facts and past runs in a vector DB for retrieval)
- **LLM integration** (LLM planner + tool selection + schema validation + guardrails)
- **Exponential backoff + jitter** (instead of fixed delay) to reduce load during outages
