// ==========================================
// COGNIFYAI - CHAT.JS
// Customer conversations and chat operations
// ==========================================


// ==========================================
// 1. LOAD CONVERSATIONS
// ==========================================

async function loadChatConversations() {

    const list = document.getElementById("chatConversationList");

    if (list) {
        list.innerHTML = `
            <div class="chat-list-empty">
                Loading conversations...
            </div>
        `;
    }

    try {

        const response = await fetch(CHAT_API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load conversations."
            );
        }

        chatConversations = data.conversations || [];

        renderChatConversationList();

        if (activeConversationId !== null) {

            const stillExists = chatConversations.some(
                conversation =>
                    String(conversation.id) === String(activeConversationId)
            );

            if (stillExists) {
                await openChatConversation(activeConversationId, false);
            } else {
                activeConversationId = null;
                activeConversation = null;
                showChatEmptyState();
            }
        }

    } catch (error) {

        console.error("Chat conversation loading error:", error);

        if (list) {
            list.innerHTML = `
                <div class="chat-list-empty">
                    ${escapeHTML(error.message)}
                </div>
            `;
        }

        showToast("Unable to load chat conversations.", "error");
    }
}


// ==========================================
// 2. RENDER CONVERSATION LIST
// ==========================================

function renderChatConversationList() {

    const list = document.getElementById("chatConversationList");

    if (!list) return;

    if (!chatConversations || chatConversations.length === 0) {

        list.innerHTML = `
            <div class="chat-list-empty">
                <p>No conversations yet.</p>
                <span>Start a new conversation.</span>
            </div>
        `;

        return;
    }

    list.innerHTML = chatConversations.map(conversation => {

        const isActive =
            String(conversation.id) === String(activeConversationId);

        const status = conversation.status || "Open";

        const preview =
            conversation.last_message ||
            conversation.last_message_text ||
            "No messages yet";

        const customerName = conversation.customer_name || "Customer";

        const timestamp = formatChatDate(
            conversation.updated_at || conversation.created_at
        );

        return `
            <button
                type="button"
                class="chat-conversation-item ${isActive ? "active" : ""}"
                data-chat-conversation-id="${escapeHTML(conversation.id)}"
                title="${escapeHTML(customerName)}">

                <div class="chat-conversation-avatar">
                    ${escapeHTML(customerName.charAt(0).toUpperCase())}
                </div>

                <div class="chat-conversation-details">

                    <div class="chat-conversation-item-top">

                        <strong>
                            ${escapeHTML(customerName)}
                        </strong>

                        <span class="chat-conversation-date">
                            ${escapeHTML(timestamp)}
                        </span>

                    </div>

                    <p class="chat-conversation-preview"
                       title="${escapeHTML(preview)}">
                        ${escapeHTML(preview)}
                    </p>

                    <div class="chat-conversation-item-bottom">

                        <span class="chat-status-badge ${escapeHTML(status.toLowerCase().replace(/\s+/g, "-"))}">
                            ${escapeHTML(status)}
                        </span>

                        ${conversation.ticket_id ? `
                            <span class="chat-ticket-reference">
                                Ticket #${escapeHTML(conversation.ticket_id)}
                            </span>
                        ` : ""}

                    </div>

                </div>

            </button>
        `;

    }).join("");
}


// ==========================================
// 3. CREATE CONVERSATION
// ==========================================

async function createChatConversation(event) {

    if (event) {
        event.preventDefault();
    }

    const nameInput = document.getElementById("newChatCustomerName");
    const emailInput = document.getElementById("newChatCustomerEmail");

    if (!nameInput) {
        showToast("Chat form is not available in the page.", "error");
        return;
    }

    const customerName = nameInput.value.trim();
    const email = emailInput?.value.trim() || "";

    if (!customerName) {
        showToast("Please enter the customer name.", "error");
        nameInput.focus();
        return;
    }

    const submitButton = document.querySelector(
        "#newChatConversationForm button[type='submit']"
    );

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Creating...";
    }

    try {

        const response = await fetch(CHAT_API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                customer_name: customerName,
                email: email || null
            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to create conversation."
            );
        }

        const conversation =
            data.conversation ||
            data.data?.conversation ||
            data;

        const conversationId =
            conversation.id ||
            data.conversation_id;

        if (!conversationId) {
            throw new Error("Conversation ID was not returned by the server.");
        }

        closeNewChatConversationModal();

        document.getElementById("newChatConversationForm")?.reset();

        await loadChatConversations();

        await openChatConversation(conversationId);

        showToast("New conversation created.", "success");

    } catch (error) {

        console.error("Create chat conversation error:", error);

        showToast(error.message, "error");

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Create Conversation";
        }
    }
}


// ==========================================
// 4. OPEN CONVERSATION
// ==========================================

async function openChatConversation(conversationId, refreshList = true) {

    activeConversationId = conversationId;

    renderChatConversationList();

    const emptyState = document.getElementById("chatEmptyState");
    const activePanel = document.getElementById("chatActivePanel");

    if (emptyState) {
        emptyState.hidden = true;
    }

    if (activePanel) {
        activePanel.hidden = false;
    }

    const messagesContainer = document.getElementById("chatMessages");

    if (messagesContainer) {
        messagesContainer.innerHTML = `
            <div class="chat-loading">
                Loading conversation...
            </div>
        `;
    }

    try {

        const response = await fetch(
            `${CHAT_API_URL}/${encodeURIComponent(conversationId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to open conversation."
            );
        }

        if (String(activeConversationId) !== String(conversationId)) {
            return;
        }

        activeConversation =
            data.conversation ||
            data.data?.conversation ||
            data;

        activeChatMessages =
            data.messages ||
            data.conversation?.messages ||
            data.data?.messages ||
            [];

        renderChatMessages();

        updateChatHeader();

        if (refreshList) {
            await loadChatConversationsWithoutOpening();
        }

    } catch (error) {

        console.error("Open conversation error:", error);

        if (messagesContainer) {
            messagesContainer.innerHTML = `
                <div class="chat-loading">
                    ${escapeHTML(error.message)}
                </div>
            `;
        }

        showToast("Unable to open this conversation.", "error");
    }
}


// ==========================================
// 5. REFRESH LIST WITHOUT REOPENING
// ==========================================

async function loadChatConversationsWithoutOpening() {

    try {

        const response = await fetch(CHAT_API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            return;
        }

        chatConversations = data.conversations || [];

        renderChatConversationList();

    } catch (error) {

        console.error("Chat list refresh error:", error);
    }
}


// ==========================================
// 6. RENDER MESSAGES
// ==========================================

function renderChatMessages() {

    const container = document.getElementById("chatMessages");

    if (!container) return;

    if (!activeChatMessages || activeChatMessages.length === 0) {

        container.innerHTML = `
            <div class="chat-empty-messages">
                <p>No messages yet.</p>
                <span>Send a message to begin this conversation.</span>
            </div>
        `;

        return;
    }

    container.innerHTML = activeChatMessages.map(message => {

        const sender = String(message.sender || "Assistant").toLowerCase();

        const isCustomer =
            sender === "customer" ||
            sender === "user";

        const messageClass = isCustomer ? "customer" : "assistant";

        const senderLabel = isCustomer ? "Customer" : "Support Assistant";

        return `
            <div class="chat-message ${messageClass}">

                <div class="chat-message-content">

                    <div class="chat-message-sender">
                        ${senderLabel}
                    </div>

                    <div class="chat-message-bubble">
                        ${escapeHTML(message.message || "")}
                    </div>

                    <div class="chat-message-time">
                        ${escapeHTML(formatChatDate(message.created_at))}
                    </div>

                </div>

            </div>
        `;

    }).join("");

    container.scrollTop = container.scrollHeight;
}


// ==========================================
// 7. UPDATE CONVERSATION HEADER
// ==========================================

function updateChatHeader() {

    if (!activeConversation) return;

    const customerName =
        activeConversation.customer_name || "Customer";

    const status =
        activeConversation.status || "Open";

    setText("chatCustomerName", customerName);
    setText("chatConversationStatus", status);

    const ticketInfo = document.getElementById("chatTicketInfo");

    if (ticketInfo) {

        if (activeConversation.ticket_id) {

            ticketInfo.hidden = false;

            ticketInfo.textContent =
                `Linked Ticket #${activeConversation.ticket_id}`;

        } else {

            ticketInfo.hidden = true;
            ticketInfo.textContent = "";
        }
    }

    const createTicketButton = document.getElementById(
        "createTicketFromChatButton"
    );

    if (createTicketButton) {

        const hasTicket = Boolean(activeConversation.ticket_id);

        createTicketButton.hidden = hasTicket;

        createTicketButton.disabled =
            hasTicket ||
            ["Ticket Created", "Resolved", "Closed"].includes(status);
    }

    const messageInput = document.getElementById("chatMessageInput");
    const sendButton = document.getElementById("sendChatMessageButton");

    const conversationClosed =
        ["Ticket Created", "Resolved", "Closed"].includes(status);

    if (messageInput) {
        messageInput.disabled = conversationClosed;
        messageInput.placeholder = conversationClosed
            ? "This conversation is no longer accepting messages."
            : "Type your message...";
    }

    if (sendButton) {
        sendButton.disabled = conversationClosed;
    }
}


// ==========================================
// 8. SEND MESSAGE
// ==========================================

async function sendChatMessage(event) {

    event.preventDefault();

    if (activeConversationId === null) {
        showToast("Please open a conversation first.", "error");
        return;
    }

    const input = document.getElementById("chatMessageInput");
    const sendButton = document.getElementById("sendChatMessageButton");

    if (!input) return;

    const message = input.value.trim();

    if (!message) {
        return;
    }

    if (sendButton?.disabled) {
        return;
    }

    const conversationId = activeConversationId;

    if (sendButton) {
        sendButton.disabled = true;
        sendButton.textContent = "Sending...";
    }

    try {

        const response = await fetch(
            `${CHAT_API_URL}/${encodeURIComponent(conversationId)}/messages`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to send message."
            );
        }

        input.value = "";

        await openChatConversation(conversationId);

        await loadChatConversationsWithoutOpening();

    } catch (error) {

        console.error("Send chat message error:", error);

        showToast(error.message, "error");

    } finally {

        if (sendButton) {
            sendButton.disabled = false;
            sendButton.textContent = "Send";
        }

        if (input && !input.disabled) {
            input.focus();
        }

        updateChatHeader();
    }
}


// ==========================================
// 9. CREATE TICKET FROM CONVERSATION
// ==========================================

async function createTicketFromChat() {

    if (activeConversationId === null) {
        showToast("Please open a conversation first.", "error");
        return;
    }

    if (activeConversation?.ticket_id) {
        showToast("A ticket is already linked to this conversation.", "info");
        return;
    }

    const button = document.getElementById(
        "createTicketFromChatButton"
    );

    const conversationId = activeConversationId;

    if (button) {
        button.disabled = true;
        button.textContent = "Creating Ticket...";
    }

    try {

        const response = await fetch(
            `${CHAT_API_URL}/${encodeURIComponent(conversationId)}/ticket`,
            {
                method: "POST"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to create ticket from conversation."
            );
        }

        const ticket =
            data.ticket ||
            data.data?.ticket ||
            null;

        const ticketId =
            ticket?.id ||
            data.ticket_id ||
            data.conversation?.ticket_id;

        await loadTickets();

        await loadChatConversations();

        await openChatConversation(conversationId, false);

        showToast(
            ticketId
                ? `Ticket #${ticketId} created from conversation.`
                : "Ticket created from conversation.",
            "success"
        );

    } catch (error) {

        console.error("Create ticket from chat error:", error);

        showToast(error.message, "error");

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = "Create Support Ticket";
        }

        updateChatHeader();
    }
}


// ==========================================
// 10. EMPTY STATE
// ==========================================

function showChatEmptyState() {

    const emptyState = document.getElementById("chatEmptyState");
    const activePanel = document.getElementById("chatActivePanel");

    if (emptyState) {
        emptyState.hidden = false;
    }

    if (activePanel) {
        activePanel.hidden = true;
    }

    activeConversationId = null;
    activeConversation = null;
    activeChatMessages = [];

    renderChatConversationList();
}


// ==========================================
// 11. NEW CONVERSATION MODAL
// ==========================================

function openNewChatConversationModal() {

    const modal = document.getElementById(
        "chatNewConversationModal"
    );

    if (!modal) {
        showToast("New conversation form is missing from the HTML.", "error");
        return;
    }

    modal.classList.add("active");
    document.body.classList.add("modal-open");

    document.getElementById("newChatCustomerName")?.focus();
}


function closeNewChatConversationModal() {

    const modal = document.getElementById(
        "chatNewConversationModal"
    );

    if (modal) {
        modal.classList.remove("active");
    }

    document.body.classList.remove("modal-open");
}


// ==========================================
// 12. CHAT DATE FORMAT
// ==========================================

function formatChatDate(value) {

    if (!value) {
        return "";
    }

    const date = new Date(
        String(value).replace(" ", "T") +
        (String(value).endsWith("Z") ? "" : "Z")
    );

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}