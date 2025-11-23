import { apiGet, apiPostJson } from "./api.js";

const avatarInput = document.getElementById('avatar-input');
const avatarImg = document.getElementById('user-avatar');
const nameEl = document.getElementById('user-name');
const uidEl = document.getElementById('user-uid');
const navEmail = document.getElementById('nav-email');
const exchangeList = document.getElementById('exchange-list');
const addExchangeBtn = document.getElementById('open-record-btn') || document.getElementById('add-exchange-btn');
const exchangePickerBg = document.getElementById('exchange-picker-bg');
const exchangePickerClose = document.getElementById('exchange-picker-close');
const apiModalBg = document.getElementById('api-modal-bg');
const apiCancel = document.getElementById('api-cancel');
const apiSave = document.getElementById('api-save');
const exchangeKey = document.getElementById('exchange-key');
const exchangeSecret = document.getElementById('exchange-secret');
const exchangePassphrase = document.getElementById('exchange-passphrase');
const quickAddBtn = document.getElementById('open-record-btn') || document.getElementById('quick-add-btn');
const recordModalBg = document.querySelector('#modal-bg, #record-modal-bg');
const recordModal = document.getElementById('record-modal');
const recordClose = document.getElementById('modal-close-btn') || document.getElementById('record-close');
const recordCancel = document.getElementById('modal-cancel-btn') || document.getElementById('record-cancel');
const recordSave = document.getElementById('modal-save-btn') || document.getElementById('record-submit');

let currentExchange = null;
const defaultAvatar = './assets/img/avatar-default.png';

function performLogout() {
  localStorage.removeItem('token');
  localStorage.removeItem('authUser');
  window.location.href = 'login.html';
}

function setAvatar(src) {
  if (avatarImg) avatarImg.src = src || defaultAvatar;
}

async function loadCurrentUser() {
  const token = localStorage.getItem('token');
  if (!token) {
    performLogout();
    return;
  }
  try {
    const resp = await apiGet("/users/me");
    const data = resp?.user || resp;
    const authUser = {
      id: data.id,
      uid: data.id,
      username: data.display_name || data.username || (data.email?.split('@')[0] || 'user'),
      email: data.email,
      google_sub: data.google_sub,
      telegram_sub: data.telegram_sub,
      avatarUrl: data.avatar_url
    };
    localStorage.setItem('authUser', JSON.stringify(authUser));
    if (nameEl) nameEl.textContent = authUser.username || 'user';
    if (uidEl) uidEl.textContent = `UID : ${authUser.uid || '--'}`;
    if (navEmail) navEmail.textContent = authUser.email || '--';
    setAvatar(authUser.avatarUrl);
  } catch (err) {
    console.error("loadCurrentUser error", err);
    const status = err?.response?.status || err?.status;
    if (status === 401 || status === 403) {
      performLogout();
    } else if (navEmail) {
      navEmail.textContent = "載入失敗";
    }
  }
}

function bindAvatarUpload() {
  if (!avatarInput || !avatarImg) return;
  avatarImg.addEventListener('click', () => avatarInput.click());
  avatarInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target?.result;
      setAvatar(dataUrl);
      const stored = JSON.parse(localStorage.getItem('authUser') || '{}');
      stored.avatarUrl = dataUrl;
      localStorage.setItem('authUser', JSON.stringify(stored));
    };
    reader.readAsDataURL(file);
  });
}

async function loadUserExchanges() {
  if (!exchangeList) return;
  exchangeList.innerHTML = '';
  try {
    const rows = await apiGet('/exchanges');
    if (!rows || !rows.length) {
      exchangeList.innerHTML = '<div class="text-sm text-gray-500">尚未新增任何交易所</div>';
      return;
    }
    rows.forEach(r => {
      const div = document.createElement('div');
      div.className = "mb-1 text-sm px-3 py-1 rounded-xl bg-gray-100 flex justify-between items-center";
      div.textContent = r.name || r.code || r.exchange || '';
      exchangeList.appendChild(div);
    });
  } catch (err) {
    console.error("loadUserExchanges error", err);
    exchangeList.innerHTML = '<div class="text-sm text-red-500">載入失敗</div>';
  }
}

function closeExchangePicker() {
  exchangePickerBg?.classList.add('hidden');
}

function openExchangePicker() {
  exchangePickerBg?.classList.remove('hidden');
}

function closeApiModal() {
  apiModalBg?.classList.add('hidden');
  exchangeKey.value = '';
  exchangeSecret.value = '';
  exchangePassphrase.value = '';
  currentExchange = null;
}

function openApiModal() {
  apiModalBg?.classList.remove('hidden');
}

function bindExchangePicker() {
  addExchangeBtn?.addEventListener('click', openExchangePicker);
  exchangePickerClose?.addEventListener('click', closeExchangePicker);
  exchangePickerBg?.addEventListener('click', (e) => {
    if (e.target === exchangePickerBg) closeExchangePicker();
  });
  apiCancel?.addEventListener('click', () => {
    closeApiModal();
    closeExchangePicker();
  });
  apiModalBg?.addEventListener('click', (e) => {
    if (e.target === apiModalBg) closeApiModal();
  });

  document.querySelectorAll('.exchange-card').forEach(card => {
    card.addEventListener('click', () => {
      currentExchange = card.dataset.ex;
      const title = document.getElementById('api-modal-title');
      if (title) title.textContent = `綁定 ${card.textContent.trim()}`;
      closeExchangePicker();
      openApiModal();
    });
  });

  apiSave?.addEventListener('click', async () => {
    const key = exchangeKey.value.trim();
    const secret = exchangeSecret.value.trim();
    const pass = exchangePassphrase.value.trim();
    if (!currentExchange || !key || !secret) {
      alert('請完整填寫必要欄位');
      return;
    }
    try {
      await apiPostJson('/exchanges', {
        code: currentExchange,
        api_key: key,
        api_secret: secret,
        passphrase: pass || null
      });
      closeApiModal();
      await loadUserExchanges();
    } catch (err) {
      console.error(err);
      alert('綁定失敗，請稍後再試');
    }
  });
}

function openRecordModal() {
  if (recordModalBg) recordModalBg.classList.remove('hidden');
  if (recordModal) recordModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeRecordModal() {
  recordModalBg?.classList.add('hidden');
  recordModal?.classList.remove('active');
  document.body.style.overflow = '';
}

function bindQuickAdd() {
  if (!quickAddBtn || !recordModalBg) return;
  quickAddBtn.addEventListener('click', openRecordModal);
}

function bindRecordModal() {
  if (!recordModalBg) return;
  recordModalBg.addEventListener('click', (e) => {
    if (e.target === recordModalBg) {
      closeRecordModal();
    }
  });
  recordClose?.addEventListener('click', closeRecordModal);
  recordCancel?.addEventListener('click', closeRecordModal);
  if (recordSave) {
    recordSave.addEventListener('click', () => {
      if (typeof window.saveRecord === 'function') {
        window.saveRecord();
      } else {
        alert('已儲存（接後端 API）');
      }
      closeRecordModal();
    });
  }
}

function bindProfileLinks() {
  const avatarBox = document.getElementById('avatar-box');
  const userNameEl = document.getElementById('user-name');
  const goProfile = () => { window.location.href = 'profile.html'; };
  if (avatarBox) {
    avatarBox.style.cursor = 'pointer';
    avatarBox.addEventListener('click', goProfile);
  }
  if (userNameEl) {
    userNameEl.style.cursor = 'pointer';
    userNameEl.addEventListener('click', goProfile);
  }
}

async function init() {
  await loadCurrentUser();
  bindAvatarUpload();
  bindExchangePicker();
  bindQuickAdd();
  bindRecordModal();
  bindProfileLinks();
  await loadUserExchanges();
}

document.addEventListener('DOMContentLoaded', init);
