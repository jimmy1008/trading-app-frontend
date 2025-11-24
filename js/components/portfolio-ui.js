import { computeChangePercent, parsePortfolioTotals } from "../api/portfolio.js";

export function renderChart(canvas, points = []) {
  if (!canvas || typeof Chart === "undefined") return;
  if (canvas._chart) {
    canvas._chart.destroy();
  }
  const labels = points.map(p => p.time);
  const values = points.map(p => p.value);
  canvas._chart = new Chart(canvas, {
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
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { autoSkip: true, maxTicksLimit: 6 } },
        y: { beginAtZero: true },
      },
    },
  });
}

export function renderPositions(listEl, positions = []) {
  if (!listEl) return;
  listEl.innerHTML = "";
  if (!positions.length) {
    listEl.innerHTML = '<div class="text-sm text-gray-500">尚無資產資料</div>';
    return;
  }
  positions
    .slice()
    .sort((a, b) => (Number(b.value_usdt ?? b.amount ?? 0)) - (Number(a.value_usdt ?? a.amount ?? 0)))
    .forEach((p) => {
      const row = document.createElement("div");
      row.className = "flex justify-between items-center px-4 py-3 border border-gray-200 rounded-xl bg-white shadow-sm";
      const sym = document.createElement("div");
      sym.className = "font-semibold text-gray-800";
      sym.textContent = p.symbol || "-";
      const val = document.createElement("div");
      val.className = "text-gray-600";
      val.textContent = `${Number(p.value_usdt ?? p.amount ?? 0).toFixed(2)} USDT`;
      row.append(sym, val);
      listEl.appendChild(row);
    });
}

export function renderTotals(totalEl, changeEl, positions = [], points = []) {
  if (totalEl) totalEl.textContent = `${parsePortfolioTotals(positions).toFixed(2)} USDT`;
  if (changeEl) {
    const pct = computeChangePercent(points);
    const color = pct >= 0 ? "#16a34a" : "#dc2626";
    changeEl.style.color = color;
    changeEl.textContent = `24h ${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
  }
}

export function setStatus(el, text, color = "#6b7280") {
  if (!el) return;
  el.textContent = text;
  el.style.color = color;
}
