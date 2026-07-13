import { useEffect, useRef, useState } from "react";
import { startResearch, getResearch } from "./api";

const STAGES = [
  { key: "plan", label: "Plan", matches: ["starting", "planning"] },
  { key: "gather", label: "Search & summarize", matches: ["searching", "summarizing"] },
  { key: "synthesize", label: "Synthesize", matches: ["synthesizing"] },
  { key: "done", label: "Report ready", matches: ["done"] },
];

function stageIndex(step) {
  if (!step) return -1;
  const idx = STAGES.findIndex((s) => s.matches.includes(step));
  return idx;
}

function CircuitGauge({ cost }) {
  if (!cost) return null;
  const pct = Math.min(100, Math.round((cost.tokens_used / cost.max_tokens) * 100));
  const state = cost.tripped ? "open" : pct >= 80 ? "warn" : "closed";
  return (
    <div className="gauge">
      <div className="gauge-header">
        <span className="gauge-label">Cost circuit breaker</span>
        <span className={`gauge-state gauge-state--${state}`}>
          {cost.tripped ? "OPEN — budget spent" : "CLOSED"}
        </span>
      </div>
      <div className="gauge-track">
        <div className={`gauge-fill gauge-fill--${state}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="gauge-meta">
        <span>
          {cost.tokens_used.toLocaleString()} / {cost.max_tokens.toLocaleString()} tokens
        </span>
        <span>{cost.calls} model calls</span>
      </div>
      {cost.tripped && <p className="gauge-reason">{cost.trip_reason}</p>}
    </div>
  );
}

function Pipeline({ step, status }) {
  const active = stageIndex(step);
  return (
    <div className="pipeline">
      {STAGES.map((s, i) => {
        let state = "pending";
        if (status === "error") state = i <= active ? "error" : "pending";
        else if (i < active || status === "complete" || status === "degraded_complete") state = "done";
        else if (i === active) state = "active";
        return (
          <div className="pipeline-node" key={s.key}>
            <div className={`pipeline-dot pipeline-dot--${state}`} />
            <span className={`pipeline-label pipeline-label--${state}`}>{s.label}</span>
            {i < STAGES.length - 1 && <div className="pipeline-line" />}
          </div>
        );
      })}
    </div>
  );
}

function Report({ report, degraded }) {
  if (!report) return null;
  return (
    <article className="report">
      {degraded && (
        <div className="report-banner">
          Budget-limited run — the circuit breaker tripped before full synthesis. Findings below
          may be partial.
        </div>
      )}
      <h2 className="report-title">{report.title}</h2>
      <p className="report-summary">{report.summary}</p>
      {report.sections?.map((sec, i) => (
        <section className="report-section" key={i}>
          <h3>{sec.heading}</h3>
          <p>{sec.content}</p>
          {sec.sources?.length > 0 && (
            <ul className="report-sources">
              {sec.sources.map((src, j) => (
                <li key={j}>
                  <a href={src.url} target="_blank" rel="noreferrer">
                    {src.title}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {report.open_questions?.length > 0 && (
        <section className="report-section report-section--open">
          <h3>Open questions</h3>
          <ul>
            {report.open_questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [job, setJob] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    return () => clearInterval(pollRef.current);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!query.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    setJob(null);
    clearInterval(pollRef.current);
    try {
      const initial = await startResearch(query.trim());
      setJob(initial);
      pollRef.current = setInterval(async () => {
        try {
          const updated = await getResearch(initial.job_id);
          setJob(updated);
          if (["complete", "degraded_complete", "error"].includes(updated.status)) {
            clearInterval(pollRef.current);
            setSubmitting(false);
          }
        } catch (pollErr) {
          clearInterval(pollRef.current);
          setSubmitting(false);
          setError(pollErr.message);
        }
      }, 1500);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <header className="header">
        <div className="header-brand">
          <span className="header-dot" />
          <span className="header-name">AgentOps</span>
        </div>
        <p className="header-tagline">Autonomous research agent · LangGraph · Tavily · Gemini</p>
      </header>

      <main className="main">
        <form className="query-form" onSubmit={handleSubmit}>
          <label htmlFor="query">Research question</label>
          <textarea
            id="query"
            rows={3}
            placeholder="e.g. What are the tradeoffs of post-training quantization vs distillation for edge deployment?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={submitting}
          />
          <button type="submit" disabled={submitting || !query.trim()}>
            {submitting ? "Running…" : "Run agent"}
          </button>
        </form>

        {error && <div className="error-banner">{error}</div>}

        {job && (
          <section className="run-panel">
            <Pipeline step={job.step} status={job.status} />
            {job.progress?.subquery && (
              <p className="progress-detail">→ {job.progress.subquery}</p>
            )}
            <CircuitGauge cost={job.cost} />
            {job.status === "error" && <div className="error-banner">{job.error}</div>}
            <Report report={job.report} degraded={job.status === "degraded_complete"} />
          </section>
        )}
      </main>

      <footer className="footer">
        Backend on Render · Frontend on Vercel · reduces manual research time via an autonomous
        plan → search → summarize → synthesize loop.
      </footer>
    </div>
  );
}
