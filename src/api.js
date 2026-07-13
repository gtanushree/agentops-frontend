const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function startResearch(query, maxIterations, tokenBudget) {
  const res = await fetch(`${API_URL}/research`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      max_iterations: maxIterations || undefined,
      token_budget: tokenBudget || undefined,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Failed to start research (${res.status}): ${body}`);
  }
  return res.json();
}

export async function getResearch(jobId) {
  const res = await fetch(`${API_URL}/research/${jobId}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch job (${res.status})`);
  }
  return res.json();
}
