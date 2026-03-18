/*
ARCHITECTURE NOTE:
- A "page" is a top-level feature boundary.
- This page owns state orchestration for the agent run, while child components render UI.
*/

import { useMemo, useRef, useState } from "react";
import type { AgentStep, AgentStreamEvent, AgentStepUpdate, StepStatus } from "@agent/shared";
import { startAgentRun, streamAgentRun } from "../api/agentClient";

type StepViewModel = {
  step: AgentStep;
  status: StepStatus;
  attempt: number;
  message?: string;
  error?: string;
};

export function AgentDemoPage() {
  const [task, setTask] = useState("Book a meeting with John tomorrow at 3pm and notify the team");
  const [runId, setRunId] = useState<string | null>(null);
  const [runStatus, setRunStatus] = useState<"idle" | "running" | "succeeded" | "failed">("idle");
  const [steps, setSteps] = useState<Record<string, StepViewModel>>({});
  const [orderedStepIds, setOrderedStepIds] = useState<string[]>([]);
  const [events, setEvents] = useState<AgentStreamEvent[]>([]);
  const unsubscribeRef = useRef<null | (() => void)>(null);

  const orderedSteps = useMemo(() => orderedStepIds.map((id) => steps[id]).filter(Boolean), [orderedStepIds, steps]);

  async function onRun() {
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;

    setRunStatus("running");
    setEvents([]);
    setSteps({});
    setOrderedStepIds([]);

    const { runId: newRunId } = await startAgentRun(task);
    setRunId(newRunId);

    unsubscribeRef.current = streamAgentRun(newRunId, (ev) => {
      setEvents((prev) => [...prev, ev]);

      if (ev.type === "run.started") {
        setOrderedStepIds(ev.steps.map((s) => s.id));
        setSteps(
          Object.fromEntries(
            ev.steps.map((s) => [
              s.id,
              { step: s, status: "pending", attempt: 0 } satisfies StepViewModel,
            ]),
          ),
        );
      }

      if (ev.type === "step.updated") {
        applyStepUpdate(ev.update);
      }

      if (ev.type === "run.completed") {
        setRunStatus(ev.summary.status === "succeeded" ? "succeeded" : "failed");
        unsubscribeRef.current?.();
        unsubscribeRef.current = null;
      }

      if (ev.type === "run.error") {
        setRunStatus("failed");
        unsubscribeRef.current?.();
        unsubscribeRef.current = null;
      }
    });
  }

  function applyStepUpdate(update: AgentStepUpdate) {
    setSteps((prev) => {
      const current = prev[update.stepId];
      if (!current) return prev;
      return {
        ...prev,
        [update.stepId]: {
          ...current,
          status: update.status,
          attempt: update.attempt,
          message: update.message,
          error: update.error,
        },
      };
    });
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto" }}>
      <h1 style={{ marginBottom: 8 }}>Autonomous Multi‑Step Agent</h1>
      <p style={{ marginTop: 0, color: "#555" }}>
        Live execution trace (steps, status, retries) streamed from the backend.
      </p>

      <div style={{ display: "grid", gap: 10 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 600 }}>Task</span>
          <textarea
            value={task}
            onChange={(e) => setTask(e.target.value)}
            rows={3}
            style={{ padding: 12, borderRadius: 10, border: "1px solid #ddd" }}
          />
        </label>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={() => void onRun()}
            disabled={runStatus === "running"}
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: "1px solid #111",
              background: runStatus === "running" ? "#ddd" : "#111",
              color: runStatus === "running" ? "#333" : "#fff",
              cursor: runStatus === "running" ? "not-allowed" : "pointer",
            }}
          >
            {runStatus === "running" ? "Running…" : "Run agent"}
          </button>
          <span style={{ color: "#666" }}>
            {runId ? (
              <>
                <strong>runId</strong>: <code>{runId}</code>
              </>
            ) : (
              "No run started yet"
            )}
          </span>
          <span style={{ marginLeft: "auto" }}>
            <StatusPill status={runStatus} />
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 20 }}>
        <section style={{ border: "1px solid #eee", borderRadius: 12, padding: 14 }}>
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Execution trace</h2>
          {orderedSteps.length === 0 ? (
            <p style={{ color: "#666" }}>Start a run to see steps.</p>
          ) : (
            <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 10 }}>
              {orderedSteps.map((s) => (
                <li key={s.step.id} style={{ lineHeight: 1.4 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <strong>{s.step.title}</strong>
                    <SmallPill label={s.step.tool ?? "other"} />
                    <SmallPill label={s.status} tone={toneForStatus(s.status)} />
                    {s.attempt > 0 && <SmallPill label={`attempt ${s.attempt}`} />}
                  </div>
                  {(s.message || s.error) && (
                    <div style={{ marginTop: 4, color: s.error ? "#b42318" : "#555" }}>
                      {s.message}
                      {s.error ? ` — ${s.error}` : ""}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        <section style={{ border: "1px solid #eee", borderRadius: 12, padding: 14 }}>
          <h2 style={{ marginTop: 0, fontSize: 16 }}>Raw stream events</h2>
          <pre
            style={{
              margin: 0,
              maxHeight: 360,
              overflow: "auto",
              background: "#0b1020",
              color: "#e7e9ee",
              padding: 12,
              borderRadius: 10,
              fontSize: 12,
            }}
          >
            {events.length ? JSON.stringify(events, null, 2) : "No events yet."}
          </pre>
        </section>
      </div>
    </div>
  );
}

function StatusPill(props: { status: "idle" | "running" | "succeeded" | "failed" }) {
  const tone =
    props.status === "succeeded"
      ? "green"
      : props.status === "failed"
        ? "red"
        : props.status === "running"
          ? "blue"
          : "gray";

  return <SmallPill label={props.status} tone={tone} />;
}

function toneForStatus(status: StepStatus): "gray" | "blue" | "green" | "red" {
  if (status === "succeeded") return "green";
  if (status === "failed") return "red";
  if (status === "running") return "blue";
  return "gray";
}

function SmallPill(props: { label: string; tone?: "gray" | "blue" | "green" | "red" }) {
  const tone = props.tone ?? "gray";
  const bg =
    tone === "green"
      ? "#eaf7ee"
      : tone === "red"
        ? "#fdecec"
        : tone === "blue"
          ? "#eaf2ff"
          : "#f2f2f2";
  const fg =
    tone === "green"
      ? "#067647"
      : tone === "red"
        ? "#b42318"
        : tone === "blue"
          ? "#175cd3"
          : "#444";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "2px 8px",
        borderRadius: 999,
        background: bg,
        color: fg,
        fontSize: 12,
        border: "1px solid rgba(0,0,0,0.06)",
      }}
    >
      {props.label}
    </span>
  );
}

