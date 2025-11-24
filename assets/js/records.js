import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete
} from "../../js/api.js";

const RECORDS_KEY = "tradeRecords";
const CUSTOM_TAGS_KEY = "customRecordTags";
const SIDE_LABELS = {
    long: "做多",
    short: "做空"
};
const RESULT_LABELS = {
    win: "止盈",
    loss: "止損",
    exit: "提前出場",
    open: "持倉中"
};

const DEFAULT_TAGS = ["槓桿", "收益率", "手續費", "倉位大小", "風險比"];
const EXTRA_KEY_MAP = {
    leverage: ["槓桿", "槓桿倍數", "倍數"],
    summary: ["摘要", "備註"],
    exit: ["結果", "止盈", "止損", "提前出場"],
    timeline: ["摘要", "策略"]
};

function getExtraValue(record, keys = [], fallbackToFirst = false) {
    if (!record?.extra) return "";
    for (const key of keys) {
        if (record.extra[key]) return record.extra[key];
    }
    if (fallbackToFirst) {
        const firstKey = Object.keys(record.extra)[0];
        return firstKey ? record.extra[firstKey] : "";
    }
    return "";
}

function normalizeSide(value) {
    if (!value) return "";
    if (SIDE_LABELS[value]) return value;
    const entry = Object.entries(SIDE_LABELS).find(([, label]) => label === value);
    return entry ? entry[0] : value;
}

function normalizeResult(value) {
    if (!value) return "";
    if (RESULT_LABELS[value]) return value;
    const entry = Object.entries(RESULT_LABELS).find(([, label]) => label === value);
    return entry ? entry[0] : value;
}

function formatDateOnly(value) {
    if (!value) return "";
    const date = new Date(value);
    if (!isNaN(date.getTime())) {
        return date.toISOString().slice(0, 10);
    }
    return typeof value === "string" ? value.slice(0, 10) : "";
}

function formatDateTimeDisplay(value) {
    if (!value) return "";
    const date = new Date(value);
    if (isNaN(date.getTime())) return value;
    const pad = num => String(num).padStart(2, "0");
    return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function dateToMs(value) {
    const date = value ? new Date(value) : null;
    return date && !isNaN(date.getTime()) ? date.getTime() : 0;
}

function normalizeRecord(record = {}) {
    const normalizedSide = normalizeSide(record.side || "");
    const normalizedResult = normalizeResult(record.result || "");
    const tradedAtValue = record.traded_at || record.date || null;
    return {
        ...record,
        id: Number(record.id ?? record.recordId ?? Date.now()),
        side: normalizedSide || record.side || "",
        result: normalizedResult || record.result || "",
        pnl: record.pnl_usdt ?? record.pnl ?? 0,
        pnl_pct: record.pnl_pct ?? null,
        margin_usdt: record.margin_usdt ?? null,
        summary: record.summary || "",
        tags: record.tags || [],
        image: record.image_url || record.image || "",
        extra: record.extra_fields || record.extra || {},
        traded_at: tradedAtValue,
        date: tradedAtValue ? formatDateOnly(tradedAtValue) : (record.date || "")
    };
}

let tradeRecords = [];
let customTags = [];
let activeTagInputs = {};
let currentImageDataUrl = "";
let editingId = null;
let detailDirty = false;
let detailInitial = null;

const $id = id => document.getElementById(id);

function renderRecordCards(list = []) {
    tradeRecords = list
        .map(normalizeRecord)
        .sort((a, b) => dateToMs(b.traded_at) - dateToMs(a.traded_at));
    renderRecords();
}

function upsertRecord(record) {
    if (!record) return;
    const normalized = normalizeRecord(record);
    const idx = tradeRecords.findIndex(item => item.id === normalized.id);
    if (idx >= 0) {
        tradeRecords[idx] = normalized;
    } else {
        tradeRecords.unshift(normalized);
    }
    tradeRecords.sort((a, b) => dateToMs(b.traded_at) - dateToMs(a.traded_at));
    renderRecords();
}

function removeRecordById(id) {
    tradeRecords = tradeRecords.filter(record => record.id !== id);
    renderRecords();
}

async function refreshRecordsFromApi() {
    try {
        const list = await apiGet("/records");
        renderRecordCards(list);
    } catch (err) {
        console.error(err);
        alert("載入紀錄失敗，請重新登入");
        tradeRecords = [];
        renderRecords();
    }
}

function loadRecords() {
    tradeRecords = [];
}
function saveRecords() {
    // backend handles persistence
}
function loadCustomTags() {
    try {
        customTags = JSON.parse(localStorage.getItem(CUSTOM_TAGS_KEY) || "[]");
        if (!Array.isArray(customTags)) customTags = [];
    } catch {
        customTags = [];
    }
}
function saveCustomTags() {
    localStorage.setItem(CUSTOM_TAGS_KEY, JSON.stringify(customTags));
}

function createTagChip(label) {
    const chip = document.createElement("button");
    chip.className = "tag-chip";
    chip.textContent = label;
    chip.dataset.tag = label;

    chip.addEventListener("click", () => {
        if (chip.classList.contains("active")) {
            chip.classList.remove("active");
            removeExtraField(label);
        } else {
            chip.classList.add("active");
            addExtraField(label);
        }
    });

    return chip;
}

function renderTagChips() {
    const box = $id("record-tag-chips");
    if (!box) return;

    box.innerHTML = "";

    const allTags = DEFAULT_TAGS.concat(customTags);

    allTags.forEach(tag => box.appendChild(createTagChip(tag)));

    renderTagEditList();
}

function addExtraField(tag) {
    if (activeTagInputs[tag]) return;

    const container = $id("record-extra-fields") || $id("record-bottom");
    if (!container) return;

    const wrapper = document.createElement("div");
    wrapper.className = "extra-field-line";
    wrapper.dataset.tag = tag;

    const label = document.createElement("label");
    label.className = "extra-field-label";
    label.textContent = tag;
    wrapper.appendChild(label);

    const input = document.createElement("input");
    input.className = "extra-field-input";
    input.placeholder = "請輸入";
    wrapper.appendChild(input);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "×";
    removeBtn.className = "extra-field-remove";
    removeBtn.addEventListener("click", () => removeExtraField(tag));
    wrapper.appendChild(removeBtn);

    container.appendChild(wrapper);
    activeTagInputs[tag] = input;
}

function removeExtraField(tag) {
    const input = activeTagInputs[tag];
    if (!input) return;
    const wrapper = input.parentElement;
    wrapper?.remove();
    delete activeTagInputs[tag];
}

function renderTagEditList() {
    const listBox = $id("tag-edit-list");
    if (!listBox) return;

    listBox.innerHTML = "";

    customTags.forEach(tag => {
        const pill = document.createElement("span");
        pill.className = "tag-pill";
        pill.textContent = tag;
        pill.dataset.tag = tag;
        pill.addEventListener("click", () => removeCustomTag(tag));
        listBox.appendChild(pill);
    });
}

function removeCustomTag(tag) {
    customTags = customTags.filter(t => t !== tag);
    saveCustomTags();
    renderTagChips();
}

function resetRecordModal() {
    [$id("record-symbol"), $id("record-pnl"), $id("record-summary"), $id("record-image-input"), $id("tag-edit-input")].forEach(el => {
        if (el) el.value = "";
    });
    [$id("record-side"), $id("record-result")].forEach(sel => {
        if (sel) sel.value = "";
    });
    [$id("record-tag-chips"), $id("record-tag-list"), $id("record-extra-fields")].forEach(box => {
        if (box) box.innerHTML = "";
    });
    activeTagInputs = {};
    currentImageDataUrl = "";
    $id("record-image-preview")?.classList.add("hidden");
    $id("record-image-preview")?.setAttribute("src", "");
    $id("record-image-placeholder")?.classList.remove("hidden");
    loadCustomTags();
    renderTagChips();
}

function getRecordFormData() {
    const symbol = $id("record-symbol")?.value.trim();
    const date = $id("record-date")?.value;
    const side = $id("record-side")?.value;
    const result = $id("record-result")?.value;
    const pnl = parseFloat($id("record-pnl")?.value || 0);
    const summary = $id("record-summary")?.value.trim() || "";
    const tags = Array.from(document.querySelectorAll(".tag-chip.active")).map(el => el.dataset.tag);

    const extra = {};
    Object.entries(activeTagInputs).forEach(([tag, input]) => {
        if (input.value) extra[tag] = input.value;
    });

    return {
        id: editingId || undefined,
        symbol,
        traded_at: date || null,
        side,
        result,
        pnl_usdt: isNaN(pnl) ? 0 : pnl,
        summary,
        tags,
        image_url: currentImageDataUrl,
        extra_fields: extra
    };
}

function renderRecords() {
    const container = $id("records-container");
    if (!container) return;
    container.innerHTML = "";
    if (!tradeRecords.length) {
        const empty = document.createElement("div");
        empty.className = "text-center text-gray-500 py-10";
        empty.textContent = "尚無紀錄";
        container.appendChild(empty);
        return;
    }
    tradeRecords.forEach(record => {
        const card = document.createElement("div");
        card.className = "record-card";
        card.dataset.id = record.id;

        const media = document.createElement("div");
        media.className = "record-card-media";
        if (record.image) {
            const img = document.createElement("img");
            img.src = record.image;
            img.alt = "交易截圖";
            media.appendChild(img);
        }
        card.appendChild(media);

        const body = document.createElement("div");
        body.className = "record-card-body";

        const title = document.createElement("div");
        title.className = "record-card-title";
        title.textContent = record.symbol || "-";
        body.appendChild(title);

        const meta = document.createElement("div");
        meta.className = "record-card-meta";
        const dateEl = document.createElement("span");
        dateEl.textContent = formatDateOnly(record.traded_at);
        const pnlEl = document.createElement("span");
        pnlEl.textContent = `${record.pnl_usdt ?? record.pnl ?? 0} USDT`;
        meta.append(dateEl, pnlEl);
        body.appendChild(meta);

        const summary = document.createElement("div");
        summary.className = "record-card-summary";
        summary.textContent = record.summary || "";
        body.appendChild(summary);

        const tagsBox = document.createElement("div");
        tagsBox.className = "record-card-tags";
        (record.tags || []).forEach(tag => {
            const chip = document.createElement("span");
            chip.className = "record-card-tag";
            chip.textContent = tag;
            tagsBox.appendChild(chip);
        });
        body.appendChild(tagsBox);

        const hover = document.createElement("div");
        hover.className = "record-card-hover";
        hover.textContent = "點擊查看詳情";
        body.appendChild(hover);

        card.appendChild(body);
        card.addEventListener("click", () => openDetail(record.id));

        container.appendChild(card);
    });
}

function openRecordModalForCreate() {
    editingId = null;
    detailDirty = false;
    resetRecordModal();
    const modalBg = $id("record-modal-bg");
    modalBg?.classList.remove("hidden");
    const modal = $id("record-modal");
    modal?.classList.add("active");
    document.body.classList.add("no-scroll");
}

function closeRecordModal() {
    const modalBg = $id("record-modal-bg");
    modalBg?.classList.add("hidden");
    const modal = $id("record-modal");
    modal?.classList.remove("active");
    document.body.classList.remove("no-scroll");
}

function openDetail(id) {
    const record = tradeRecords.find(r => r.id === id);
    if (!record) return;
    detailInitial = record;
    detailDirty = false;
    const drawer = $id("detail-bg");
    drawer?.classList.remove("hidden");
    fillDetail(record);
}

function closeDetail() {
    const drawer = $id("detail-bg");
    drawer?.classList.add("hidden");
}

function fillDetail(record) {
    $id("detail-title") && ($id("detail-title").textContent = record.symbol || "-");
    $id("detail-image-preview") && ($id("detail-image-preview").src = record.image || "");
    if ($id("detail-image-preview") && record.image) $id("detail-image-preview").classList.remove("hidden");
    $id("detail-image-placeholder")?.classList.toggle("hidden", !!record.image);
    $id("detail-symbol") && ($id("detail-symbol").value = record.symbol || "");
    $id("detail-date") && ($id("detail-date").value = formatDateOnly(record.traded_at));
    $id("detail-side") && ($id("detail-side").value = record.side || "");
    $id("detail-result") && ($id("detail-result").value = record.result || "");
    $id("detail-pnl") && ($id("detail-pnl").value = record.pnl_usdt ?? record.pnl ?? 0);
    $id("detail-summary") && ($id("detail-summary").value = record.summary || "");
    const extraBox = $id("detail-extra-fields");
    if (extraBox) {
        extraBox.innerHTML = "";
        Object.entries(record.extra || {}).forEach(([key, value]) => {
            const line = document.createElement("div");
            line.className = "record-line";
            const label = document.createElement("label");
            label.className = "record-label";
            label.textContent = key;
            const input = document.createElement("input");
            input.className = "record-input";
            input.value = value;
            input.disabled = true;
            line.append(label, input);
            extraBox.appendChild(line);
        });
    }
    const idEl = $id("detail-id");
    if (idEl) idEl.textContent = `ID: ${record.id}`;
}

function bindDetailDrawer() {
    $id("detail-close")?.addEventListener("click", closeDetail);
    $id("delete-cancel")?.addEventListener("click", closeDeleteDialog);
    $id("delete-confirm")?.addEventListener("click", confirmDelete);
    $id("detail-edit")?.addEventListener("click", enableDetailEdit);
    $id("detail-cancel")?.addEventListener("click", cancelDetailEdit);
    $id("detail-save")?.addEventListener("click", saveDetail);
}

function enableDetailEdit() {
    detailDirty = true;
    const fields = ["detail-symbol", "detail-date", "detail-side", "detail-result", "detail-pnl", "detail-summary"];
    fields.forEach(id => {
        const el = $id(id);
        if (el) el.disabled = false;
    });
    document.querySelectorAll("#detail-extra-fields input").forEach(el => el.disabled = false);
    $id("detail-save")?.classList.remove("hidden");
    $id("detail-cancel")?.classList.remove("hidden");
    $id("detail-edit")?.classList.add("hidden");
}

function cancelDetailEdit() {
    detailDirty = false;
    fillDetail(detailInitial);
    const fields = ["detail-symbol", "detail-date", "detail-side", "detail-result", "detail-pnl", "detail-summary"];
    fields.forEach(id => {
        const el = $id(id);
        if (el) el.disabled = true;
    });
    document.querySelectorAll("#detail-extra-fields input").forEach(el => el.disabled = true);
    $id("detail-save")?.classList.add("hidden");
    $id("detail-cancel")?.classList.add("hidden");
    $id("detail-edit")?.classList.remove("hidden");
}

async function saveDetail() {
    if (!detailInitial) return;
    const payload = {
        id: detailInitial.id,
        symbol: $id("detail-symbol")?.value.trim(),
        traded_at: $id("detail-date")?.value || null,
        side: $id("detail-side")?.value,
        result: $id("detail-result")?.value,
        pnl_usdt: Number($id("detail-pnl")?.value || 0),
        summary: $id("detail-summary")?.value.trim() || "",
        extra_fields: {}
    };

    document.querySelectorAll("#detail-extra-fields .record-line").forEach(line => {
        const key = line.querySelector("label")?.textContent;
        const val = line.querySelector("input")?.value;
        if (key) payload.extra_fields[key] = val;
    });

    try {
        const updated = await apiPut(`/records/${detailInitial.id}`, payload);
        upsertRecord(updated);
        alert("已保存");
        closeDetail();
    } catch (err) {
        console.error(err);
        alert("保存失敗，請稍後再試");
    }
}

function openDeleteDialog() {
    $id("delete-dialog-bg")?.classList.remove("hidden");
}
function closeDeleteDialog() {
    $id("delete-dialog-bg")?.classList.add("hidden");
}
async function confirmDelete() {
    if (!detailInitial) return;
    try {
        await apiDelete(`/records/${detailInitial.id}`);
        alert("已刪除");
        closeDetail();
        removeRecordById(detailInitial.id);
    } catch (err) {
        console.error(err);
        alert("刪除失敗，請稍後再試");
    } finally {
        closeDeleteDialog();
    }
}

function bindImageUpload() {
    const input = $id("record-image-input");
    const preview = $id("record-image-preview");
    const placeholder = $id("record-image-placeholder");
    if (!input || !preview || !placeholder) return;
    input.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            currentImageDataUrl = ev.target?.result;
            preview.src = currentImageDataUrl;
            preview.classList.remove("hidden");
            placeholder.classList.add("hidden");
        };
        reader.readAsDataURL(file);
    });
    $id("record-image-area")?.addEventListener("click", () => input.click());
}

function bindTagEditor() {
    $id("tag-edit-add")?.addEventListener("click", () => {
        const input = $id("tag-edit-input");
        const value = input?.value.trim();
        if (!value) return;
        if (DEFAULT_TAGS.concat(customTags).includes(value)) {
            alert("已存在相同標籤");
            return;
        }
        customTags.push(value);
        saveCustomTags();
        renderTagChips();
        input.value = "";
    });
}

function bindRecordForm() {
    $id("record-submit")?.addEventListener("click", async () => {
        const payload = getRecordFormData();
        if (!payload.symbol || !payload.traded_at) {
            alert("請輸入幣種與時間");
            return;
        }
        if (!payload.summary) {
            alert("請輸入摘要");
            return;
        }
        try {
            const saved = editingId
                ? await apiPut(`/records/${editingId}`, payload)
                : await apiPost("/records", payload);
            upsertRecord(saved);
            alert("已保存");
            resetRecordModal();
            closeRecordModal();
        } catch (err) {
            console.error(err);
            alert("保存失敗，請稍後再試");
        }
    });

    $id("record-cancel")?.addEventListener("click", () => {
        resetRecordModal();
        closeRecordModal();
    });

    $id("record-close")?.addEventListener("click", () => {
        resetRecordModal();
        closeRecordModal();
    });
}

function init() {
    loadRecords();
    loadCustomTags();
    renderTagChips();
    bindImageUpload();
    bindTagEditor();
    bindRecordForm();
    bindDetailDrawer();
    refreshRecordsFromApi();
}

document.addEventListener("DOMContentLoaded", init);
