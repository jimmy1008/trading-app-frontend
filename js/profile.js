import { API_BASE, getToken, getCurrentUser } from "./api.js";

const nicknameInput = document.getElementById("nicknameInput");
const saveBtn = document.getElementById("nicknameSaveBtn");
const errorEl = document.getElementById("nicknameError");
const emailEl = document.getElementById('profile-email');
const googleEl = document.getElementById('profile-google-id');
const telegramEl = document.getElementById('profile-telegram-id');

function setMessage(text, color = "#6b7280") {
  if (!errorEl) return;
  errorEl.textContent = text;
  errorEl.style.color = color;
}

const user = getCurrentUser();
if (user) {
  if (user.display_name && nicknameInput) nicknameInput.value = user.display_name;
  if (emailEl) emailEl.textContent = user.email || '--';
  if (googleEl) googleEl.textContent = user.google_sub || '尚未綁定';
  if (telegramEl) telegramEl.textContent = user.telegram_sub || '尚未綁定';
}

async function updateNickname() {
  if (!nicknameInput || !errorEl) return;
  const nickname = nicknameInput.value.trim();
  if (!nickname) {
    setMessage("暱稱不能為空", "#dc2626");
    return;
  }
  const token = getToken();
  if (!token) {
    setMessage("尚未登入，請重新登入", "#dc2626");
    return;
  }
  try {
    setMessage("");
    const res = await fetch(`${API_BASE}/users/update`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ display_name: nickname })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.user) {
      localStorage.setItem("authUser", JSON.stringify(data.user));
    }
    setMessage("更新成功", "#16a34a");
  } catch (err) {
    console.error("update nickname error", err);
    setMessage("更新失敗，請稍後再試", "#dc2626");
  }
}

saveBtn?.addEventListener("click", (e) => {
  e.preventDefault();
  updateNickname();
});

function notImplemented(name) {
  alert(`${name} 綁定功能開發中`);
}

document.getElementById("bindEmailBtn")?.addEventListener("click", () => notImplemented("Email"));
document.getElementById("bindGoogleBtn")?.addEventListener("click", () => notImplemented("Google"));
document.getElementById("bindTelegramBtn")?.addEventListener("click", () => notImplemented("Telegram"));
