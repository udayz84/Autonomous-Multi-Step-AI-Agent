/*
  Backend: The Agent Brain
  =======================

  This file is intentionally plain JavaScript (not TypeScript) because:
  - it's easy to read in interviews,
  - it demonstrates the core agent ideas without tooling distractions,
  - you can later port it to TS once the concepts are clear.

  -------------------------------------------------------------------
  What is "task decomposition"?
  -------------------------------------------------------------------
  Task decomposition means:
  - taking a single high-level natural language instruction ("Book a meeting and notify the team")
  - turning it into smaller, ordered steps that a computer can execute (book meeting → send notification)

  Why it matters in AI agents:
  - agents need to transform "intent" into "actions"
  - smaller steps are easier to validate, retry, and observe
  - it enables tool-calling: each step maps to a tool/API
*/

/**
 * Runs the agent end-to-end.
 *
 * @param {string} rawTask - Natural language task from the user.
 * @param {(update: { step: number, status: "running"|"succeeded"|"failed", result?: any, error?: any, timestamp: string }) => void} [emitStatus]
 *   A callback that receives after-each-step status updates.
 *   In a real system, this would stream updates via SSE/WebSockets.
 *
 * @returns {Promise<{ task: string, steps: Array<any>, log: Array<any> }>}
 *   Full execution log is returned at the end for debugging/UI display.
 */
export async function runAgent(rawTask, emitStatus = () => {}) {
  const plan = decomposeTask(rawTask);
  const log = [];

  // Why sequential execution (not parallel)?
  // - Step 2 often depends on Step 1 (e.g., notify only after booking succeeds).
  // - Sequential execution is easier to reason about for a beginner project.
  // - Parallel execution is useful for independent steps but adds complexity (dependencies, race conditions).
  for (const item of plan) {
    const { step } = item;

    try {
      const result = await withRetries(
        () => executeStep(item),
        {
          // Retry up to 2 times means: total attempts = 1 (original) + 2 retries = 3 attempts
          maxRetries: MAX_RETRIES,
          delayMs: RETRY_DELAY_MS,
        },
        (attempt) => {
          // Emit "running" on every attempt (1st attempt + each retry).
          // This lets the UI compute retries accurately without guessing.
          const runningUpdate = {
            step,
            status: "running",
            result: {
              action: item.action,
              params: item.params,
              attempt,
              maxRetries: MAX_RETRIES,
            },
            timestamp: new Date().toISOString(),
          };
          emitStatus(runningUpdate);
          log.push(runningUpdate);
        },
      );

      const successUpdate = {
        step,
        status: "succeeded",
        result,
        timestamp: new Date().toISOString(),
      };
      emitStatus(successUpdate);
      log.push(successUpdate);
    } catch (error) {
      const failedUpdate = {
        step,
        status: "failed",
        error: normalizeError(error),
        timestamp: new Date().toISOString(),
      };
      emitStatus(failedUpdate);
      log.push(failedUpdate);

      // In most agent designs we stop if a critical step fails to avoid cascading failures.
      break;
    }
  }

  return { task: rawTask, steps: plan, log };
}

/**
 * Rule-based parser that converts a raw string into an ordered plan.
 *
 * Example input:
 *  "Book a meeting with John at 3pm and notify the team"
 *
 * Example output:
 *  [
 *    { step: 1, action: "book_meeting", params: { attendee: "John", time: "3pm" } },
 *    { step: 2, action: "send_notification", params: { recipient: "team", message: "Meeting booked" } }
 *  ]
 */
export function decomposeTask(rawTask) {
  const task = String(rawTask || "").trim();
  const lowered = task.toLowerCase();

  const hasMeeting = lowered.includes("book a meeting") || lowered.includes("schedule a meeting") || lowered.includes("meeting");
  const shouldNotify = lowered.includes("notify the team") || lowered.includes("notify team") || lowered.includes("notify");

  // Very simple extraction patterns for a placement demo.
  // (In production you'd use a robust parser or an LLM + schema validation.)
  const attendee = extractAfterKeyword(task, "with") || "John";
  const time = extractTime(task) || "3pm";

  const steps = [];
  let stepNo = 1;

  if (hasMeeting) {
    steps.push({
      step: stepNo++,
      action: "book_meeting",
      params: {
        title: "Placement Project Meeting",
        attendee,
        // Our mock API expects separate date + time (beginner-friendly).
        date: new Date().toISOString().slice(0, 10), // YYYY-MM-DD (today)
        time,
      },
    });
  }

  if (shouldNotify) {
    steps.push({
      step: stepNo++,
      action: "send_notification",
      params: {
        recipient: "team",
        channel: "team",
        message: "Meeting booked",
      },
    });
  }

  // If nothing matched, still return a single "unknown" step so callers can show a useful error.
  if (steps.length === 0) {
    steps.push({
      step: 1,
      action: "unknown",
      params: { rawTask: task },
    });
  }

  return steps;
}

/**
 * Executes one step by calling internal mock API routes.
 *
 * "Internally" here means:
 * - we call our own server endpoints over HTTP (same process / same machine).
 * - this mirrors a real integration boundary (HTTP) without needing external services.
 *
 * Real integrations (instead of mock routes) would:
 * - call Google Calendar / Microsoft Graph / Slack / Email providers,
 * - include authentication, access tokens, rate-limit handling,
 * - have richer error handling (timeouts, 429, 5xx) and observability.
 */
async function executeStep(stepItem) {
  const baseUrl = process.env.AGENT_INTERNAL_BASE_URL || "http://localhost:3001";

  if (stepItem.action === "book_meeting") {
    return postJson(`${baseUrl}/api/calendar`, stepItem.params);
  }

  if (stepItem.action === "send_notification") {
    return postJson(`${baseUrl}/api/notify`, stepItem.params);
  }

  throw new Error(`Unknown action '${stepItem.action}'. Cannot execute.`);
}

/*
  Retry pattern
  -------------
  We retry because failures are often transient:
  - network blips
  - temporary 503 service unavailable
  - rate limits

  In production, instead of fixed 1s delays, you typically use exponential backoff:
  - e.g., 250ms → 500ms → 1s → 2s (+ jitter)
  - This prevents "thundering herd" (many clients retrying at the same time)
  - It reduces load on a struggling upstream service

  For a beginner project, fixed delay is easier to understand and still proves retry logic works.
*/
async function withRetries(fn, { maxRetries, delayMs }, onAttempt) {
  let attempt = 0;
  while (true) {
    try {
      attempt++;
      if (typeof onAttempt === "function") onAttempt(attempt);
      return await fn();
    } catch (err) {
      if (attempt > 1 + maxRetries) throw err;
      await sleep(delayMs);
    }
  }
}

/*
  How this differs from a simple API call chain
  ---------------------------------------------
  A typical API chain is hard-coded:
    call A → call B → call C
  with little transparency or flexibility.

  An agent system is more like:
    intent → plan (steps) → tool execution → retries → status stream → final log

  The big difference is the extra "agent loop" pieces:
  - decomposition (planning),
  - execution orchestration,
  - resilience (retries),
  - observability (status updates + logs).
*/

/**
 * POST JSON with a timeout.
 *
 * @param {string} url - Endpoint URL.
 * @param {any} body - JSON-serializable payload.
 * @returns {Promise<any>} Parsed JSON response.
 */
async function postJson(url, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT);

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const msg = text || res.statusText || "Request failed";
    const err = new Error(`${res.status} ${msg}`);
    // Attach extra fields for debugging without changing the error message shape.
    err.status = res.status;
    throw err;
  }

  return res.json();
}

/**
 * Extracts a single word after a keyword (e.g. "with John" => "John").
 *
 * @param {string} text
 * @param {string} keyword
 * @returns {string|null}
 */
function extractAfterKeyword(text, keyword) {
  const re = new RegExp(`\\b${keyword}\\s+([A-Za-z]+)\\b`);
  const m = text.match(re);
  return m ? m[1] : null;
}

/**
 * Extracts a time like "3pm" or "10:30am" from text.
 *
 * @param {string} text
 * @returns {string|null}
 */
function extractTime(text) {
  // Accepts: "3pm", "3 pm", "10:30am", "10:30 am"
  const m = text.toLowerCase().match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (!m) return null;
  const hh = m[1];
  const mm = m[2] ? `:${m[2]}` : "";
  const ap = m[3];
  return `${hh}${mm}${ap}`;
}

/**
 * Sleeps for a fixed time.
 *
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Normalizes unknown thrown values into a consistent JSON-friendly shape.
 *
 * @param {unknown} e
 * @returns {{message: string, name?: string, status?: any}}
 */
function normalizeError(e) {
  if (e instanceof Error) return { message: e.message, name: e.name, status: e.status };
  return { message: String(e) };
}

/**
 * Central configuration imported from the server constants file.
 * (Keeping it at bottom avoids distracting from the agent flow above.)
 */
import { MAX_RETRIES, RETRY_DELAY_MS, API_TIMEOUT } from "../constants.js";

