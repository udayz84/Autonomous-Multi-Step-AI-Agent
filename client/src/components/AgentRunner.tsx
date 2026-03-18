/*
  AgentRunner.tsx
  ===============

  Same UI as `AgentRunner.jsx`, but in TSX so TypeScript can type-check it directly.

  Key interview talking points are kept as comments:
  - SSE (EventSource) in the browser
  - useState + appending step updates
  - Optimistic UI for responsiveness
*/

import { useMemo, useRef, useState } from "react";
import "./AgentRunner.css";

type StepUpdate = {
  step: number;
  status: "running" | "succeeded" | "failed";
  result?: any;
  error?: any;
  timestamp: string;
  uiStatus?: "pending" | "running" | "success" | "failed" | "retrying";
};

type Summary = {
  ok: boolean;
  payload: any;
};

export default function AgentRunner() {
  const [task, setTask] = useState("Book a meeting with John at 3pm and notify the team");

  /*
    Why useState for steps?
    ----------------------
    - Steps are UI state: they change over time as events stream in.
    - React re-renders when state changes, so the UI updates automatically.
    - We store steps as an array so we can append new step updates in order.
  */
  const [steps, setSteps] = useState<StepUpdate[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);
  const runStartedAtRef = useRef<number | null>(null);
  const [timeTakenMs, setTimeTakenMs] = useState<number | null>(null);

  const overallStatus = useMemo(() => {
    if (isRunning) return "running";
    if (!summary) return "idle";
    return summary.ok ? "success" : "failed";
  }, [isRunning, summary]);

  /**
   * Resets UI state for a fresh run.
   *
   * @returns {void}
   */
  function resetRunUi() {
    setSteps([]);
    setSummary(null);
    setErrorBanner(null);
  }

  /**
   * Closes the current SSE connection (if any).
   *
   * @returns {void}
   */
  function closeStream() {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }

  /**
   * Starts the SSE run and appends step updates as they arrive.
   *
   * @returns {Promise<void>}
   */
  async function onRunAgent() {
    resetRunUi();
    setIsRunning(true);
    closeStream();
    runStartedAtRef.current = performance.now();
    setTimeTakenMs(null);

    /*
      Optimistic UI (what it means here)
      ---------------------------------
      "Optimistic UI" means updating the interface *immediately* assuming success,
      instead of waiting for the server to finish.

      In our case:
      - As soon as the user clicks "Run Agent", we immediately show a running state.
      - Then we progressively fill in step cards as events arrive.
    */

    try {
      /*
        EventSource API (how SSE is received in the browser)
        ---------------------------------------------------
        - EventSource opens a long-lived HTTP connection to an SSE endpoint (GET).
        - The server sends text messages like:
            event: step
            data: {...json...}

        - In the browser, you listen with:
            es.addEventListener("step", handler)
            es.addEventListener("done", handler)

        Important limitation:
        - EventSource only supports GET, so we pass the task via query param `?task=...`.
      */
      const url = `/api/agent/run?task=${encodeURIComponent(task)}`;
      const es = new EventSource(url);
      eventSourceRef.current = es;

      es.addEventListener("step", (evt) => {
        const update = safeJsonParse((evt as MessageEvent).data) as StepUpdate | null;
        if (!update) return;

        // Append update into steps state.
        // We also derive a "retrying" badge if we see the same step run again.
        setSteps((prev) => {
          const next = [...prev];
          const lastForStep = findLast(next, (x) => x.step === update.step);
          const derivedStatus = deriveUiStatus(update, lastForStep);
          next.push({ ...update, uiStatus: derivedStatus });
          return next;
        });
      });

      es.addEventListener("done", (evt) => {
        const finalPayload = safeJsonParse((evt as MessageEvent).data);
        const started = runStartedAtRef.current;
        if (typeof started === "number") setTimeTakenMs(performance.now() - started);
        setSummary({
          ok: finalPayload?.log?.every?.((x: any) => x.status !== "failed") ?? false,
          payload: finalPayload,
        });
        setIsRunning(false);
        closeStream();
      });

      es.onerror = () => {
        setErrorBanner("Connection lost. Is the backend server running?");
        setIsRunning(false);
        closeStream();
      };
    } catch (e) {
      setErrorBanner(e instanceof Error ? e.message : "Unknown error");
      setIsRunning(false);
      closeStream();
    }
  }

  return (
    <div className="agentRunner">
      <header className="agentRunner__header">
        <div>
          <h1 className="agentRunner__title">Autonomous Agent Runner</h1>
          <p className="agentRunner__subtitle">Live “reasoning chain” via Server‑Sent Events (SSE)</p>
        </div>
        <StatusPill status={overallStatus as any} />
      </header>

      {errorBanner ? <div className="agentRunner__error">{errorBanner}</div> : null}

      <section className="agentRunner__controls">
        <label className="agentRunner__label">
          <span className="agentRunner__labelText">Task</span>
          <input
            className="agentRunner__input"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder='e.g. "Book a meeting with John at 3pm and notify the team"'
          />
        </label>

        <button className="agentRunner__button" onClick={() => void onRunAgent()} disabled={isRunning || !task.trim()}>
          {isRunning ? "Running…" : "Run Agent"}
        </button>
      </section>

      <section className="agentRunner__panel">
        <h2 className="agentRunner__panelTitle">Reasoning chain (step-by-step)</h2>

        {steps.length === 0 ? (
          <div className="agentRunner__empty">
            <p>Run the agent to see steps appear here in real time.</p>
          </div>
        ) : (
          <div className="agentRunner__steps">
            {steps.map((s, idx) => (
              <StepCard key={`${s.step}-${idx}`} stepUpdate={s} />
            ))}
          </div>
        )}

        {summary ? (
          <>
            <ExecutionSummaryCard summary={summary} timeTakenMs={timeTakenMs} />

            <div className={`agentRunner__summary ${summary.ok ? "isSuccess" : "isFailed"}`}>
              <div className="agentRunner__summaryHeader">
                <strong>Final summary</strong>
                <span className="agentRunner__summaryBadge">{summary.ok ? "SUCCESS" : "FAILED"}</span>
              </div>
              <div className="agentRunner__summaryBody">
                <div>
                  <div className="agentRunner__summaryLabel">Task</div>
                  <div className="agentRunner__summaryValue">{summary.payload?.task ?? "(unknown)"}</div>
                </div>
                <div>
                  <div className="agentRunner__summaryLabel">Log entries</div>
                  <div className="agentRunner__summaryValue">{summary.payload?.log?.length ?? 0}</div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}

function ExecutionSummaryCard({ summary, timeTakenMs }: { summary: Summary; timeTakenMs: number | null }) {
  const stepsPlanned = Array.isArray(summary.payload?.steps) ? summary.payload.steps.length : null;
  const log = Array.isArray(summary.payload?.log) ? summary.payload.log : [];
  const runningCount = log.filter((x: any) => x?.status === "running").length;
  const retries = stepsPlanned == null ? null : Math.max(0, runningCount - stepsPlanned);

  const statusLabel = summary.ok ? "✔ Task Completed" : "✖ Task Failed";

  return (
    <div className={`execSummary ${summary.ok ? "isSuccess" : "isFailed"}`}>
      <div className="execSummary__top">
        <div className="execSummary__title">Execution Summary</div>
        <div className="execSummary__status">{statusLabel}</div>
      </div>

      <div className="execSummary__grid">
        <div className="execSummary__item">
          <div className="execSummary__k">Steps</div>
          <div className="execSummary__v">{stepsPlanned ?? "—"}</div>
        </div>
        <div className="execSummary__item">
          <div className="execSummary__k">Retries</div>
          <div className="execSummary__v">{retries ?? "—"}</div>
        </div>
        <div className="execSummary__item">
          <div className="execSummary__k">Time Taken</div>
          <div className="execSummary__v">{timeTakenMs == null ? "—" : formatDuration(timeTakenMs)}</div>
        </div>
      </div>
    </div>
  );
}

function formatDuration(ms: number) {
  // Avoid showing unrealistic `0.0s` for very fast runs.
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  const s = ms / 1000;
  if (s < 10) return `${s.toFixed(1)}s`;
  return `${s.toFixed(0)}s`;
}

function StepCard({ stepUpdate }: { stepUpdate: StepUpdate }) {
  const { step, status, uiStatus, result, error, timestamp } = stepUpdate;
  const action = (result as any)?.action;

  return (
    <div className="stepCard">
      <div className="stepCard__top">
        <div className="stepCard__title">
          <span className="stepCard__step">Step {step}</span>
          <span className="stepCard__action">{action ? action : "action"}</span>
        </div>
        <Badge status={uiStatus || mapStatus(status)} />
      </div>

      <div className="stepCard__meta">
        <span className="stepCard__time">{timestamp}</span>
      </div>

      <div className="stepCard__body">
        {error ? (
          <pre className="stepCard__error">{stringifyMaybe(error)}</pre>
        ) : (
          <pre className="stepCard__result">{stringifyMaybe(result)}</pre>
        )}
      </div>
    </div>
  );
}

/**
 * Small status badge used inside each step card.
 *
 * @param {{status: "pending"|"running"|"success"|"failed"|"retrying"}} props
 * @returns {JSX.Element}
 */
function Badge({ status }: { status: "pending" | "running" | "success" | "failed" | "retrying" }) {
  const cls =
    status === "success"
      ? "badge badge--success"
      : status === "failed"
        ? "badge badge--failed"
        : status === "retrying"
          ? "badge badge--retrying"
          : status === "running"
            ? "badge badge--running"
            : "badge";

  return <span className={cls}>{status}</span>;
}

/**
 * Overall run status indicator.
 *
 * @param {{status: "idle"|"running"|"success"|"failed"}} props
 * @returns {JSX.Element}
 */
function StatusPill({ status }: { status: "idle" | "running" | "success" | "failed" }) {
  const cls =
    status === "success"
      ? "statusPill statusPill--success"
      : status === "failed"
        ? "statusPill statusPill--failed"
        : status === "running"
          ? "statusPill statusPill--running"
          : "statusPill";

  return <span className={cls}>{status}</span>;
}

/**
 * Safe JSON.parse wrapper (returns null on malformed JSON).
 *
 * @param {string} s
 * @returns {any|null}
 */
function safeJsonParse(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/**
 * Pretty prints objects for UI display.
 *
 * @param {any} x
 * @returns {string}
 */
function stringifyMaybe(x: any) {
  if (x == null) return "";
  if (typeof x === "string") return x;
  return JSON.stringify(x, null, 2);
}

/**
 * Maps backend step status to UI status labels.
 *
 * @param {StepUpdate["status"]} status
 * @returns {"pending"|"running"|"success"|"failed"}
 */
function mapStatus(status: StepUpdate["status"]): "pending" | "running" | "success" | "failed" {
  if (status === "succeeded") return "success";
  if (status === "failed") return "failed";
  if (status === "running") return "running";
  return "pending";
}

/**
 * Derives "retrying" if a step starts running again.
 *
 * @param {StepUpdate} update
 * @param {StepUpdate|null} lastForSameStep
 * @returns {StepUpdate["uiStatus"]}
 */
function deriveUiStatus(update: StepUpdate, lastForSameStep: StepUpdate | null): StepUpdate["uiStatus"] {
  if (update.status === "running" && lastForSameStep) return "retrying";
  return mapStatus(update.status as any) as any;
}

/**
 * Finds the last item in an array that matches a predicate.
 *
 * @template T
 * @param {T[]} arr
 * @param {(x: T) => boolean} predicate
 * @returns {T|null}
 */
function findLast<T>(arr: T[], predicate: (x: T) => boolean): T | null {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (predicate(arr[i])) return arr[i];
  }
  return null;
}

