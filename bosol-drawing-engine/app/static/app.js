/**
 * BOSOLBot — Full Interactive Chatbox & Local AI Frontend
 * Giao diện chuẩn theo mẫu BOSOLBot v2:
 * - User bubble màu xám sáng (#f1f5f9) kèm Avatar tròn bên phải
 * - AI response dạng văn bản mở kèm thẻ trắng nổi bật (💡 Key Concepts Card) & Avatar lục giác tím bên trái
 * - Khung nhập câu hỏi bo tròn 24px nổi phía dưới kèm nút gửi tròn màu tím và dòng lưu ý bên dưới
 */

const USER_AVATAR_URL =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80";

let sessions = [];
let currentSessionId = null;
let activeMode = "default";
let customSystemPrompt = localStorage.getItem("bosol_sys_prompt") || "";
let customTemperature = parseFloat(localStorage.getItem("bosol_temp") || "0.2");

let pendingAttachment = null;
let abortController = null;
let isGenerating = false;

const PROMPT_TEMPLATES = [
    {
        badge: "RAG • Catalog",
        mode: "research",
        title: "Tra cứu mã hàng & thông số Catalog",
        desc: "Tìm kiếm chính xác mã thanh nhôm, độ dày, quy cách từ tài liệu Catalog đã nạp.",
        prompt: "Hãy tra cứu trong tài liệu Catalog đã nạp và lập bảng tổng hợp các mã vật tư, kích thước và thông số kỹ thuật chính kèm nguồn trích dẫn.",
    },
    {
        badge: "Vision VLM • Bản vẽ",
        mode: "vision",
        title: "Đọc ảnh Bản vẽ cơ khí & Bảng vật tư (BOM)",
        desc: "Sử dụng model thị giác qwen2.5vl:7b để đọc hình ảnh bản vẽ hoặc trang scan.",
        prompt: "Hãy đọc kỹ hình ảnh đính kèm, trích xuất toàn bộ bảng kê vật tư (BOM), kích thước chính và xuất ra bảng Markdown.",
    },
    {
        badge: "Structured JSON",
        mode: "reasoning",
        title: "Bóc tách Đơn hàng sang cấu trúc JSON",
        desc: "Chuyển đổi nội dung văn bản đơn hàng hoặc phiếu yêu cầu thành dữ liệu JSON chuẩn.",
        prompt: "Hãy trích xuất thông tin đơn hàng sau thành định dạng JSON chuẩn gồm các trường: ma_don_hang, khach_hang, danh_sach_vat_tu (ten, quy_cach, so_luong, don_vi), ghi_chu.",
    },
    {
        badge: "Reasoning • Kỹ thuật",
        mode: "reasoning",
        title: "Phân tích & Kiểm tra chéo thông số kỹ thuật",
        desc: "Suy luận từng bước để đối chiếu kích thước và phát hiện điểm bất hợp lý.",
        prompt: "Hãy phân tích từng bước các thông số kỹ thuật sau và kiểm tra xem có điểm nào mâu thuẫn hoặc vượt dung sai cho phép không:",
    },
    {
        badge: "Python Calculator",
        mode: "default",
        title: "Tính toán khối lượng & báo giá vật tư",
        desc: "Sử dụng công cụ tính toán Python chính xác 100% không lo AI cộng nhẩm sai.",
        prompt: "Hãy tính giúp tôi biểu thức khối lượng và thành tiền sau: (1250 * 4.5 + 380 * 12) * 1.1",
    },
    {
        badge: "Tóm tắt Tài liệu",
        mode: "research",
        title: "Tóm tắt hợp đồng / Tài liệu kỹ thuật dài",
        desc: "Đọc nhanh file PDF, Word, Excel và rút trích các gạch đầu dòng quan trọng nhất.",
        prompt: "Hãy tóm tắt những nội dung cốt lõi, các con số quan trọng và các điều khoản cần lưu ý nhất trong tài liệu kèm theo số trang.",
    },
];

// DOM Elements
const stageWrapper = document.getElementById("stageWrapper");
const exploreView = document.getElementById("exploreView");
const libraryView = document.getElementById("libraryView");
const historyView = document.getElementById("historyView");

const chatThread = document.getElementById("chatThread");
const promptInput = document.getElementById("promptInput");
const composerCard = document.getElementById("composerCard");
const sendBtn = document.getElementById("sendBtn");
const sendIcon = document.getElementById("sendIcon");
const newChatBtn = document.getElementById("newChatBtn");
const historyList = document.getElementById("historyList");
const historySearch = document.getElementById("historySearch");
const modelSelect = document.getElementById("modelSelect");
const statusDot = document.getElementById("statusDot");
const ollamaStatusText = document.getElementById("ollamaStatusText");
const greetingTime = document.getElementById("greetingTime");
const docCountBadge = document.getElementById("docCountBadge");

const attachBtn = document.getElementById("attachBtn");
const fileInput = document.getElementById("fileInput");
const attachmentPreview = document.getElementById("attachmentPreview");
const attachmentThumb = document.getElementById("attachmentThumb");
const attachmentName = document.getElementById("attachmentName");
const removeAttachmentBtn = document.getElementById("removeAttachmentBtn");

// Modal Settings
const settingsModal = document.getElementById("settingsModal");
const openSettingsBtn = document.getElementById("openSettingsBtn");
const ollamaStatusCard = document.getElementById("ollamaStatusCard");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const cancelSettingsBtn = document.getElementById("cancelSettingsBtn");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const customSystemPromptInput = document.getElementById("customSystemPrompt");
const temperatureRange = document.getElementById("temperatureRange");
const tempValueLabel = document.getElementById("tempValueLabel");

// ============================================================
// 1. LỜI CHÀO & KIỂM TRA KẾT NỐI OLLAMA
// ============================================================

function updateGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) greetingTime.textContent = "Good Morning";
    else if (hour < 18) greetingTime.textContent = "Good Afternoon";
    else greetingTime.textContent = "Good Evening";
}

async function checkOllamaHealth() {
    try {
        const res = await fetch("/api/health");
        const data = await res.json();
        if (typeof data.total_documents === "number") {
            docCountBadge.textContent = data.total_documents;
        }
        if (data.connected) {
            statusDot.classList.remove("offline");
            ollamaStatusText.textContent = `Online • ${data.configured_llm}`;

            if (Array.isArray(data.installed_models) && data.installed_models.length > 0) {
                const currentVal = modelSelect.value || data.configured_llm;
                modelSelect.innerHTML = "";
                data.installed_models.forEach((m) => {
                    const opt = document.createElement("option");
                    opt.value = m;
                    opt.textContent = m;
                    if (m === currentVal) opt.selected = true;
                    modelSelect.appendChild(opt);
                });
            }
        } else {
            statusDot.classList.add("offline");
            ollamaStatusText.textContent = "Ollama Offline";
        }
    } catch {
        statusDot.classList.add("offline");
        ollamaStatusText.textContent = "Server Offline";
    }
}

// ============================================================
// 2. QUẢN LÝ PHIÊN CHAT & LỊCH SỬ TỪ DATABASE BACKEND
// ============================================================

async function fetchSessions(query = "") {
    try {
        const res = await fetch(`/api/sessions?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        sessions = data.sessions || [];
        renderHistorySidebar();
        renderFullHistoryView();
    } catch (e) {
        console.error("Failed to load sessions:", e);
    }
}

function getRelativeGroupLabel(isoDateStr) {
    if (!isoDateStr) return "Today";
    const date = new Date(isoDateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return "7 Days Ago";
}

function renderHistorySidebar() {
    historyList.innerHTML = "";
    if (sessions.length === 0) {
        const empty = document.createElement("div");
        empty.className = "history-group-label";
        empty.textContent = "Chưa có lịch sử trò chuyện";
        historyList.appendChild(empty);
        return;
    }

    const grouped = { Today: [], Yesterday: [], "7 Days Ago": [] };
    sessions.forEach((s) => {
        const g = getRelativeGroupLabel(s.updated_at || s.created_at);
        grouped[g].push(s);
    });

    Object.entries(grouped).forEach(([groupName, list]) => {
        if (list.length === 0) return;
        const label = document.createElement("div");
        label.className = "history-group-label";
        label.textContent = groupName;
        historyList.appendChild(label);

        list.forEach((session) => {
            const row = document.createElement("div");
            row.className = `history-item ${session.id === currentSessionId ? "active" : ""}`;

            const titleSpan = document.createElement("span");
            titleSpan.className = "history-item-title";
            titleSpan.textContent = session.title;

            const actions = document.createElement("div");
            actions.className = "history-actions";

            const renameBtn = document.createElement("button");
            renameBtn.type = "button";
            renameBtn.className = "history-action-btn";
            renameBtn.title = "Đổi tên";
            renameBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`;
            renameBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                renameSessionPrompt(session.id, session.title);
            });

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "history-action-btn delete";
            delBtn.title = "Xóa";
            delBtn.textContent = "×";
            delBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                deleteSessionById(session.id);
            });

            actions.appendChild(renameBtn);
            actions.appendChild(delBtn);

            row.appendChild(titleSpan);
            row.appendChild(actions);
            row.addEventListener("click", () => openSession(session.id));
            historyList.appendChild(row);
        });
    });
}

async function openSession(sessionId) {
    switchMainView("home");
    try {
        const res = await fetch(`/api/sessions/${sessionId}`);
        if (!res.ok) return;
        const session = await res.json();
        currentSessionId = session.id;
        renderHistorySidebar();

        const msgs = session.messages || [];
        stageWrapper.classList.add("chat-active");
        chatThread.innerHTML = "";
        msgs.forEach((m) => {
            appendMessageBubble(m.role, m.content, m.citations || []);
        });
        scrollToBottom();
    } catch (e) {
        console.error(e);
    }
}

async function renameSessionPrompt(sessionId, oldTitle) {
    const newTitle = window.prompt("Nhập tên mới cho cuộc trò chuyện:", oldTitle);
    if (!newTitle || !newTitle.trim()) return;
    await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() }),
    });
    await fetchSessions(historySearch.value);
}

async function deleteSessionById(sessionId) {
    await fetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
    if (currentSessionId === sessionId) {
        startNewChat();
    }
    await fetchSessions(historySearch.value);
}

function startNewChat() {
    if (isGenerating && abortController) {
        abortController.abort();
    }
    currentSessionId = null;
    switchMainView("home");
    stageWrapper.classList.remove("chat-active");
    chatThread.innerHTML = "";
    promptInput.value = "";
    clearAttachment();
    renderHistorySidebar();
    promptInput.focus();
}

// ============================================================
// 4. ĐỊNH DẠNG TIN NHẮN CHUẨN (VĂN BẢN MỞ + THẺ 💡 KEY CONCEPTS)
// ============================================================

function formatInlineMarkdown(str) {
    return str
        .replace(
            /!\[([^\]]*)\]\((\/static\/[^\s\)]+)\)/g,
            '<span class="catalog-img-card"><img src="$2" alt="$1" class="catalog-inline-img" loading="lazy"><span class="catalog-img-label">$1</span></span>'
        )
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function renderMarkdownTable(lines) {
    const rows = lines
        .map((l) => l.trim())
        .filter((l) => l.startsWith("|"))
        .map((l) =>
            l
                .replace(/^\|/, "")
                .replace(/\|$/, "")
                .split("|")
                .map((c) => c.trim())
        );
    if (rows.length === 0) return "";
    const header = rows[0];
    const bodyRows = rows.slice(1).filter((r) => !r.every((c) => /^[:\-]+$/.test(c)));
    const thead = `<thead><tr>${header.map((h) => `<th>${formatInlineMarkdown(h)}</th>`).join("")}</tr></thead>`;
    const tbody =
        bodyRows.length > 0
            ? `<tbody>${bodyRows
                  .map(
                      (r) =>
                          `<tr>${r.map((c) => `<td>${formatInlineMarkdown(c)}</td>`).join("")}</tr>`
                  )
                  .join("")}</tbody>`
            : "";
    return `<div class="md-table-wrap"><div class="md-table-toolbar"><span>Bảng dữ liệu (${bodyRows.length} dòng)</span><button type="button" class="export-csv-btn">Tải bảng (.csv / Excel)</button></div><table class="md-table">${thead}${tbody}</table></div>`;
}

function formatMessageHtml(rawText) {
    let textToProcess = rawText || "";
    let thinkingHtml = "";

    // Tách phần <think>...</think> (khi bật nút "Hãy suy nghĩ")
    const thinkMatch = textToProcess.match(/<think>([\s\S]*?)(?:<\/think>|$)/);
    if (thinkMatch) {
        const isClosed = textToProcess.includes("</think>");
        const thinkBody = (thinkMatch[1] || "")
            .trim()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        const openAttr = isClosed ? "" : " open";
        const label = isClosed
            ? "Quá trình suy nghĩ (Bấm để xem)"
            : "Đang suy nghĩ...";
        thinkingHtml = `<details class="thinking-box"${openAttr}><summary>${label}</summary><div class="thinking-body">${thinkBody}</div></details>`;
        textToProcess = textToProcess.replace(/<think>[\s\S]*?(?:<\/think>|$)/, "").trim();
    }

    const escaped = textToProcess
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    // Tách khối code ```...``` trước
    const codeBlocks = [];
    const withPlaceholders = escaped.replace(/```([\s\S]*?)```/g, (_, code) => {
        const token = `__CODE_BLOCK_${codeBlocks.length}__`;
        codeBlocks.push(`<pre><code>${code.trim()}</code></pre>`);
        return token;
    });

    const blocks = withPlaceholders ? withPlaceholders.split(/\n\n+/) : [];
    let htmlOut = thinkingHtml;
    let cardTitle = "";
    let cardItems = [];

    function flushConceptCard() {
        if (!cardTitle && cardItems.length === 0) return;
        const titleHtml = cardTitle
            ? `<div class="ai-concept-title"><span>${formatInlineMarkdown(cardTitle)}</span></div>`
            : "";
        const listHtml =
            cardItems.length > 0
                ? `<ul class="ai-concept-list">${cardItems
                      .map((it) => `<li>${formatInlineMarkdown(it)}</li>`)
                      .join("")}</ul>`
                : "";
        htmlOut += `<div class="ai-concept-card">${titleHtml}${listHtml}</div>`;
        cardTitle = "";
        cardItems = [];
    }

    blocks.forEach((block) => {
        const lines = block.trim().split("\n");
        if (lines.length === 0) return;

        // Kiểm tra nếu block là bảng Markdown (| ... |)
        const tableLines = lines.filter((l) => l.trim().startsWith("|"));
        if (tableLines.length >= 2) {
            flushConceptCard();
            const nonTableBefore = lines.filter((l) => !l.trim().startsWith("|") && l.trim() !== "");
            if (nonTableBefore.length > 0) {
                const formattedHeaders = nonTableBefore
                    .map((ln) => {
                        const cleanH = ln.trim().replace(/^#{1,4}\s+/, "");
                        return /^#{1,4}\s+/.test(ln.trim())
                            ? `<strong>${formatInlineMarkdown(cleanH)}</strong>`
                            : formatInlineMarkdown(ln);
                    })
                    .join("<br>");
                htmlOut += `<p>${formattedHeaders}</p>`;
            }
            htmlOut += renderMarkdownTable(tableLines);
            return;
        }

        // Kiểm tra nếu block có tiêu đề ### hoặc danh sách bullet (- / *)
        const firstLine = lines[0].trim();
        const isHeading = /^#{1,4}\s+/.test(firstLine);
        const bulletLines = lines.filter((l) => /^[\-\*•]\s+/.test(l.trim()));

        if (isHeading || bulletLines.length > 0) {
            if (isHeading) {
                if (cardTitle || cardItems.length > 0) flushConceptCard();
                cardTitle = firstLine.replace(/^#{1,4}\s+/, "");
                lines.slice(1).forEach((l) => {
                    const trimmed = l.trim();
                    if (/^[\-\*•]\s+/.test(trimmed)) {
                        cardItems.push(trimmed.replace(/^[\-\*•]\s+/, ""));
                    } else if (trimmed) {
                        cardItems.push(trimmed);
                    }
                });
            } else {
                lines.forEach((l) => {
                    const trimmed = l.trim();
                    if (/^[\-\*•]\s+/.test(trimmed)) {
                        cardItems.push(trimmed.replace(/^[\-\*•]\s+/, ""));
                    } else if (trimmed) {
                        cardTitle = cardTitle || trimmed;
                    }
                });
            }
        } else {
            flushConceptCard();
            htmlOut += `<p>${formatInlineMarkdown(block.trim()).replace(/\n/g, "<br>")}</p>`;
        }
    });

    flushConceptCard();

    codeBlocks.forEach((cb, idx) => {
        htmlOut = htmlOut.replace(`__CODE_BLOCK_${idx}__`, cb);
    });

    return htmlOut || formatInlineMarkdown(escaped);
}

function appendMessageBubble(role, content, citations = []) {
    const row = document.createElement("div");
    row.className = `msg-row ${role}`;

    if (role === "assistant") {
        // Avatar tròn nền tím với icon lục giác trắng bên trong
        const avatar = document.createElement("div");
        avatar.className = "msg-avatar";
        avatar.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 3L4.5 7.5V16.5L12 21L19.5 16.5V7.5L12 3Z" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"></path>
            </svg>`;
        row.appendChild(avatar);
    }

    const wrap = document.createElement("div");
    wrap.className = "msg-content-wrap";

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML =
        role === "assistant"
            ? formatMessageHtml(content)
            : formatInlineMarkdown(
                  (content || "")
                      .replace(/&/g, "&amp;")
                      .replace(/</g, "&lt;")
                      .replace(/>/g, "&gt;")
              ).replace(/\n/g, "<br>");
    wrap.appendChild(bubble);

    const citationsContainer = document.createElement("div");
    citationsContainer.className = "citations-list";
    wrap.appendChild(citationsContainer);
    renderCitationsInto(citationsContainer, citations);

    const convertBar = document.createElement("div");
    convertBar.className = "drawing-convert-bar";
    if (role === "assistant") {
        wrap.appendChild(convertBar);
        renderDrawingConvertBar(convertBar, content);
    }

    if (role === "assistant") {
        const footer = document.createElement("div");
        footer.className = "msg-footer-actions";

        const copyIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
        const checkIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        const regenIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`;

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "msg-tool-btn";
        copyBtn.title = "Sao chép nội dung";
        copyBtn.setAttribute("aria-label", "Sao chép nội dung");
        copyBtn.innerHTML = copyIconSvg;
        copyBtn.addEventListener("click", () => {
            navigator.clipboard.writeText(bubble.innerText);
            copyBtn.innerHTML = checkIconSvg;
            setTimeout(() => (copyBtn.innerHTML = copyIconSvg), 1500);
        });

        const regenBtn = document.createElement("button");
        regenBtn.type = "button";
        regenBtn.className = "msg-tool-btn";
        regenBtn.title = "Tạo lại câu trả lời";
        regenBtn.setAttribute("aria-label", "Tạo lại câu trả lời");
        regenBtn.innerHTML = regenIconSvg;
        regenBtn.addEventListener("click", () => regenerateLastResponse());

        footer.appendChild(copyBtn);
        footer.appendChild(regenBtn);
        wrap.appendChild(footer);
    }

    row.appendChild(wrap);

    if (role === "user") {
        // Avatar tròn của User nằm bên phải bong bóng tin nhắn
        const userAvatar = document.createElement("div");
        userAvatar.className = "user-msg-avatar";
        userAvatar.innerHTML = `<img src="${USER_AVATAR_URL}" alt="User">`;
        row.appendChild(userAvatar);
    }

    chatThread.appendChild(row);
    scrollToBottom();
    return { bubble, citationsContainer, convertBar };
}

function parseMoneyNumber(txt) {
    const cleaned = String(txt || "").replace(/[^\d.,]/g, "").replace(/,/g, "");
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : 0;
}

function extractDrawingDraftFromMarkdown(rawText) {
    const text = String(rawText || "");
    if (!text.includes("|") || !/Mã hàng|Hạng mục/i.test(text)) return null;
    if (!/Vật tư BOM|Nhân công uốn|TỔNG THANH TOÁN|Đơn giá/i.test(text)) return null;

    const getField = (re) => {
        const m = text.match(re);
        return m ? m[1].replace(/\*+/g, "").trim() : "";
    };
    const customerName = getField(/\*\*KH:\*\*\s*([^|\n]+)/i) || "Khách hàng theo bản vẽ";
    const materialSystem = getField(/\*\*Hệ:\*\*\s*([^|\n]+)/i);
    const drawingDate = getField(/\*\*Ngày:\*\*\s*([^|\n]+)/i);
    const note = getField(/\*\*Ghi chú:\*\*\s*([^|\n]+)/i);

    const lines = text.split(/\r?\n/);
    const items = [];
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("|")) continue;
        const cells = trimmed.split("|").slice(1, -1).map((c) => c.trim());
        if (cells.length < 9) continue;
        const stt = cells[0].replace(/\*+/g, "").trim();
        if (!/^\d+$/.test(stt)) continue;

        const code = cells[2].replace(/\*+/g, "").trim();
        const name = cells[3].replace(/\*+/g, "").trim();
        const uom = cells[4].replace(/\*+/g, "").trim() || "Cái";
        const qty = parseFloat(cells[5].replace(/[^\d.]/g, "")) || 1;
        const dims = cells[6].replace(/\*+/g, "").trim();
        const rawUnitPrice = parseMoneyNumber(cells[7]);
        const lineTotal = parseMoneyNumber(cells[8]);
        const effectiveUnitPrice =
            lineTotal > 0 && qty > 0 ? Math.round(lineTotal / qty) : Math.round(rawUnitPrice);

        if (!name) continue;
        items.push({
            skuMatch: code || `BV-${items.length + 1}`,
            itemCode: code || `BV-${items.length + 1}`,
            productName: name,
            itemName: name,
            uom,
            unit: uom,
            orderQty: qty,
            quantity: qty,
            dimensions: dims,
            unitPrice: effectiveUnitPrice,
            lineTotal: lineTotal || Math.round(qty * effectiveUnitPrice),
            color: materialSystem || "",
        });
    }

    if (items.length === 0) return null;
    return {
        customerName: customerName === "Theo bản vẽ" ? "" : customerName,
        materialSystem,
        poNumber: `BV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`,
        notes: [
            materialSystem ? `Hệ nhôm: ${materialSystem}` : "",
            drawingDate && drawingDate !== "—" ? `Ngày bản vẽ: ${drawingDate}` : "",
            note ? `Ghi chú: ${note}` : "",
        ]
            .filter(Boolean)
            .join(" • "),
        deliveryAddress: "",
        slaDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
        items,
        source: "BOSOL_AI_DRAWING",
    };
}

function renderDrawingConvertBar(container, rawText) {
    if (!container) return;
    container.innerHTML = "";
    const draft = extractDrawingDraftFromMarkdown(rawText);
    if (!draft) return;

    const sendConvert = (target) => {
        const msg = { type: "SAGO_CONVERT_DRAWING", target, payload: draft };
        if (window.parent && window.parent !== window) {
            window.parent.postMessage(msg, "*");
        } else {
            const key = target === "quote" ? "sago_ai_extracted_quote" : "sago_ai_extracted_order";
            try {
                localStorage.setItem(key, JSON.stringify(draft));
            } catch {}
            window.open(
                target === "quote" ? "/crm/quotes/create?fromAi=1" : "/orders/create?fromAi=1",
                "_blank"
            );
        }
    };

    const label = document.createElement("span");
    label.className = "convert-bar-label";
    label.textContent = `Đã tách ${draft.items.length} hạng mục:`;

    const orderBtn = document.createElement("button");
    orderBtn.type = "button";
    orderBtn.className = "convert-bar-btn convert-order";
    orderBtn.textContent = "Chuyển thành Đơn hàng";
    orderBtn.addEventListener("click", () => sendConvert("order"));

    const quoteBtn = document.createElement("button");
    quoteBtn.type = "button";
    quoteBtn.className = "convert-bar-btn convert-quote";
    quoteBtn.textContent = "Chuyển thành Báo giá";
    quoteBtn.addEventListener("click", () => sendConvert("quote"));

    container.appendChild(label);
    container.appendChild(orderBtn);
    container.appendChild(quoteBtn);
}

function renderCitationsInto(container, citations) {
    container.innerHTML = "";
    if (!Array.isArray(citations) || citations.length === 0) return;

    const seen = new Set();
    citations.forEach((cit) => {
        const key = `${cit.filename}-${cit.page}`;
        if (seen.has(key)) return;
        seen.add(key);

        const pill = document.createElement("span");
        pill.className = "citation-pill";
        pill.title = "Bấm để xem chi tiết trang tài liệu / bản vẽ gốc";
        const cleanTier = (cit.tier_label || "")
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
            .trim();
        const tierPrefix = cleanTier ? `${cleanTier} • ` : "";
        pill.textContent = `${tierPrefix}${cit.filename} • Trang ${cit.page}`;
        pill.addEventListener("click", () => openCitationDetailModal(cit));
        container.appendChild(pill);
    });
}

function scrollToBottom() {
    chatThread.scrollTop = chatThread.scrollHeight;
}

// ============================================================
// 5. ĐÍNH KÈM FILE / ẢNH (UPLOAD & INDEX TRỰC TIẾP)
// ============================================================

async function handleFileSelected(file) {
    if (!file) return;
    attachmentPreview.hidden = false;
    attachmentThumb.hidden = true;
    attachmentName.textContent = `Đang xử lý ${file.name}...`;

    const formData = new FormData();
    formData.append("file", file);

    try {
        const res = await fetch("/api/docs/upload", {
            method: "POST",
            body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.detail || "Lỗi tải file");
        }

        pendingAttachment = {
            filename: file.name,
            doc_id: data.document.id,
            is_image: data.is_image,
            base64_image: data.base64_image || "",
            extracted_preview: data.extracted_preview || "",
        };

        if (data.is_image && data.base64_image) {
            attachmentThumb.src = `data:image/png;base64,${data.base64_image}`;
            attachmentThumb.hidden = false;
            if (
                data.document &&
                data.document.confidence_tier === "HIGH" &&
                Array.isArray(data.visual_matches) &&
                data.visual_matches.length > 0
            ) {
                const topM = data.visual_matches[0];
                attachmentName.textContent = `${file.name} (Xác thực cao: ${topM.code} • ${topM.brand})`;
            } else {
                attachmentName.textContent = `${file.name} (Sẵn sàng: OCR + Vision AI + Đối chiếu 25 Catalogue)`;
            }
        } else {
            attachmentName.textContent = `${file.name} (${data.document.page_count} trang • Đã nạp RAG)`;
        }

        checkOllamaHealth();
    } catch (err) {
        attachmentName.textContent = `Lỗi: ${err.message}`;
    }
}

function clearAttachment() {
    pendingAttachment = null;
    fileInput.value = "";
    attachmentPreview.hidden = true;
    attachmentThumb.hidden = true;
    attachmentName.textContent = "";
}

// ============================================================
// 6. GỬI CÂU HỎI, NHẬN STREAMING & NÚT STOP / REGENERATE
// ============================================================

function setGeneratingState(generating) {
    isGenerating = generating;
    if (generating) {
        sendBtn.classList.add("stop-mode");
        sendBtn.title = "Dừng trả lời (Stop)";
        sendIcon.innerHTML = `<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"></rect>`;
    } else {
        sendBtn.classList.remove("stop-mode");
        sendBtn.title = "Gửi câu hỏi (Enter)";
        sendIcon.innerHTML = `
            <line x1="6" y1="10" x2="6" y2="14"></line>
            <line x1="10" y1="6" x2="10" y2="18"></line>
            <line x1="14" y1="8" x2="14" y2="16"></line>
            <line x1="18" y1="10" x2="18" y2="14"></line>
        `;
    }
}

async function sendMessage(overridePrompt = null, isRegenerate = false) {
    if (isGenerating) {
        if (abortController) abortController.abort();
        return;
    }

    const rawText = overridePrompt !== null ? overridePrompt : promptInput.value.trim();
    if (!rawText && !pendingAttachment) return;

    // Nếu đang hiển thị hội thoại mẫu ban đầu (chưa có currentSessionId), xóa mẫu trước khi gửi câu thật
    if (!currentSessionId && !isRegenerate) {
        chatThread.innerHTML = "";
    }

    const finalPrompt = rawText || `Hãy đọc và phân tích chi tiết file đính kèm: ${pendingAttachment.filename}`;
    promptInput.value = "";

    const attachmentsMeta = [];
    const base64Images = [];
    let attachedTextContext = "";

    if (pendingAttachment && !isRegenerate) {
        attachmentsMeta.push({
            filename: pendingAttachment.filename,
            doc_id: pendingAttachment.doc_id,
        });
        if (pendingAttachment.base64_image) {
            base64Images.push(pendingAttachment.base64_image);
        }
        if (pendingAttachment.extracted_preview) {
            attachedTextContext = pendingAttachment.extracted_preview;
        }
        clearAttachment();
    }

    stageWrapper.classList.add("chat-active");

    if (!isRegenerate) {
        const displayUserMsg =
            attachmentsMeta.length > 0
                ? `[Đính kèm: ${attachmentsMeta[0].filename}]\n${finalPrompt}`
                : finalPrompt;
        appendMessageBubble("user", displayUserMsg);
    }

    const { bubble: aiBubble, citationsContainer, convertBar } = appendMessageBubble("assistant", "Đang suy nghĩ...");
    let aiAccumulated = "";

    abortController = new AbortController();
    setGeneratingState(true);

    try {
        const res = await fetch("/api/chat/stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: abortController.signal,
            body: JSON.stringify({
                session_id: currentSessionId,
                prompt: finalPrompt,
                model: modelSelect.value,
                mode: activeMode,
                system_prompt: customSystemPrompt,
                temperature: customTemperature,
                attachments: attachmentsMeta,
                base64_images: base64Images,
                attached_text_context: attachedTextContext,
                regenerate: isRegenerate,
            }),
        });

        if (!res.ok || !res.body) {
            throw new Error(`HTTP ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const parts = buffer.split("\n\n");
            buffer = parts.pop() || "";

            for (const part of parts) {
                if (!part.startsWith("data: ")) continue;
                const payload = part.slice(6).trim();
                if (payload === "[DONE]") break;

                const parsed = JSON.parse(payload);
                if (parsed.session_id) {
                    currentSessionId = parsed.session_id;
                }
                if (parsed.citations) {
                    renderCitationsInto(citationsContainer, parsed.citations);
                }
                if (parsed.error) {
                    aiAccumulated = parsed.error;
                } else if (parsed.content) {
                    aiAccumulated += parsed.content;
                }
                aiBubble.innerHTML = formatMessageHtml(aiAccumulated || "...");
                scrollToBottom();
            }
        }
    } catch (err) {
        if (err.name === "AbortError") {
            aiAccumulated += "\n\n*[Đã dừng sinh câu trả lời]*";
            aiBubble.innerHTML = formatMessageHtml(aiAccumulated);
        } else {
            aiBubble.innerHTML = formatMessageHtml(
                `Không thể kết nối tới Ollama Server (${err.message}).`
            );
        }
    } finally {
        setGeneratingState(false);
        abortController = null;
        if (convertBar && aiAccumulated) {
            renderDrawingConvertBar(convertBar, aiAccumulated);
        }
        await fetchSessions(historySearch.value);
        promptInput.focus();
    }
}

async function regenerateLastResponse() {
    if (!currentSessionId || isGenerating) return;
    const res = await fetch(`/api/sessions/${currentSessionId}`);
    if (!res.ok) return;
    const sess = await res.json();
    const userMsgs = (sess.messages || []).filter((m) => m.role === "user");
    if (userMsgs.length === 0) return;

    const lastUserPrompt = userMsgs[userMsgs.length - 1].content;
    const assistantRows = chatThread.querySelectorAll(".msg-row.assistant");
    if (assistantRows.length > 0) {
        assistantRows[assistantRows.length - 1].remove();
    }
    await sendMessage(lastUserPrompt, true);
}

// ============================================================
// 7. CHUYỂN ĐỔI CÁC MÀN HÌNH: HOME, EXPLORE, LIBRARY, HISTORY
// ============================================================

function switchMainView(viewName) {
    document.querySelectorAll(".nav-item").forEach((n) => {
        n.classList.toggle("active", n.getAttribute("data-nav") === viewName);
    });

    stageWrapper.style.display = viewName === "home" ? "flex" : "none";
    exploreView.hidden = viewName !== "explore";
    libraryView.hidden = viewName !== "library";
    historyView.hidden = viewName !== "history";

    if (viewName === "explore") renderExploreTemplates();
    if (viewName === "library") loadLibraryDocuments();
    if (viewName === "history") renderFullHistoryView();
}

function renderExploreTemplates() {
    const grid = document.getElementById("templateGrid");
    grid.innerHTML = "";
    PROMPT_TEMPLATES.forEach((tpl) => {
        const card = document.createElement("div");
        card.className = "template-card";
        card.innerHTML = `
            <span class="template-badge">${tpl.badge}</span>
            <h3>${tpl.title}</h3>
            <p>${tpl.desc}</p>
        `;
        card.addEventListener("click", () => {
            setActiveModeChip(tpl.mode);
            switchMainView("home");
            promptInput.value = tpl.prompt;
            promptInput.focus();
        });
        grid.appendChild(card);
    });
}

let activeDocTierFilter = "all";

async function loadLibraryDocuments() {
    const container = document.getElementById("docListContainer");
    const statsText = document.getElementById("libraryStatsText");
    container.innerHTML = "<p>Đang tải danh sách tài liệu...</p>";

    try {
        const res = await fetch("/api/docs");
        const data = await res.json();
        docCountBadge.textContent = data.total_documents || 0;
        statsText.textContent = `Đang lưu trữ ${data.total_documents} tài liệu (${data.total_chunks} đoạn Vector Chunks) • Phân tầng 3 cấp độ`;

        const allDocs = data.documents || [];
        const docs =
            activeDocTierFilter === "all"
                ? allDocs
                : allDocs.filter((d) => (d.data_tier || "catalog") === activeDocTierFilter);

        if (docs.length === 0) {
            container.innerHTML = `
                <div class="doc-item-card">
                    <div class="doc-meta">
                        <h4>Chưa có tài liệu nào thuộc cấp độ này</h4>
                        <p>Bạn có thể bấm "+ Tải lên Tài liệu / Catalog" ở góc phải hoặc chọn cấp độ khác.</p>
                    </div>
                </div>`;
            return;
        }

        container.innerHTML = "";
        docs.forEach((doc) => {
            const card = document.createElement("div");
            card.className = "doc-item-card";
            const sizeKb = Math.max(1, Math.round((doc.file_size || 0) / 1024));
            const tierBadge = doc.tier_label
                ? `<span class="doc-tier-badge">${doc.tier_label}</span>`
                : "";
            card.innerHTML = `
                <div class="doc-meta">
                    <h4>${doc.filename}${tierBadge}</h4>
                    <p>Nguồn: ${doc.source_folder} • ${doc.page_count} trang • ${doc.chunk_count} vector chunks • ${sizeKb} KB</p>
                </div>
                <div class="doc-actions">
                    <button type="button" class="btn-secondary view-doc-btn">Mở / Tải file</button>
                    <button type="button" class="btn-secondary ask-doc-btn">Hỏi về file này</button>
                    <button type="button" class="btn-secondary del-doc-btn">Xóa</button>
                </div>
            `;
            card.querySelector(".view-doc-btn").addEventListener("click", () => {
                window.open(`/api/docs/view/${encodeURIComponent(doc.id)}`, "_blank");
            });
            card.querySelector(".ask-doc-btn").addEventListener("click", () => {
                setActiveModeChip("research");
                switchMainView("home");
                promptInput.value = `Dựa trên tài liệu "${doc.filename}", hãy cho tôi biết: `;
                promptInput.focus();
            });
            card.querySelector(".del-doc-btn").addEventListener("click", async () => {
                await fetch(`/api/docs/${doc.id}`, { method: "DELETE" });
                loadLibraryDocuments();
            });
            container.appendChild(card);
        });
    } catch (e) {
        container.innerHTML = `<p>Lỗi tải danh sách tài liệu: ${e.message}</p>`;
    }
}

function renderFullHistoryView() {
    const container = document.getElementById("fullHistoryList");
    if (!container) return;
    container.innerHTML = "";

    if (sessions.length === 0) {
        container.innerHTML = `<p style="color:#64748b;">Chưa có phiên hội thoại nào.</p>`;
        return;
    }

    sessions.forEach((s) => {
        const card = document.createElement("div");
        card.className = "doc-item-card";
        card.innerHTML = `
            <div class="doc-meta">
                <h4>${s.title}</h4>
                <p>Model: ${s.model} • Cập nhật: ${s.updated_at}</p>
            </div>
            <div class="doc-actions">
                <button type="button" class="btn-secondary open-sess-btn">Mở lại</button>
                <button type="button" class="btn-secondary del-sess-btn">Xóa</button>
            </div>
        `;
        card.querySelector(".open-sess-btn").addEventListener("click", () => openSession(s.id));
        card.querySelector(".del-sess-btn").addEventListener("click", () => deleteSessionById(s.id));
        container.appendChild(card);
    });
}

const LEVEL_SHORT_LABELS = {
    fast: "Mức 1: Nhanh",
    auto: "Hãy suy nghĩ",
    default: "Hãy suy nghĩ",
    research: "Mức 3: Tra cứu sâu",
    reasoning: "Mức 4: Chuyên gia",
    vision: "Đọc ảnh",
};

function setActiveModeChip(mode) {
    activeMode = mode || "auto";
    const levelToggleBtn = document.getElementById("levelToggleBtn");
    const currentLevelLabel = document.getElementById("currentLevelLabel");
    if (currentLevelLabel) {
        currentLevelLabel.textContent = LEVEL_SHORT_LABELS[activeMode] || "Hãy suy nghĩ";
    }
    if (levelToggleBtn) {
        levelToggleBtn.classList.toggle("active", activeMode !== "auto" && activeMode !== "default");
    }
    document.querySelectorAll(".level-option[data-mode]").forEach((opt) => {
        opt.classList.toggle("active", opt.getAttribute("data-mode") === activeMode);
    });
}

// ============================================================
// 8. GẮN SỰ KIỆN TƯƠNG TÁC & PHÍM TẮT
// ============================================================

attachBtn.addEventListener("click", () => fileInput.click());
document.getElementById("libraryUploadBtn").addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async (e) => {
    if (e.target.files && e.target.files[0]) {
        await handleFileSelected(e.target.files[0]);
        if (!libraryView.hidden) {
            loadLibraryDocuments();
        }
    }
});
removeAttachmentBtn.addEventListener("click", clearAttachment);

composerCard.addEventListener("dragover", (e) => {
    e.preventDefault();
    composerCard.classList.add("drag-over");
});
composerCard.addEventListener("dragleave", () => {
    composerCard.classList.remove("drag-over");
});
composerCard.addEventListener("drop", (e) => {
    e.preventDefault();
    composerCard.classList.remove("drag-over");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileSelected(e.dataTransfer.files[0]);
    }
});

promptInput.addEventListener("paste", (e) => {
    const items = e.clipboardData?.items || [];
    for (const item of items) {
        if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) handleFileSelected(file);
        }
    }
});

document.getElementById("syncKbBtn").addEventListener("click", async () => {
    const btn = document.getElementById("syncKbBtn");
    btn.textContent = "Đang quét & nạp Vector...";
    btn.disabled = true;
    try {
        await fetch("/api/docs/sync", { method: "POST" });
        await loadLibraryDocuments();
    } finally {
        btn.textContent = "Đồng bộ thư mục training/knowledge_base";
        btn.disabled = false;
    }
});

const levelToggleBtn = document.getElementById("levelToggleBtn");
const levelPopover = document.getElementById("levelPopover");
if (levelToggleBtn && levelPopover) {
    levelToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        levelPopover.hidden = !levelPopover.hidden;
    });
    document.querySelectorAll(".level-option[data-mode]").forEach((opt) => {
        opt.addEventListener("click", (e) => {
            e.stopPropagation();
            const mode = opt.getAttribute("data-mode") || "auto";
            setActiveModeChip(mode);
            levelPopover.hidden = true;
        });
    });
    document.addEventListener("click", () => {
        levelPopover.hidden = true;
    });
}

document.querySelectorAll(".tier-filter-btn[data-tier]").forEach((btn) => {
    btn.addEventListener("click", () => {
        activeDocTierFilter = btn.getAttribute("data-tier") || "all";
        document.querySelectorAll(".tier-filter-btn[data-tier]").forEach((b) => {
            b.classList.toggle("active", b === btn);
        });
        loadLibraryDocuments();
    });
});

document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", (e) => {
        e.preventDefault();
        switchMainView(item.getAttribute("data-nav"));
    });
});

newChatBtn.addEventListener("click", startNewChat);
sendBtn.addEventListener("click", () => sendMessage());
promptInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        promptInput.style.height = "24px";
        sendMessage();
    }
});
promptInput.addEventListener("input", () => {
    promptInput.style.height = "24px";
    promptInput.style.height = `${Math.min(promptInput.scrollHeight, 140)}px`;
});

const voiceBtn = document.getElementById("voiceBtn");
if (voiceBtn) {
    let recognition = null;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
        recognition = new SpeechRec();
        recognition.lang = "vi-VN";
        recognition.interimResults = false;
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            promptInput.value = (promptInput.value ? promptInput.value + " " : "") + transcript;
            promptInput.dispatchEvent(new Event("input"));
            promptInput.focus();
        };
        recognition.onend = () => voiceBtn.classList.remove("recording");
        recognition.onerror = () => voiceBtn.classList.remove("recording");
    }
    voiceBtn.addEventListener("click", () => {
        if (!recognition) {
            alert("Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói.");
            return;
        }
        if (voiceBtn.classList.contains("recording")) {
            recognition.stop();
        } else {
            voiceBtn.classList.add("recording");
            recognition.start();
        }
    });
}
historySearch.addEventListener("input", (e) => fetchSessions(e.target.value));

window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        historySearch.focus();
    }
});

// Modal Settings & Lightbox / Document Page Preview Modal
const previewModal = document.getElementById("previewModal");
const previewModalTitle = document.getElementById("previewModalTitle");
const previewModalBody = document.getElementById("previewModalBody");
const previewOpenRawLink = document.getElementById("previewOpenRawLink");
const closePreviewBtn = document.getElementById("closePreviewBtn");
const closePreviewFooterBtn = document.getElementById("closePreviewFooterBtn");

function closePreviewModal() {
    if (previewModal) previewModal.hidden = true;
}
if (closePreviewBtn) closePreviewBtn.addEventListener("click", closePreviewModal);
if (closePreviewFooterBtn) closePreviewFooterBtn.addEventListener("click", closePreviewModal);
if (previewModal) {
    previewModal.addEventListener("click", (e) => {
        if (e.target === previewModal) closePreviewModal();
    });
}

function openImageLightbox(src, label) {
    if (!previewModal) return;
    previewModalTitle.textContent = label || "Chi tiết hình ảnh mặt cắt / Bản vẽ";
    previewModalBody.innerHTML = `
        <div class="lightbox-full-wrap">
            <img src="${src}" alt="${label || "Mặt cắt"}" class="lightbox-full-img">
            <p style="color:#475569;font-weight:600;">${label || ""}</p>
        </div>
    `;
    if (previewOpenRawLink) {
        previewOpenRawLink.href = src;
        previewOpenRawLink.textContent = "Mở / Tải ảnh gốc";
        previewOpenRawLink.hidden = false;
    }
    previewModal.hidden = false;
}

async function openCitationDetailModal(cit) {
    if (!previewModal || !cit) return;
    previewModalTitle.textContent = `${cit.filename} — Trang ${cit.page}`;
    previewModalBody.innerHTML = "<p>Đang tải nội dung trang tài liệu...</p>";
    if (previewOpenRawLink) previewOpenRawLink.hidden = true;
    previewModal.hidden = false;

    try {
        const res = await fetch(
            `/api/docs/page-detail?filename=${encodeURIComponent(cit.filename)}&page=${encodeURIComponent(cit.page)}`
        );
        const data = await res.json();
        previewModalBody.innerHTML = formatMessageHtml(data.content || cit.preview || "");
        if (previewOpenRawLink && (data.doc_id || cit.doc_id)) {
            const did = data.doc_id || cit.doc_id;
            const hashPage = data.is_pdf ? `#page=${cit.page}` : "";
            previewOpenRawLink.href = `/api/docs/view/${encodeURIComponent(did)}${hashPage}`;
            previewOpenRawLink.textContent = data.is_pdf
                ? `Mở PDF gốc (Trang ${cit.page})`
                : "Tải file Catalogue gốc";
            previewOpenRawLink.hidden = false;
        }
    } catch (e) {
        previewModalBody.innerHTML = `<p>Không thể tải chi tiết trang: ${e.message}</p>`;
    }
}

function exportTableElementToCsv(tableEl) {
    if (!tableEl) return;
    const rows = Array.from(tableEl.querySelectorAll("tr"));
    const csvLines = rows.map((tr) => {
        const cells = Array.from(tr.querySelectorAll("th, td"));
        return cells
            .map((cell) => {
                const img = cell.querySelector("img");
                const rawText = cell.innerText.trim() || (img ? img.alt : "");
                const escaped = rawText.replace(/"/g, '""');
                return `"${escaped}"`;
            })
            .join(",");
    });
    const csvContent = "\uFEFF" + csvLines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bang_du_lieu_bosol_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

document.addEventListener("click", (e) => {
    const imgEl = e.target.closest(".catalog-inline-img");
    if (imgEl) {
        e.stopPropagation();
        openImageLightbox(imgEl.getAttribute("src"), imgEl.getAttribute("alt"));
        return;
    }
    const csvBtn = e.target.closest(".export-csv-btn");
    if (csvBtn) {
        e.stopPropagation();
        const wrap = csvBtn.closest(".md-table-wrap");
        const table = wrap ? wrap.querySelector("table.md-table") : null;
        if (table) exportTableElementToCsv(table);
    }
});

function openSettingsModal() {
    customSystemPromptInput.value = customSystemPrompt;
    temperatureRange.value = customTemperature;
    tempValueLabel.textContent = customTemperature;
    settingsModal.hidden = false;
}
function closeSettingsModal() {
    settingsModal.hidden = true;
}

openSettingsBtn.addEventListener("click", openSettingsModal);
ollamaStatusCard.addEventListener("click", openSettingsModal);
closeSettingsBtn.addEventListener("click", closeSettingsModal);
cancelSettingsBtn.addEventListener("click", closeSettingsModal);
temperatureRange.addEventListener("input", (e) => {
    tempValueLabel.textContent = e.target.value;
});
saveSettingsBtn.addEventListener("click", () => {
    customSystemPrompt = customSystemPromptInput.value.trim();
    customTemperature = parseFloat(temperatureRange.value);
    localStorage.setItem("bosol_sys_prompt", customSystemPrompt);
    localStorage.setItem("bosol_temp", String(customTemperature));
    closeSettingsModal();
});

modelSelect.addEventListener("change", () => {
    ollamaStatusText.textContent = `Online • ${modelSelect.value}`;
});

// 9. Render Quả cầu 3D Glass khi ở màn hình New Chat trống
const orbContainer = document.getElementById("orbContainer");
const orbVideo = document.getElementById("orbVideo");
const orbCanvas = document.getElementById("orbCanvas");

if (orbContainer && orbVideo && orbCanvas) {
    const ctx = orbCanvas.getContext("2d", { willReadFrequently: true });
    const CW = orbCanvas.width;
    const CH = orbCanvas.height;
    const half = CW / 2;
    const totalPixels = CW * CH;
    const radialWeightLUT = new Float32Array(totalPixels);
    const outerFadeLUT = new Float32Array(totalPixels);

    for (let y = 0; y < CH; y++) {
        for (let x = 0; x < CW; x++) {
            const idx = y * CW + x;
            const dist = Math.hypot(x - half, y - half) / half;
            radialWeightLUT[idx] = Math.min(1, Math.max(0, (dist - 0.56) / 0.14));
            outerFadeLUT[idx] = Math.min(1, Math.max(0, (0.96 - dist) / 0.06));
        }
    }

    function renderOrbFrame() {
        if (!stageWrapper.classList.contains("chat-active") && orbVideo.readyState >= 2) {
            const vw = orbVideo.videoWidth;
            const vh = orbVideo.videoHeight;
            if (vw > 0 && vh > 0) {
                const cropSize = Math.min(vw, vh) * 0.76;
                const sx = (vw - cropSize) / 2;
                const sy = (vh - cropSize) / 2;
                ctx.clearRect(0, 0, CW, CH);
                ctx.drawImage(orbVideo, sx, sy, cropSize, cropSize, 0, 0, CW, CH);
                const frame = ctx.getImageData(0, 0, CW, CH);
                const data = frame.data;
                const bgIdx = (4 * CW + 4) * 4;
                const bgR = data[bgIdx];
                const bgG = data[bgIdx + 1];
                const bgB = data[bgIdx + 2];

                for (let i = 0; i < totalPixels; i++) {
                    const rw = radialWeightLUT[i];
                    if (rw <= 0) continue;
                    const p = i * 4;
                    const dr = data[p] - bgR;
                    const dg = data[p + 1] - bgG;
                    const db = data[p + 2] - bgB;
                    const colorDiff = Math.sqrt(dr * dr + dg * dg + db * db);
                    const alphaBg = Math.min(1, Math.max(0, (colorDiff - 5.0) / 14.0));
                    const alpha = ((1.0 - rw) + rw * alphaBg) * outerFadeLUT[i];
                    data[p + 3] = (alpha * 255) | 0;
                }
                ctx.putImageData(frame, 0, 0);
            }
        }
        requestAnimationFrame(renderOrbFrame);
    }

    orbVideo.muted = true;
    orbVideo.autoplay = true;
    orbVideo.play().catch(() => {});
    requestAnimationFrame(renderOrbFrame);
}

// Khởi chạy ứng dụng ở trạng thái màn hình chào trống (không có hội thoại mẫu, ẩn ô đính kèm)
startNewChat();
updateGreeting();
checkOllamaHealth();
fetchSessions();

