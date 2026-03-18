/*
ARCHITECTURE NOTE:
- The run store is an event bus keyed by runId.
- For a demo we use in-memory storage (simple + easy to explain).
- In a production system you'd replace this with Redis pub/sub or a DB-backed event log.
*/

export type Unsubscribe = () => void;
export type Subscriber<TEvent> = (event: TEvent) => void;

export type RunStore<TEvent> = {
  createRun(): string;
  publish(runId: string, event: TEvent): void;
  subscribe(runId: string, subscriber: Subscriber<TEvent>): Unsubscribe;
};

export function createInMemoryRunStore<TEvent>(): RunStore<TEvent> {
  const subscribersByRunId = new Map<string, Set<Subscriber<TEvent>>>();
  const historyByRunId = new Map<string, TEvent[]>();

  const MAX_HISTORY = 250;

  function createRunId() {
    // Short random ID is fine for demos; UUID is also fine but adds noise.
    return Math.random().toString(16).slice(2) + Date.now().toString(16);
  }

  return {
    createRun() {
      const runId = createRunId();
      subscribersByRunId.set(runId, new Set());
      historyByRunId.set(runId, []);
      return runId;
    },
    publish(runId, event) {
      const subs = subscribersByRunId.get(runId);
      const history = historyByRunId.get(runId);
      if (history) {
        history.push(event);
        if (history.length > MAX_HISTORY) history.splice(0, history.length - MAX_HISTORY);
      }
      if (!subs) return;
      for (const s of subs) s(event);
    },
    subscribe(runId, subscriber) {
      const subs = subscribersByRunId.get(runId);
      if (!subs) {
        // Create lazily so clients can connect before the run is created (optional behavior).
        subscribersByRunId.set(runId, new Set([subscriber]));
        historyByRunId.set(runId, []);
      } else {
        subs.add(subscriber);
      }

      // Replay history so late subscribers still see the trace.
      for (const ev of historyByRunId.get(runId) ?? []) subscriber(ev);

      return () => {
        subscribersByRunId.get(runId)?.delete(subscriber);
      };
    },
  };
}

