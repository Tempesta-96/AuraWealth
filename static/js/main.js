const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const chatBox = document.getElementById("chatBox");
const statusBadge = document.getElementById("statusBadge");
const conversationList = document.getElementById("conversationList");
const newChatBtn = document.getElementById("newChatBtn");
let activeConversationId = window.ACTIVE_CONVERSATION_ID;

function setStatus(text) { statusBadge.textContent = text; }
function addMessage(text, type) {
    const div = document.createElement("div");
    div.className = `message ${type}`;
    div.textContent = text;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return div;
}
function clearChat() { chatBox.innerHTML = ""; }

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

chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = messageInput.value.trim();
    if (!message) return;
    addMessage(message, "user");
    messageInput.value = "";
    chatForm.querySelector("button").disabled = true;
    setStatus("Queued");
    try {
        const response = await fetch("/api/chat", {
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

conversationList?.addEventListener("click", (event) => {
    const btn = event.target.closest(".conversation-btn");
    if (btn) loadConversation(btn.dataset.conversationId);
});

newChatBtn?.addEventListener("click", async () => {
    const response = await fetch("/api/conversations", { method: "POST" });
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

loadConversation(activeConversationId);
