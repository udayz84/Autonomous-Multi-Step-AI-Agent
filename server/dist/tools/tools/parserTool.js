/*
ARCHITECTURE NOTE:
- Even "parsing" is modeled as a tool so you can later replace it with:
  - an LLM extraction call,
  - a proper NLP pipeline,
  - or a schema-driven parser.
- Keeping a stable tool interface is the key to evolvable agent architectures.
*/
export function createParserTool() {
    return {
        extract(task) {
            const withMatch = task.match(/with\s+([A-Za-z]+)\b/);
            const person = withMatch?.[1];
            // Share the same parsing logic as planner for consistency (duplication is ok for demo).
            const whenIso = parseRelativeTimeToIso(task);
            return { person, whenIso };
        },
    };
}
function parseRelativeTimeToIso(task) {
    const lowered = task.toLowerCase();
    const match = lowered.match(/\b(today|tomorrow)\b(?:\s+at)?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
    if (!match)
        return undefined;
    const [, dayWord, hhStr, mmStr, ampm] = match;
    let hh = Number(hhStr);
    const mm = mmStr ? Number(mmStr) : 0;
    if (Number.isNaN(hh) || Number.isNaN(mm))
        return undefined;
    if (ampm === "pm" && hh < 12)
        hh += 12;
    if (ampm === "am" && hh === 12)
        hh = 0;
    const now = new Date();
    const date = new Date(now);
    date.setSeconds(0, 0);
    date.setMinutes(mm);
    date.setHours(hh);
    if (dayWord === "tomorrow")
        date.setDate(now.getDate() + 1);
    return date.toISOString();
}
//# sourceMappingURL=parserTool.js.map