// ==========================================
// COGNIFYAI - CORE.JS
// Shared configuration and global variables
// ==========================================

const API_URL = "/api/tickets";
const CHAT_API_URL = "/api/chat/conversations";

let allTickets = [];

let categoryChart = null;
let priorityChart = null;
let statusChart = null;
let escalationChart = null;
let sentimentChart = null;
let urgencyChart = null;

let currentTicketId = null;
let deleteConfirmationResolver = null;

// Chat state
let activeConversationId = null;
let chatConversations = [];
let activeConversation = null;
let activeChatMessages = [];


// ==========================================
// SHARED HELPER FUNCTIONS
// ==========================================

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value ?? "";
    }
}


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}