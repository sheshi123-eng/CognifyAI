// ==========================================
// COGNIFYAI - APP.JS
// Application initialization and event listeners
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    ensureDeleteUI();

    loadTickets();


    // --------------------------------------
    // Navigation
    // --------------------------------------

    document.querySelectorAll(".nav-link").forEach(link => {

        link.addEventListener("click", function(event) {

            event.preventDefault();

            navigateToPage(this.dataset.page);

        });
    });


    // --------------------------------------
    // Create ticket modal
    // --------------------------------------

    document.getElementById("openCreateModal")
        ?.addEventListener("click", openCreateModal);

    document.getElementById("openCreateModalTickets")
        ?.addEventListener("click", openCreateModal);

    document.getElementById("closeCreateModal")
        ?.addEventListener("click", closeCreateModal);

    document.getElementById("cancelCreateModal")
        ?.addEventListener("click", closeCreateModal);


    // --------------------------------------
    // Create ticket form
    // --------------------------------------

    document.getElementById("createTicketForm")
        ?.addEventListener("submit", createTicket);


    // --------------------------------------
    // Search
    // --------------------------------------

    document.getElementById("searchInput")
        ?.addEventListener("input", applyFilters);


    // --------------------------------------
    // Filters
    // --------------------------------------

    document.getElementById("statusFilter")
        ?.addEventListener("change", applyFilters);

    document.getElementById("priorityFilter")
        ?.addEventListener("change", applyFilters);

    document.getElementById("categoryFilter")
        ?.addEventListener("change", applyFilters);


    // --------------------------------------
    // Refresh buttons
    // --------------------------------------

    document.getElementById("refreshTickets")
        ?.addEventListener("click", loadTickets);

    document.getElementById("refreshAllTickets")
        ?.addEventListener("click", loadTickets);

    document.getElementById("refreshAnalytics")
        ?.addEventListener("click", loadTickets);


    // --------------------------------------
    // View and Delete ticket buttons
    // --------------------------------------

    document.addEventListener("click", function(event) {

        const deleteButton = event.target.closest(
            "[data-delete-ticket-id]"
        );

        if (deleteButton) {

            deleteTicket(deleteButton.dataset.deleteTicketId);

            return;
        }

        const viewButton = event.target.closest(
            ".view-button[data-ticket-id]"
        );

        if (viewButton) {

            viewTicket(viewButton.dataset.ticketId);

        }

    });


    // --------------------------------------
    // Ticket details modal
    // --------------------------------------

    document.getElementById("closeTicketDetailsModal")
        ?.addEventListener("click", closeTicketDetailsModal);

    document.getElementById("updateTicketStatus")
        ?.addEventListener("click", updateTicketStatus);


    // --------------------------------------
    // Agent Assist
    // --------------------------------------

    document.getElementById("generateRecommendationButton")
        ?.addEventListener("click", generateRecommendation);


    // --------------------------------------
    // Close create modal when clicking outside
    // --------------------------------------

    document.getElementById("createTicketModal")
        ?.addEventListener("click", function(event) {

            if (event.target === this) {
                closeCreateModal();
            }
        });


    // --------------------------------------
    // Close ticket details modal when clicking outside
    // --------------------------------------

    document.getElementById("ticketDetailsModal")
        ?.addEventListener("click", function(event) {

            if (event.target === this) {
                closeTicketDetailsModal();
            }
        });


    // --------------------------------------
    // CHAT: New conversation
    // --------------------------------------

    document.getElementById("newChatConversationButton")
        ?.addEventListener("click", openNewChatConversationModal);

    document.getElementById("closeNewChatConversationModal")
        ?.addEventListener("click", closeNewChatConversationModal);

    document.getElementById("cancelNewChatConversation")
        ?.addEventListener("click", closeNewChatConversationModal);

    document.getElementById("newChatConversationForm")
        ?.addEventListener("submit", createChatConversation);


    // --------------------------------------
    // CHAT: Conversation selection
    // --------------------------------------

    document.getElementById("chatConversationList")
        ?.addEventListener("click", function(event) {

            const conversationButton = event.target.closest(
                "[data-chat-conversation-id]"
            );

            if (!conversationButton) return;

            openChatConversation(
                conversationButton.dataset.chatConversationId
            );
        });


    // --------------------------------------
    // CHAT: Send message
    // --------------------------------------

    document.getElementById("chatMessageForm")
        ?.addEventListener("submit", sendChatMessage);


    // --------------------------------------
    // CHAT: Create ticket from chat
    // --------------------------------------

    document.getElementById("createTicketFromChatButton")
        ?.addEventListener("click", createTicketFromChat);


    // --------------------------------------
    // CHAT: Close modal when clicking outside
    // --------------------------------------

    document.getElementById("chatNewConversationModal")
        ?.addEventListener("click", function(event) {

            if (event.target === this) {
                closeNewChatConversationModal();
            }
        });


    // --------------------------------------
    // Escape key
    // --------------------------------------

    document.addEventListener("keydown", function(event) {

        if (event.key === "Escape") {

            closeTicketDetailsModal();

            closeCreateModal();

            closeNewChatConversationModal();

            const deleteModal = document.getElementById(
                "deleteConfirmModal"
            );

            if (deleteModal?.classList.contains("active")) {
                closeDeleteConfirmation(false);
            }
        }
    });

});