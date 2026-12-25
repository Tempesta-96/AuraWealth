const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatBox = document.getElementById("chatBox");
const statusBadge = document.getElementById("statusBadge");
const conversationList = document.getElementById("conversationList");
const newChatBtn = document.getElementById("newChatBtn");
const modelRuntime = document.getElementById("modelRuntime");
const genaiStatus = document.getElementById("genaiStatus");
let activeConversationId = window.ACTIVE_CONVERSATION_ID;
let recreatedChart = null;
let tableChartInstance = null;
let recognition = null;

function setStatus(text) { statusBadge.textContent = text; }
function setGenAIStatus(text) { if (genaiStatus) genaiStatus.textContent = text; }
function addMessage(text, type) {
    const div = document.createElement("div");
    div.className = `message ${type}`;
    div.textContent = text;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return div;
}
function clearChat() { chatBox.innerHTML = ""; }
function pretty(obj) { return JSON.stringify(obj, null, 2); }

async function loadConversation(conversationId) {
    const response = await fetch(`/api/conversations/${conversationId}/messages`);
    const data = await response.json();
    activeConversationId = data.conversation_id;
    clearChat();
    if (data.messages.length === 0) {
        addMessage("Hello, I am Aura Wealth Assistant. I remember this logged-in user's conversation history.", "assistant");
    } else {
        data.messages.forEach(m => addMessage(m.content, m.role));
    }
}

async function pollJob(jobId) {
    setStatus("Running");
    const timer = setInterval(async () => {
        try {
            const response = await fetch(`/api/jobs/${jobId}`);
            const data = await response.json();
            if (data.status === "completed") {
                clearInterval(timer);
                addMessage(data.response, "assistant");
                const trace = document.getElementById('agentTrace');
                if (trace) trace.textContent = pretty({confidence: data.confidence, fallback: data.fallback, citations: data.citations, trajectory: data.trace});
                setStatus("Ready");
                chatForm.querySelector("button").disabled = false;
            } else if (data.status === "failed") {
                clearInterval(timer);
                addMessage(data.error || "Generation failed.", "error");
                setStatus("Failed");
                chatForm.querySelector("button").disabled = false;
            } else {
                setStatus(data.status);
            }
        } catch (err) {
            clearInterval(timer);
            addMessage("Unable to fetch job status.", "error");
            setStatus("Error");
            chatForm.querySelector("button").disabled = false;
        }
    }, 1200);
}

async function pollGenAIJob(jobId, outputEl, onComplete) {
    setGenAIStatus("Running");
    outputEl.textContent = "Queued...";
    const timer = setInterval(async () => {
        try {
            const response = await fetch(`/api/genai/jobs/${jobId}`);
            const data = await response.json();
            if (data.status === "completed") {
                clearInterval(timer);
                outputEl.textContent = pretty(data.result);
                setGenAIStatus("Ready");
                if (onComplete) onComplete(data.result);
            } else if (data.status === "failed") {
                clearInterval(timer);
                outputEl.textContent = data.error || "Task failed.";
                setGenAIStatus("Failed");
            } else {
                outputEl.textContent = `Status: ${data.status}`;
            }
        } catch (err) {
            clearInterval(timer);
            outputEl.textContent = "Unable to fetch GenAI job status.";
            setGenAIStatus("Error");
        }
    }, 1200);
}

chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = messageInput.value.trim();
    if (!message) return;
    addMessage(message, "user");
    messageInput.value = "";
    chatForm.querySelector("button").disabled = true;
    setStatus("Queued");
    try {
        const response = await csrfFetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message, conversation_id: activeConversationId })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Request failed.");
        activeConversationId = data.conversation_id;
        pollJob(data.job_id);
    } catch (err) {
        addMessage(err.message, "error");
        setStatus("Error");
        chatForm.querySelector("button").disabled = false;
    }
});

document.querySelectorAll('.prompt-chips [data-question]').forEach(button => {
    button.addEventListener('click', () => {
        if (chatForm.querySelector('button').disabled) return;
        messageInput.value = button.dataset.question;
        messageInput.focus();
        chatForm.requestSubmit();
    });
});

conversationList?.addEventListener("click", (event) => {
    const btn = event.target.closest(".conversation-btn");
    if (btn) loadConversation(btn.dataset.conversationId);
});

newChatBtn?.addEventListener("click", async () => {
    const response = await csrfFetch("/api/conversations", { method: "POST" });
    const data = await response.json();
    activeConversationId = data.conversation_id;
    const btn = document.createElement("button");
    btn.className = "conversation-btn";
    btn.dataset.conversationId = data.conversation_id;
    btn.textContent = data.title;
    conversationList.prepend(btn);
    clearChat();
    addMessage("New chat started. What would you like to explore?", "assistant");
});

async function loadModelInfo() {
    if (!modelRuntime) return;
    try {
        const response = await fetch("/api/model");
        const data = await response.json();
        modelRuntime.textContent = `${data.async_backend}; ${data.runtime}`;
    } catch (err) {
        modelRuntime.textContent = "Model info unavailable";
    }
}

function wireTabs() {
    document.querySelectorAll(".tab").forEach(tab => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
            document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
            tab.classList.add("active");
            document.getElementById(tab.dataset.tab).classList.add("active");
        });
    });
}

function wireUploadForm(formId, endpoint, fileResultId, onComplete) {
    const form = document.getElementById(formId);
    const output = document.getElementById(fileResultId);
    form?.addEventListener("submit", async (event) => {
        event.preventDefault();
        output.textContent = "Submitting...";
        const formData = new FormData(form);
        if (formId === "audioForm") {
            formData.set("many_speakers", form.querySelector("[name='many_speakers']").checked ? "true" : "false");
        }
        try {
            const response = await csrfFetch(endpoint, { method: "POST", body: formData });
            const data = await response.json();
            if (!response.ok) {
                output.textContent = pretty(data);
                return;
            }
            pollGenAIJob(data.job_id, output, onComplete);
        } catch (err) {
            output.textContent = err.message;
        }
    });
}

function renderTable(result) {
    const target = document.getElementById("tableOutput");
    if (!target || !result || !result.records) return;
    const columns = result.columns_list || Object.keys(result.records[0] || {});
    const table = document.createElement('table');
    const head = document.createElement('thead'); const header = document.createElement('tr');
    columns.forEach(column => { const th = document.createElement('th'); th.textContent = column; header.append(th); });
    head.append(header); table.append(head);
    const body = document.createElement('tbody');
    result.records.forEach(row => { const tr = document.createElement('tr'); columns.forEach(column => { const td = document.createElement('td'); td.textContent = row[column] ?? ''; tr.append(td); }); body.append(tr); });
    table.append(body); target.replaceChildren(table);
    if (result.chart?.datasets?.length && typeof Chart !== 'undefined') {
        document.getElementById('tableChartWrap').hidden = false;
        if (tableChartInstance) tableChartInstance.destroy();
        tableChartInstance = new Chart(document.getElementById('tableChart'), {type: 'line', data: {labels: result.chart.labels, datasets: result.chart.datasets}, options: {responsive: true, maintainAspectRatio: false}});
    }
}

function renderChart(result) {
    const canvas = document.getElementById("recreatedChart");
    if (!canvas || !result || !result.labels || !result.datasets || typeof Chart === 'undefined') return;
    if (recreatedChart) recreatedChart.destroy();
    recreatedChart = new Chart(canvas, {
        type: result.chart_type || "line",
        data: { labels: result.labels, datasets: result.datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom" } },
            scales: { y: { beginAtZero: false } }
        }
    });
}

function wireVoiceReply() {
    const btn = document.getElementById("voiceReplyBtn");
    const textArea = document.getElementById("voiceText");
    const output = document.getElementById("voiceResult");
    const audio = document.getElementById("voiceAudio");
    btn?.addEventListener("click", async () => {
        output.textContent = "Submitting...";
        const response = await csrfFetch("/api/genai/voice-reply", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: textArea.value })
        });
        const data = await response.json();
        pollGenAIJob(data.job_id, output, (result) => {
            if (result.audio_url) {
                audio.src = result.audio_url;
                audio.hidden = false;
                audio.play().catch(() => {});
            } else if ("speechSynthesis" in window) {
                speechSynthesis.speak(new SpeechSynthesisUtterance(result.text));
            }
        });
    });
}

function wireLiveVoice() {
    const startBtn = document.getElementById("startLiveVoiceBtn");
    const stopBtn = document.getElementById("stopLiveVoiceBtn");
    const transcriptEl = document.getElementById("liveVoiceTranscript");
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        transcriptEl.textContent = "Live voice is not supported in this browser. Use Chrome or upload audio instead.";
        return;
    }
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-SG";
    recognition.onresult = (event) => {
        let text = "";
        for (let i = event.resultIndex; i < event.results.length; i++) text += event.results[i][0].transcript;
        transcriptEl.textContent = text;
    };
    recognition.onend = () => { startBtn.disabled = false; stopBtn.disabled = true; };
    startBtn.onclick = () => { recognition.start(); startBtn.disabled = true; stopBtn.disabled = false; };
    stopBtn.onclick = () => {
        recognition.stop();
        startBtn.disabled = false;
        stopBtn.disabled = true;
        const finalText = transcriptEl.textContent.trim();
        if (finalText && finalText !== "Live transcript will appear here.") {
            messageInput.value = finalText;
            chatForm.dispatchEvent(new Event("submit"));
        }
    };
}

wireTabs();
wireUploadForm("imageForm", "/api/genai/image", "imageResult");
wireUploadForm("audioForm", "/api/genai/audio", "audioResult");
wireUploadForm("tableForm", "/api/genai/table", "tableResult", renderTable);
wireUploadForm("syntheticForm", "/api/genai/synthetic-table", "syntheticResult");
wireUploadForm("chartForm", "/api/genai/chart", "chartResult", renderChart);
wireUploadForm("unsupportedForm", "/api/genai/unsupported", "unsupportedResult");
wireVoiceReply();
wireLiveVoice();
loadConversation(activeConversationId);
loadModelInfo();
