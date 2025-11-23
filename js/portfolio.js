import { API_BASE, getToken } from "./api.js";

const container = document.getElementById("portfolioContainer");
const token = getToken();

async function loadPortfolio() {
  if (!container) return;
  if (!token) {
    container.textContent = "尚未登入，請先登入後查看資產。";
    return;
  }
  try {
    const res = await fetch(`${API_BASE}/portfolio`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.positions || !data.positions.length) {
      container.textContent = "目前沒有持倉紀錄。";
      return;
    }
    container.innerHTML = data.positions.map(p => `
      <div class="position-row">
        <div class="symbol">${p.symbol}</div>
        <div class="value">${Number(p.value_usdt || 0).toFixed(2)} USDT</div>
      </div>
    `).join("");
  } catch (err) {
    console.error("load portfolio error", err);
    container.textContent = "載入資產失敗，請稍後再試。";
  }
}

loadPortfolio();
