import { API_BASE, getToken } from "./api.js";

const totalEl = document.getElementById("total-asset");
const listEl = document.getElementById("positions-list");
const statusEl = document.getElementById("portfolio-status");
const chartCanvas = document.getElementById("assetChart");

let chartInstance = null;

function setStatus(text, color = "#6b7280") {
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.style.color = color;
}

function renderChart(points = []) {
  if (!chartCanvas || typeof Chart === "undefined") return;
  if (chartInstance) {
    chartInstance.destroy();
  }
  const labels = points.map(p => p.time);
  const values = points.map(p => p.value);
  chartInstance = new Chart(chartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "總資產 (USDT)",
          data: values,
          fill: false,
          borderColor: "#111827",
          backgroundColor: "#111827",
          tension: 0.25,
          pointRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: { ticks: { autoSkip: true, maxTicksLimit: 6 } },
        y: { beginAtZero: true },
      },
    },
  });
}

function renderPositions(positions = []) {
  if (!listEl) return;
  listEl.innerHTML = "";
  if (!positions.length) {
    listEl.innerHTML = '<div class="text-sm text-gray-500">尚無資產資料</div>';
    return;
  }
  positions.forEach((p) => {
    const row = document.createElement("div");
    row.className = "flex justify-between items-center px-4 py-3 border border-gray-200 rounded-xl bg-white shadow-sm";
    const sym = document.createElement("div");
    sym.className = "font-semibold text-gray-800";
    sym.textContent = p.symbol || "-";
    const val = document.createElement("div");
    val.className = "text-gray-600";
    val.textContent = `${Number(p.value_usdt || 0).toFixed(2)} USDT`;
    row.append(sym, val);
    listEl.appendChild(row);
  });
}

async function loadPortfolio() {
  const token = getToken();
  try {
    setStatus("載入中...");
    const res = await fetch(`${API_BASE}/portfolio`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const points = data.data || [];
    const positions = data.positions || [];
    const total = positions.reduce((sum, p) => sum + Number(p.value_usdt || 0), 0);
    if (totalEl) totalEl.textContent = `${total.toFixed(2)} USDT`;
    renderChart(points);
    renderPositions(positions);
    setStatus("");
  } catch (err) {
    console.error("load portfolio error", err);
    setStatus("載入資產失敗，請稍後再試。", "#dc2626");
    renderPositions([]);
  }
}

document.addEventListener("DOMContentLoaded", loadPortfolio);
