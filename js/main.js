const recordModal = document.getElementById("record-modal");
const recordModalBg = document.getElementById("record-modal-bg") || document.getElementById("modal-bg");
const openRecordBtn = document.getElementById("open-record-btn");
const recordCloseBtn = document.getElementById("modal-close-btn");
const recordCancelBtn = document.getElementById("modal-cancel-btn");
const recordSaveBtn = document.getElementById("modal-save-btn");

const addExchangeBtn = document.getElementById("add-exchange-btn");
const exchangePickerBg = document.getElementById("exchange-picker-bg");
const exchangePickerClose = document.getElementById("exchange-picker-close");
const apiModalBg = document.getElementById("api-modal-bg");

const navProfile = document.getElementById("nav-profile");
const avatarBox = document.getElementById("avatar-box");
const userNameEl = document.getElementById("user-name");
const userUidEl = document.getElementById("user-uid");
const profileModalBg = document.getElementById("profile-modal-bg");
const profileModalClose = document.getElementById("profile-modal-close") || document.getElementById("profile-close");

// ---------- Record Modal ----------
function openRecordModal() {
  recordModal?.classList.add("active");
  recordModalBg?.classList.remove("hidden");
  document.body.classList.add("no-scroll");
}
function closeRecordModal() {
  recordModal?.classList.remove("active");
  recordModalBg?.classList.add("hidden");
  document.body.classList.remove("no-scroll");
}

openRecordBtn?.addEventListener("click", (e) => {
  e.preventDefault();
  openRecordModal();
});
recordCloseBtn?.addEventListener("click", closeRecordModal);
recordCancelBtn?.addEventListener("click", closeRecordModal);
recordModalBg?.addEventListener("click", (e) => {
  if (e.target === recordModalBg || e.target.id === "record-modal-bg") {
    closeRecordModal();
  }
});
recordSaveBtn?.addEventListener("click", () => {
  if (typeof window.saveRecord === "function") {
    window.saveRecord();
  } else {
    alert("尚未串接後端 API");
  }
  closeRecordModal();
});

// ---------- Exchange Picker ----------
addExchangeBtn?.addEventListener("click", () => {
  exchangePickerBg?.classList.remove("hidden");
});
exchangePickerBg?.addEventListener("click", (e) => {
  if (e.target === exchangePickerBg || e.target.id === "exchange-picker-bg") {
    exchangePickerBg.classList.add("hidden");
  }
});
exchangePickerClose?.addEventListener("click", () => {
  exchangePickerBg?.classList.add("hidden");
});

document.querySelectorAll(".exchange-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    const ex = btn.dataset.ex;
    console.log("選擇交易所：", ex);
    exchangePickerBg?.classList.add("hidden");
    apiModalBg?.classList.remove("hidden");
  });
});

// ---------- Profile Modal ----------
function openProfileModal() {
  profileModalBg?.classList.remove("hidden");
}
function closeProfileModal() {
  profileModalBg?.classList.add("hidden");
}
[navProfile, avatarBox, userNameEl, userUidEl].forEach((el) => {
  el?.addEventListener("click", (e) => {
    e.preventDefault?.();
    openProfileModal();
  });
});
profileModalClose?.addEventListener("click", closeProfileModal);
profileModalBg?.addEventListener("click", (e) => {
  if (e.target === profileModalBg) closeProfileModal();
});
