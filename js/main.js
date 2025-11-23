const modal = document.getElementById("record-modal");
const modalBg = document.getElementById("modal-bg");
const openBtn = document.getElementById("open-record-btn");
const closeBtn = document.getElementById("modal-close-btn");
const cancelBtn = document.getElementById("modal-cancel-btn");
const saveBtn = document.getElementById("modal-save-btn");
const navProfile = document.getElementById('nav-profile');
const profileModalBg = document.getElementById('profile-modal-bg');
const profileClose = document.getElementById('profile-close');

// 開啟記錄 modal
if (openBtn && modal) {
    openBtn.addEventListener("click", () => {
        modal.classList.add("active");
        modalBg?.classList.remove("hidden");
        document.body.classList.add("no-scroll");
    });
}

function closeModal() {
    modal?.classList.remove("active");
    modalBg?.classList.add("hidden");
    document.body.classList.remove("no-scroll");
}

// 背景點擊關閉
if (modalBg) {
    modalBg.addEventListener("click", (e) => {
        if (e.target === modalBg) closeModal();
    });
}

// 關閉按鈕
if (closeBtn) closeBtn.addEventListener("click", closeModal);
if (cancelBtn) cancelBtn.addEventListener("click", closeModal);

// 儲存按鈕
if (saveBtn) {
    saveBtn.addEventListener("click", () => {
        alert("已儲存（接後端 API）");
        closeModal();
    });
}

// 個人資訊彈窗
function openProfileModal() {
  profileModalBg?.classList.remove('hidden');
}
function closeProfileModal() {
  profileModalBg?.classList.add('hidden');
}
navProfile?.addEventListener('click', (e) => {
  e.preventDefault();
  openProfileModal();
});
profileClose?.addEventListener('click', closeProfileModal);
profileModalBg?.addEventListener('click', (e) => {
  if (e.target === profileModalBg) closeProfileModal();
});
