import { API_BASE, getToken } from "./js/api.js";
import { fetchPortfolio } from "./js/api/portfolio.js";

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function renderSparkline(points = []) {
  const svg = document.getElementById("today-sparkline");
  const poly = document.getElementById("today-sparkline-line");
  if (!svg || !poly || !points.length) {
    poly?.setAttribute("points", "");
    return;
  }
  const values = points.map(p => Number(p.value || 0));
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = values.length > 1 ? 120 / (values.length - 1) : 120;
  const pts = values.map((v, i) => {
    const x = (i) * step;
    const y = 40 - ((v - min) / range) * 40;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
  poly.setAttribute("points", pts);
}

async function loadDashboardPortfolio() {
  const token = getToken();
  try {
    const { data, positions } = await fetchPortfolio(API_BASE, token);
    const total = positions.reduce((sum, p) => sum + Number(p.value_usdt ?? p.amount ?? 0), 0);
    setText("total-usdt", `${total.toFixed(2)} USDT`);
    setText("total-twd", `≈ ${(total * 31).toFixed(0)} TWD`);
    const changePct = (() => {
      if (!data || data.length < 2) return 0;
      const last = Number(data[data.length - 1].value || 0);
      const prev = Number(data[data.length - 2].value || 0);
      if (!prev) return 0;
      return ((last - prev) / prev) * 100;
    })();
    const changeEl = document.getElementById("today-pnl");
    if (changeEl) {
      changeEl.textContent = `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`;
      changeEl.style.color = changePct >= 0 ? "#16a34a" : "#dc2626";
    }
    renderSparkline(data || []);
  } catch (err) {
    console.error("dashboard portfolio error", err);
    setText("total-usdt", "--");
    setText("total-twd", "--");
    setText("today-pnl", "載入失敗");
    renderSparkline([]);
  }
}

document.addEventListener("DOMContentLoaded", loadDashboardPortfolio);
