// ==========================================
// COGNIFYAI - TICKETS.JS
// Ticket loading, creation, deletion and filtering
// ==========================================


// ==========================================
// 1. LOAD TICKETS
// ==========================================

async function loadTickets() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load tickets.");
        }

        allTickets = data.tickets || [];

        updateDashboardStats();
        applyFilters();
        renderAllTickets();
        updateAnalytics();

        if (currentTicketId !== null) {
            const updatedTicket = allTickets.find(
                ticket => String(ticket.id) === String(currentTicketId)
            );

            if (updatedTicket) {
                updateTicketModalContent(updatedTicket);
                await loadWorkflowHistory(currentTicketId);
            }
        }

    } catch (error) {
        console.error("Ticket loading error:", error);

        showToast(
            "Unable to load tickets. Please check the backend server.",
            "error"
        );
    }
}


// ==========================================
// 2. DASHBOARD STATISTICS
// ==========================================

function updateDashboardStats() {

    const total = allTickets.length;

    const open = allTickets.filter(
        ticket => ticket.status === "Open"
    ).length;

    const inProgress = allTickets.filter(
        ticket => ticket.status === "In Progress"
    ).length;

    const escalated = allTickets.filter(
        ticket => ticket.escalation_status === "Escalated"
    ).length;

    const negative = allTickets.filter(
        ticket => (ticket.sentiment || "Neutral") === "Negative"
    ).length;

    const highUrgency = allTickets.filter(
        ticket => (ticket.urgency || "Low") === "High"
    ).length;

    setText("totalTickets", total);
    setText("openTickets", open);
    setText("inProgressTickets", inProgress);
    setText("escalatedTickets", escalated);
    setText("negativeSentimentTickets", negative);
    setText("highUrgencyTickets", highUrgency);
}


// ==========================================
// 3. TICKET TABLE RENDERING
// ==========================================

function renderTicketRows(tickets, tableBodyId) {

    const tableBody = document.getElementById(tableBodyId);

    if (!tableBody) return;

    if (tickets.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="10">No tickets found.</td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = tickets.map(ticket => `
        <tr>

            <td>#${escapeHTML(ticket.id)}</td>

            <td>${escapeHTML(ticket.customer_name)}</td>

            <td>${escapeHTML(ticket.subject)}</td>

            <td>${escapeHTML(ticket.category)}</td>

            <td>
                <span class="priority-badge ${String(ticket.priority || "").toLowerCase()}">
                    ${escapeHTML(ticket.priority || "Medium")}
                </span>
            </td>

            <td>${escapeHTML(ticket.sentiment || "Neutral")}</td>

            <td>${escapeHTML(ticket.urgency || "Low")}</td>

            <td>
                <span class="status-badge ${String(ticket.status || "").toLowerCase().replace(/\s+/g, "-")}">
                    ${escapeHTML(ticket.status || "Open")}
                </span>
            </td>

            <td>${escapeHTML(ticket.assigned_team || "General Support")}</td>

            <td class="ticket-actions">

                <button
                    class="view-button"
                    data-ticket-id="${escapeHTML(ticket.id)}"
                    type="button">
                    View
                </button>

                <button
                    class="delete-button"
                    data-delete-ticket-id="${escapeHTML(ticket.id)}"
                    type="button">
                    Delete
                </button>

            </td>

        </tr>
    `).join("");
}


function renderTickets(tickets) {
    renderTicketRows(tickets, "ticketsTableBody");
}


function renderAllTickets() {
    renderTicketRows(allTickets, "allTicketsTableBody");
}


// ==========================================
// 4. CUSTOM DELETE MODAL AND TOAST
// ==========================================

function ensureDeleteUI() {

    if (!document.getElementById("toastContainer")) {

        const toastContainer = document.createElement("div");

        toastContainer.id = "toastContainer";
        toastContainer.className = "toast-container";

        document.body.appendChild(toastContainer);
    }

    if (!document.getElementById("deleteConfirmModal")) {

        const overlay = document.createElement("div");

        overlay.id = "deleteConfirmModal";
        overlay.className = "modal-overlay";

        overlay.innerHTML = `
            <div class="modal delete-confirm-modal">

                <div class="delete-warning-icon">!</div>

                <h2>Delete Support Ticket?</h2>

                <p>
                    Are you sure you want to delete
                    <span
                        class="delete-ticket-number"
                        id="deleteTicketNumber">
                    </span>?

                    This action cannot be undone.
                </p>

                <div class="delete-confirm-actions">

                    <button
                        type="button"
                        class="cancel-delete-button"
                        id="cancelDeleteButton">
                        Cancel
                    </button>

                    <button
                        type="button"
                        class="confirm-delete-button"
                        id="confirmDeleteButton">
                        Delete Ticket
                    </button>

                </div>

            </div>
        `;

        document.body.appendChild(overlay);

        document.getElementById("cancelDeleteButton")
            .addEventListener("click", function() {
                closeDeleteConfirmation(false);
            });

        overlay.addEventListener("click", function(event) {
            if (event.target === overlay) {
                closeDeleteConfirmation(false);
            }
        });

        document.getElementById("confirmDeleteButton")
            .addEventListener("click", function() {
                closeDeleteConfirmation(true);
            });
    }
}


// ==========================================
// 5. DELETE CONFIRMATION
// ==========================================

function showDeleteConfirmation(ticketId) {

    ensureDeleteUI();

    const modal = document.getElementById("deleteConfirmModal");
    const ticketNumber = document.getElementById("deleteTicketNumber");
    const confirmButton = document.getElementById("confirmDeleteButton");

    ticketNumber.textContent = `Ticket #${ticketId}`;

    confirmButton.disabled = false;
    confirmButton.textContent = "Delete Ticket";

    modal.classList.add("active");
    document.body.classList.add("modal-open");

    return new Promise(resolve => {
        deleteConfirmationResolver = resolve;
    });
}


function closeDeleteConfirmation(confirmed) {

    const modal = document.getElementById("deleteConfirmModal");

    if (modal) {
        modal.classList.remove("active");
    }

    document.body.classList.remove("modal-open");

    if (deleteConfirmationResolver) {

        const resolve = deleteConfirmationResolver;

        deleteConfirmationResolver = null;

        resolve(confirmed);
    }
}


// ==========================================
// 6. TOAST NOTIFICATIONS
// ==========================================

function showToast(message, type = "success") {

    ensureDeleteUI();

    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");

    toast.className =
        `toast-message ${type === "error" ? "error" : ""}`;

    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3500);
}


// ==========================================
// 7. DELETE SUPPORT TICKET
// ==========================================

async function deleteTicket(ticketId) {

    const confirmed = await showDeleteConfirmation(ticketId);

    if (!confirmed) return;

    const confirmButton = document.getElementById("confirmDeleteButton");

    try {

        if (confirmButton) {
            confirmButton.disabled = true;
            confirmButton.textContent = "Deleting...";
        }

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(ticketId)}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to delete ticket.");
        }

        if (String(currentTicketId) === String(ticketId)) {
            closeTicketDetailsModal();
        }

        await loadTickets();

        showToast(
            `Ticket #${ticketId} deleted successfully!`,
            "success"
        );

    } catch (error) {

        console.error("Delete ticket error:", error);

        showToast(
            error.message || "Unable to delete ticket.",
            "error"
        );

    } finally {

        if (confirmButton) {
            confirmButton.disabled = false;
            confirmButton.textContent = "Delete Ticket";
        }
    }
}


// ==========================================
// 8. SEARCH AND FILTERS
// ==========================================

function applyFilters() {

    const search = (
        document.getElementById("searchInput")?.value || ""
    ).toLowerCase().trim();

    const status = document.getElementById("statusFilter")?.value || "";
    const priority = document.getElementById("priorityFilter")?.value || "";
    const category = document.getElementById("categoryFilter")?.value || "";

    const filteredTickets = allTickets.filter(ticket => {

        const searchableText = [
            ticket.id,
            ticket.customer_name,
            ticket.email,
            ticket.subject,
            ticket.description,
            ticket.category,
            ticket.priority,
            ticket.status,
            ticket.assigned_team,
            ticket.sentiment,
            ticket.urgency
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);
        const matchesStatus = !status || ticket.status === status;
        const matchesPriority = !priority || ticket.priority === priority;
        const matchesCategory = !category || ticket.category === category;

        return (
            matchesSearch &&
            matchesStatus &&
            matchesPriority &&
            matchesCategory
        );
    });

    renderTickets(filteredTickets);
}


// ==========================================
// 9. CREATE TICKET
// ==========================================

async function createTicket(event) {

    event.preventDefault();

    const form = document.getElementById("createTicketForm");
    const submitButton = form?.querySelector('button[type="submit"]');

    if (submitButton?.disabled) return;

    const customerName = document.getElementById("customerName").value.trim();
    const email = document.getElementById("customerEmail").value.trim();
    const subject = document.getElementById("ticketSubject").value.trim();
    const description = document.getElementById("ticketDescription").value.trim();

    if (!customerName || !email || !subject || !description) {
        showToast("Please fill in all fields.", "error");
        return;
    }

    const ticketData = {
        customer_name: customerName,
        email: email,
        subject: subject,
        description: description
    };

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Creating Ticket...";
    }

    try {

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(ticketData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Ticket creation failed.");
        }

        form.reset();

        closeCreateModal();

        await loadTickets();

        showToast("Ticket created successfully!", "success");

    } catch (error) {

        console.error("Create ticket error:", error);

        showToast(
            error.message || "Unable to create ticket.",
            "error"
        );

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Create Ticket";
        }
    }
}