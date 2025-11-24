export async function fetchPortfolio(API_BASE, token = "") {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${API_BASE}/portfolio`, { headers });
  if (!res.ok) throw new Error(`Portfolio HTTP ${res.status}`);
  const json = await res.json();
  const data = Array.isArray(json.data) ? json.data : [];
  const positions = Array.isArray(json.positions) ? json.positions : [];
  return { data, positions };
}

export function parsePortfolioTotals(positions = []) {
  const total = positions.reduce((sum, p) => sum + Number(p.value_usdt ?? p.amount ?? 0), 0);
  return total;
}

export function computeChangePercent(points = []) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  const last = Number(points[points.length - 1]?.value ?? 0);
  const prev = Number(points[points.length - 2]?.value ?? 0);
  if (prev === 0) return 0;
  return ((last - prev) / prev) * 100;
}
