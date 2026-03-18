# AI Agent Demo

Autonomous multi-step agent demo that **decomposes a natural-language task into steps**, executes them via **mock Calendar + Notification APIs**, and streams live progress to the UI using **Server‑Sent Events (SSE)**.  
Built to be **interview-explainable**: clear separation of concerns + lots of architectural comments.  
Focus: planning → orchestration → retries → real-time visibility.

## Architecture (what each part does)

- **`server/agent/agent.js` (Agent Brain)**: rule-based *task decomposition* + sequential execution + retry logic + status emitter + final execution log.
- **`server/index.js` (API server)**: Express entry point with CORS + JSON parsing + mock APIs + SSE endpoint to stream agent updates.
- **`frontend/vite-project/src/components/AgentRunner.jsx` (UI)**: task input + “reasoning chain” panel that appends step cards as SSE events arrive + summary card.
- **`frontend/vite-project/src/components/ArchitectureDiagram.jsx` (UI)**: inline SVG diagram that explains the system flow (useful in interviews).

## How to run locally (exact commands)

From the repo root (`Documents/assignment/`):

### 1) Install frontend dependencies

```bash
cd frontend/vite-project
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
cd frontend/vite-project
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
