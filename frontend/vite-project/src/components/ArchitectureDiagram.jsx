/*
  ArchitectureDiagram.jsx
  =======================

  Why visualizing architecture matters (especially in system design interviews):
  - It forces clarity: boxes + arrows make hidden assumptions visible (data flow, responsibilities).
  - It improves communication: interviewers evaluate how well you can explain trade-offs and boundaries.
  - It helps debugging: when something fails, you can point to which box/edge is involved.

  This component uses ONLY inline SVG (no libraries) so:
  - it's portable (no deps),
  - you can easily tweak it during a demo/interview.
*/

export default function ArchitectureDiagram() {
  return (
    <section
      style={{
        maxWidth: 980,
        margin: "0 auto",
        padding: 24,
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
        color: "#101828",
      }}
    >
      <h2 style={{ margin: 0, fontSize: 16, color: "#344054" }}>Architecture flow</h2>
      <p style={{ marginTop: 6, marginBottom: 12, color: "#667085", fontSize: 13 }}>
        High-level data flow for the autonomous multi-step agent.
      </p>

      <div
        style={{
          border: "1px solid #eaecf0",
          borderRadius: 14,
          background: "#fff",
          padding: 12,
          overflowX: "auto",
        }}
      >
        <svg
          width="940"
          height="260"
          viewBox="0 0 940 260"
          role="img"
          aria-label="Agent architecture diagram: User input to parser to orchestrator to calendar/notification APIs with retry loop."
        >
          <defs>
            <marker
              id="arrow"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L10,3 L0,6 Z" fill="#344054" />
            </marker>
            <marker
              id="arrowRetry"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L10,3 L0,6 Z" fill="#b54708" />
            </marker>
          </defs>

          {/* Boxes */}
          <Box x={20} y={92} w={170} h={66} title="User Input" subtitle="Task text (NL)" tone="primary" />
          <Box x={230} y={92} w={170} h={66} title="Task Parser" subtitle="Decompose → steps" tone="neutral" />
          <Box x={440} y={74} w={210} h={102} title="Agent Orchestrator" subtitle="Sequential exec + retries" tone="primary" />
          <Box x={700} y={40} w={200} h={70} title="Calendar API" subtitle="Book meeting" tone="api" />
          <Box x={700} y={150} w={200} h={70} title="Notification API" subtitle="Send message" tone="api" />

          {/* Arrows: left-to-right flow */}
          <Arrow x1={190} y1={125} x2={230} y2={125} label="task" />
          <Arrow x1={400} y1={125} x2={440} y2={125} label="steps" />
          <Arrow x1={650} y1={105} x2={700} y2={75} label="tool call" />
          <Arrow x1={650} y1={145} x2={700} y2={185} label="tool call" />

          {/* Retry loop arrows: API back to orchestrator */}
          <RetryArrow x1={780} y1={40} x2={780} y2={16} xMid={540} yMid={16} label="Retry loop (max 2)" />
          <RetryArrow x1={780} y1={220} x2={780} y2={244} xMid={540} yMid={244} label="Retry loop (max 2)" flipLabel />

          {/* Legend header */}
          <text x="20" y="22" fontSize="12" fill="#667085" fontWeight="700">
            Legend
          </text>
          <text x="20" y="42" fontSize="12" fill="#667085">
            User Input: where the user types the natural-language task.
          </text>
          <text x="20" y="58" fontSize="12" fill="#667085">
            Task Parser: turns the raw task into structured steps + parameters.
          </text>
          <text x="20" y="74" fontSize="12" fill="#667085">
            Agent Orchestrator: runs steps in order, emits updates, retries failures.
          </text>
          <text x="20" y="90" fontSize="12" fill="#667085">
            Calendar/Notification APIs: external “tools” the agent calls to do real work.
          </text>
          <text x="20" y="106" fontSize="12" fill="#667085">
            Retry Loop: if an API call fails, orchestrator retries (in production: exponential backoff + jitter).
          </text>
        </svg>
      </div>
    </section>
  );
}

function Box({ x, y, w, h, title, subtitle, tone }) {
  const styles =
    tone === "api"
      ? { fill: "#f9fafb", stroke: "#d0d5dd", title: "#101828", sub: "#667085" }
      : tone === "primary"
        ? { fill: "#eef4ff", stroke: "#c7d7fe", title: "#101828", sub: "#344054" }
        : { fill: "#ffffff", stroke: "#eaecf0", title: "#101828", sub: "#667085" };

  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="14" fill={styles.fill} stroke={styles.stroke} />
      <text x={x + 14} y={y + 26} fontSize="13" fontWeight="800" fill={styles.title}>
        {title}
      </text>
      <text x={x + 14} y={y + 46} fontSize="12" fill={styles.sub}>
        {subtitle}
      </text>
    </g>
  );
}

function Arrow({ x1, y1, x2, y2, label }) {
  const lx = (x1 + x2) / 2;
  const ly = (y1 + y2) / 2 - 8;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#344054" strokeWidth="2" markerEnd="url(#arrow)" />
      {label ? (
        <text x={lx} y={ly} fontSize="11" fill="#667085" textAnchor="middle">
          {label}
        </text>
      ) : null}
    </g>
  );
}

function RetryArrow({ x1, y1, x2, y2, xMid, yMid, label, flipLabel }) {
  // A simple polyline: start → up/down → left → back to orchestrator.
  const points = `${x1},${y1} ${x1},${yMid} ${xMid},${yMid} ${xMid},${125}`;
  return (
    <g>
      <polyline
        points={points}
        fill="none"
        stroke="#b54708"
        strokeWidth="2"
        strokeDasharray="6 4"
        markerEnd="url(#arrowRetry)"
      />
      <text
        x={xMid + 95}
        y={yMid - (flipLabel ? -14 : 10)}
        fontSize="11"
        fill="#b54708"
        textAnchor="middle"
      >
        {label}
      </text>
    </g>
  );
}

