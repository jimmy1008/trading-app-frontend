import { API_BASE, getToken } from "./api.js";
import { fetchPortfolio } from "./api/portfolio.js";
import { renderChart, renderPositions, renderTotals, setStatus } from "./components/portfolio-ui.js";

const totalEl = document.getElementById("total-asset");
const changeEl = document.getElementById("total-change");
const listEl = document.getElementById("positions-list");
const statusEl = document.getElementById("portfolio-status");
const chartCanvas = document.getElementById("assetChart");

async function loadPortfolio() {
  const token = getToken();
  try {
    setStatus(statusEl, "載入中...");
    const { data, positions } = await fetchPortfolio(API_BASE, token);
    renderTotals(totalEl, changeEl, positions, data);
    renderChart(chartCanvas, data);
    renderPositions(listEl, positions);
    setStatus(statusEl, "");
  } catch (err) {
    console.error("load portfolio error", err);
    setStatus(statusEl, "載入資產失敗，請稍後再試。", "#dc2626");
    renderPositions(listEl, []);
  }
}

document.addEventListener("DOMContentLoaded", loadPortfolio);
