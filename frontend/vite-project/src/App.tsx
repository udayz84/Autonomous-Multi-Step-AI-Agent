/*
ARCHITECTURE NOTE:
- We keep App.tsx as the "composition root" of the frontend.
- The real feature lives in a page component (`pages/AgentDemoPage.tsx`).

WHY README MATTERS (as much as code):
- In professional teams, a clear README is how other developers (and interviewers) understand:
  what the project does, how to run it, and why key decisions were made.
- Great code without great documentation is hard to adopt, debug, and maintain.
*/

import "./App.css";
import AgentRunner from "./components/AgentRunner";
import ArchitectureDiagram from "./components/ArchitectureDiagram";

function App() {
  return (
    <div style={{ minHeight: "100vh", background: "#f6f7fb" }}>
      <header
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "22px 24px 10px",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#101828", letterSpacing: "-0.02em" }}>
              AI Agent Demo
            </div>
            <div style={{ marginTop: 6, fontSize: 13, color: "#667085" }}>
              Uday Znanam
            </div>
          </div>
          <div style={{ fontSize: 12, color: "#667085" }}>
            React UI • SSE updates • Mock APIs
          </div>
        </div>
      </header>

      <main
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "14px 24px 28px",
          display: "grid",
          gridTemplateColumns: "1.1fr 0.9fr",
          gap: 16,
          alignItems: "start",
        }}
      >
        <div
          style={{
            border: "1px solid #eaecf0",
            borderRadius: 16,
            background: "#fff",
            overflow: "hidden",
          }}
        >
          <AgentRunner />
        </div>

        <div
          style={{
            border: "1px solid #eaecf0",
            borderRadius: 16,
            background: "#fff",
            overflow: "hidden",
          }}
        >
          <ArchitectureDiagram />
        </div>
      </main>
    </div>
  );
}

export default App;
