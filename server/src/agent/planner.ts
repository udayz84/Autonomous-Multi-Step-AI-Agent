/*
ARCHITECTURE NOTE:
- The planner converts a natural language task into an ordered list of steps.
- In a real "AI agent" you'd use an LLM here (and possibly tool selection + memory).
- For a placement project, a deterministic planner is excellent because:
  - you can demo reliably,
  - you can explain the architecture without depending on external APIs,
  - the LLM can be swapped in later with the same Step model.
*/

import type { AgentStep } from "@agent/shared";

export type AgentPlan = {
  steps: AgentStep[];
  extracted: {
    person?: string;
    whenIso?: string;
    notifyTeam?: boolean;
  };
};

export function createPlanner() {
  return {
    decompose(task: string): AgentPlan {
      // Extremely small "parser" to extract: person, time, notify-team intent.
      // This is intentionally simple but shows where NLP/LLM would plug in.
      const lowered = task.toLowerCase();
      const notifyTeam = lowered.includes("notify the team") || lowered.includes("notify team");

      // Person: naive extraction after "with ".
      const withMatch = task.match(/with\s+([A-Za-z]+)\b/);
      const person = withMatch?.[1];

      // Time: supports "tomorrow at 3pm" and "today at 10am" patterns.
      const whenIso = parseRelativeTimeToIso(task);

      const steps: AgentStep[] = [
        { id: "parse", title: "Parse task into structured intent", tool: "parser" },
        { id: "calendar.book", title: `Book meeting${person ? ` with ${person}` : ""}`, tool: "calendar" },
      ];

      if (notifyTeam) {
        steps.push({ id: "notify.team", title: "Notify the team about the meeting", tool: "notification" });
      }

      return { steps, extracted: { person, whenIso, notifyTeam } };
    },
  };
}

function parseRelativeTimeToIso(task: string): string | undefined {
  const lowered = task.toLowerCase();

  // Matches: "tomorrow at 3pm", "today at 10am", "tomorrow 3 pm" (loose).
  const match = lowered.match(/\b(today|tomorrow)\b(?:\s+at)?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (!match) return undefined;

  const [, dayWord, hhStr, mmStr, ampm] = match;
  let hh = Number(hhStr);
  const mm = mmStr ? Number(mmStr) : 0;
  if (Number.isNaN(hh) || Number.isNaN(mm)) return undefined;

  if (ampm === "pm" && hh < 12) hh += 12;
  if (ampm === "am" && hh === 12) hh = 0;

  const now = new Date();
  const date = new Date(now);
  date.setSeconds(0, 0);
  date.setMinutes(mm);
  date.setHours(hh);

  if (dayWord === "tomorrow") {
    date.setDate(now.getDate() + 1);
  }

  return date.toISOString();
}

