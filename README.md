# AgentOps frontend

Vite + React console for the AgentOps research agent. Submits a query, polls job status, and
renders the pipeline stage, the live token-budget circuit breaker gauge, and the final
structured report.

## Local setup

```bash
cd frontend
npm install
cp .env.example .env   # set VITE_API_URL to your local or deployed backend
npm run dev
```

By default `VITE_API_URL` falls back to `http://localhost:8000` if unset.

## Deploying on Vercel

1. Push this repo to GitHub.
2. In Vercel: **New Project**, import the repo, set **root directory** to `frontend`.
3. Framework preset: Vite (build command `npm run build`, output directory `dist` — already set
   in `vercel.json`).
4. Add an env var `VITE_API_URL` = your Render backend URL, e.g.
   `https://agentops-backend.onrender.com`.
5. Deploy. Then go back to the backend's `CORS_ORIGINS` env var on Render and set it to this
   Vercel URL so the browser is allowed to call it.

## Structure

- `src/api.js` — thin fetch wrapper for `POST /research` and `GET /research/{id}`.
- `src/App.jsx` — form, polling loop, pipeline visualization, circuit breaker gauge, report
  renderer.
- `src/styles.css` — all styling (no framework dependency, plain CSS).
