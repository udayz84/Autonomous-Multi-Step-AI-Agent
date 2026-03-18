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

import "./ArchitectureDiagram.css";

export default function ArchitectureDiagram() {
  return (
    <section className="arch">
      <header className="arch__header">
        <div>
          <h2 className="arch__title">Architecture flow</h2>
          <p className="arch__subtitle">High-level data flow for the autonomous multi-step agent.</p>
        </div>
        <div className="arch__pills" aria-label="Diagram legend quick keys">
          <span className="archPill archPill--primary">Core</span>
          <span className="archPill archPill--api">External API</span>
          <span className="archPill archPill--retry">Retry path</span>
        </div>
      </header>

      <div className="arch__layout">
        <div className="arch__frame">
          <svg
            className="arch__svg"
            viewBox="0 0 520 720"
            role="img"
            aria-label="Agent architecture diagram: vertical flow from user input to parser to orchestrator to calendar/notification APIs with retry loop."
            preserveAspectRatio="xMidYMid meet"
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

            {/* Clean vertical flow with a clear split */}
            <Box x={80} y={44} w={360} h={78} title="User Input" subtitle="Natural-language task" tone="primary" />
            <Box x={80} y={162} w={360} h={78} title="Task Parser" subtitle="Extract intent → structured steps" tone="neutral" />
            <Box x={80} y={280} w={360} h={104} title="Agent Orchestrator" subtitle="Execute steps • stream SSE • retry failures" tone="primary" />

            <SplitNode cx={260} cy={428} />

            <Box x={70} y={486} w={180} h={88} title="Calendar API" subtitle="Create meeting" tone="api" />
            <Box x={270} y={486} w={180} h={88} title="Notification API" subtitle="Send update" tone="api" />

            {/* Primary arrows */}
            <VArrow x={260} y1={122} y2={162} label="task" />
            <VArrow x={260} y1={240} y2={280} label="steps" />
            <VArrow x={260} y1={384} y2={420} label="tool plan" />

            {/* Split arrows to tools */}
            <DownArrowToBox x1={260} y1={436} x2={160} y2={486} label="tool call" />
            <DownArrowToBox x1={260} y1={436} x2={360} y2={486} label="tool call" />

            {/* Single clean retry loop back to orchestrator */}
            <RetryLoopL x={52} yFrom={530} yTo={328} label="Retry (max 2)" />
        </svg>
        </div>

        <aside className="arch__side">
          <div className="archPanel">
            <div className="archPanel__title">What happens</div>
            <ol className="archList">
              <li>
                <span className="archList__k">User Input</span>
                <span className="archList__v">Natural-language task</span>
              </li>
              <li>
                <span className="archList__k">Task Parser</span>
                <span className="archList__v">Decomposes into structured steps</span>
              </li>
              <li>
                <span className="archList__k">Orchestrator</span>
                <span className="archList__v">Runs steps sequentially + streams updates</span>
              </li>
              <li>
                <span className="archList__k">Tool calls</span>
                <span className="archList__v">Calendar + Notification APIs</span>
              </li>
              <li>
                <span className="archList__k">Retry loop</span>
                <span className="archList__v">Up to 2 retries on failure</span>
              </li>
            </ol>
          </div>

          <div className="archPanel">
            <div className="archPanel__title">Signals</div>
            <div className="archSignals">
              <div className="archSignal">
                <span className="archDot archDot--primary" />
                <div>
                  <div className="archSignal__k">Core components</div>
                  <div className="archSignal__v">Parser + orchestrator</div>
                </div>
              </div>
              <div className="archSignal">
                <span className="archDot archDot--api" />
                <div>
                  <div className="archSignal__k">External tools</div>
                  <div className="archSignal__v">Calendar / notifications</div>
                </div>
              </div>
              <div className="archSignal">
                <span className="archDot archDot--retry" />
                <div>
                  <div className="archSignal__k">Retry path</div>
                  <div className="archSignal__v">Dashed loop back to orchestrator</div>
                </div>
              </div>
            </div>
          </div>
        </aside>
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

function VArrow({ x, y1, y2, label }) {
  const ly = (y1 + y2) / 2 - 8;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke="#344054" strokeWidth="2" markerEnd="url(#arrow)" />
      {label ? (
        <text
          x={x + 18}
          y={ly + 10}
          fontSize="11"
          fontWeight="800"
          fill="#ffffff"
          stroke="rgba(0,0,0,0.35)"
          strokeWidth="3"
          paintOrder="stroke"
        >
          {label}
        </text>
      ) : null}
    </g>
  );
}

function DownArrowToBox({ x1, y1, x2, y2, label }) {
  const midY = y1 + 22;
  const points = `${x1},${y1} ${x1},${midY} ${x2},${midY} ${x2},${y2}`;
  return (
    <g>
      <polyline points={points} fill="none" stroke="#344054" strokeWidth="2" markerEnd="url(#arrow)" />
      {label ? (
        <text
          x={(x1 + x2) / 2}
          y={midY - 8}
          fontSize="11"
          fontWeight="800"
          fill="#ffffff"
          stroke="rgba(0,0,0,0.35)"
          strokeWidth="3"
          paintOrder="stroke"
          textAnchor="middle"
        >
          {label}
        </text>
      ) : null}
    </g>
  );
}

// (Old RetryLoop removed — replaced with RetryLoopL for a cleaner diagram.)

function RetryLoopL({ x, yFrom, yTo, label }) {
  // A single neat loop on the left side back into the orchestrator.
  const xIn = 80;
  const points = `${xIn},${yFrom} ${x},${yFrom} ${x},${yTo} ${xIn},${yTo}`;
  const labelX = Math.max(10, x - 34); // place in left gutter
  const labelY = (yFrom + yTo) / 2;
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
        x={labelX}
        y={labelY}
        fontSize="11"
        fontWeight="900"
        fill="#ffffff"
        stroke="rgba(0,0,0,0.35)"
        strokeWidth="3"
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  );
}

function SplitNode({ cx, cy }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="7" fill="#fff" stroke="#344054" strokeWidth="2" />
      <circle cx={cx} cy={cy} r="2.5" fill="#344054" />
    </g>
  );
}

