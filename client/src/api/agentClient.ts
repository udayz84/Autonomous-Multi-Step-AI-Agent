/*
ARCHITECTURE NOTE:
- This file isolates network concerns (HTTP + SSE) from React components.
- That separation keeps UI code focused on rendering and state, not transport details.
*/

import type { AgentRunRequest, AgentRunResponse, AgentStreamEvent } from "@agent/shared";

export async function startAgentRun(task: string): Promise<AgentRunResponse> {
  const body: AgentRunRequest = { task };

  const res = await fetch("/api/agent/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed (${res.status})`);
  }

  return (await res.json()) as AgentRunResponse;
}

export function streamAgentRun(runId: string, onEvent: (event: AgentStreamEvent) => void) {
  const es = new EventSource(`/api/agent/stream/${encodeURIComponent(runId)}`);

  es.onmessage = (msg) => {
    try {
      const parsed = JSON.parse(msg.data) as AgentStreamEvent;
      onEvent(parsed);
    } catch {
      // Ignore malformed events in a demo setting.
    }
  };

  es.onerror = () => {
    // Let the UI decide how to surface this.
  };

  return () => es.close();
}

