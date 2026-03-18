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
    <div className="appShell">
      <header className="appHeader">
        <div className="appContainer appHeader__inner">
          <div className="appBrand">
            <div className="appBrand__title">AI Agent Demo</div>
            <div className="appBrand__subtitle">Uday Znanam</div>
          </div>

          <div className="appHeader__meta">
            <span className="chip">React</span>
            <span className="chip">SSE updates</span>
            <span className="chip">Mock APIs</span>
          </div>
        </div>
      </header>

      <main className="appMain">
        <div className="appContainer">
          <section className="about surfaceCard">
            <div className="about__inner">
              <div className="about__title">About</div>
              <div className="about__subtitle">
                This system demonstrates an autonomous AI agent that:
              </div>
              <ul className="about__list">
                <li>Decomposes tasks into executable steps</li>
                <li>Calls external APIs (mocked)</li>
                <li>Retries failures</li>
                <li>Streams execution in real-time using SSE</li>
              </ul>
            </div>
          </section>

          <div className="appGrid appGrid--belowAbout">
            <section className="surfaceCard surfaceCard--padded">
              <AgentRunner />
            </section>

            <aside className="surfaceCard surfaceCard--padded">
              <ArchitectureDiagram />
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
