// ==========================================
// COGNIFYAI - TICKET-DETAILS.JS
// Ticket details, workflow and Agent Assist
// ==========================================


// ==========================================
// 1. RESET AGENT ASSIST RECOMMENDATION
// ==========================================

function resetRecommendation() {

    const placeholder = document.getElementById(
        "recommendationPlaceholder"
    );

    const content = document.getElementById(
        "recommendationContent"
    );

    const button = document.getElementById(
        "generateRecommendationButton"
    );

    if (placeholder) {
        placeholder.hidden = false;
        placeholder.textContent =
            "Generate support recommendations to discover the next best action for this ticket.";
    }

    if (content) {
        content.hidden = true;
    }

    setText("recommendedAction", "");
    setText("resolutionApproach", "");
    setText("escalationRecommendation", "");
    setText("recommendationMessage", "");
    setText("knowledgeBaseTitle", "");
    setText("knowledgeBaseGuidance", "");
    setText("knowledgeBaseSource", "");

    if (button) {
        button.disabled = false;
        button.textContent = "✦ Generate Agent Assist Recommendations";
    }
}


// ==========================================
// 2. TICKET DETAILS MODAL
// ==========================================

async function viewTicket(ticketId) {

    const modal = document.getElementById("ticketDetailsModal");

    if (!modal) {
        console.error("Ticket details modal not found.");
        return;
    }

    currentTicketId = ticketId;

    resetRecommendation();

    modal.classList.add("active");
    document.body.classList.add("modal-open");

    setText("detailTicketTitle", "Loading ticket...");
    setText("detailTicketId", `Ticket #${ticketId}`);

    setText("detailCustomerName", "Loading...");
    setText("detailCustomerEmail", "Loading...");
    setText("detailSubject", "Loading...");
    setText("detailDescription", "Loading ticket information...");
    setText("detailAISummary", "Loading ticket information...");

    setText("detailCategory", "-");
    setText("detailPriority", "-");
    setText("detailAssignedTeam", "-");
    setText("detailEscalation", "-");

    setText("detailSentiment", "-");
    setText("detailUrgency", "-");
    setText("detailConfidence", "-");

    setText("workflowHistoryContainer", "Loading workflow history...");
    setText("statusUpdateMessage", "");

    const updateButton = document.getElementById("updateTicketStatus");

    if (updateButton) {
        updateButton.disabled = true;
        updateButton.textContent = "Loading...";
    }

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(ticketId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to fetch ticket details.");
        }

        const ticket = data.ticket;

        if (!ticket) {
            throw new Error("Ticket information was not returned.");
        }

        if (String(currentTicketId) !== String(ticketId)) {
            return;
        }

        updateTicketModalContent(ticket);

        await loadWorkflowHistory(ticketId);

    } catch (error) {

        console.error("View ticket error:", error);

        if (String(currentTicketId) === String(ticketId)) {

            setText("detailTicketTitle", "Unable to load ticket");
            setText("detailDescription", error.message);
            setText("detailAISummary", "Ticket information could not be loaded.");

            showStatusMessage(error.message, "error");
        }

    } finally {

        if (
            String(currentTicketId) === String(ticketId) &&
            updateButton
        ) {
            updateButton.disabled = false;
            updateButton.textContent = "Update Status";
        }
    }
}


// ==========================================
// 3. POPULATE TICKET DETAILS
// ==========================================

function updateTicketModalContent(ticket) {

    setText("detailTicketTitle", ticket.subject || "Ticket Details");
    setText("detailTicketId", `Ticket #${ticket.id}`);

    setText("detailCustomerName", ticket.customer_name || "Not provided");
    setText("detailCustomerEmail", ticket.email || "Not provided");

    setText("detailSubject", ticket.subject || "Not provided");

    setText(
        "detailDescription",
        ticket.description || "No description available."
    );

    setText(
        "detailAISummary",
        ticket.ai_summary || "Ticket summary is not available for this ticket."
    );

    setText("detailCategory", ticket.category || "General");
    setText("detailPriority", ticket.priority || "Medium");
    setText("detailAssignedTeam", ticket.assigned_team || "General Support");
    setText("detailEscalation", ticket.escalation_status || "Normal");

    setText("detailSentiment", ticket.sentiment || "Neutral");
    setText("detailUrgency", ticket.urgency || "Low");

    const confidence = ticket.confidence;

    setText(
        "detailConfidence",
        confidence !== null && confidence !== undefined
            ? `${confidence}/100`
            : "Not available"
    );

    const statusBadge = document.getElementById("detailStatusBadge");

    if (statusBadge) {

        statusBadge.textContent = ticket.status || "Open";

        statusBadge.className =
            "status-badge " +
            String(ticket.status || "Open")
                .toLowerCase()
                .replace(/\s+/g, "-");
    }

    const statusSelect = document.getElementById("detailStatusSelect");

    if (statusSelect) {
        statusSelect.value = ticket.status || "Open";
    }

    setText("statusUpdateMessage", "");

    const updateButton = document.getElementById("updateTicketStatus");

    if (updateButton) {
        updateButton.disabled = false;
        updateButton.textContent = "Update Status";
    }
}


// ==========================================
// 4. WORKFLOW HISTORY
// ==========================================

async function loadWorkflowHistory(ticketId) {

    const container = document.getElementById(
        "workflowHistoryContainer"
    );

    if (!container) return;

    container.innerHTML = `
        <p class="workflow-history-empty">
            Loading workflow history...
        </p>
    `;

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(ticketId)}/history`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load workflow history."
            );
        }

        if (String(currentTicketId) !== String(ticketId)) {
            return;
        }

        renderWorkflowHistory(data.history || []);

    } catch (error) {

        console.error("Workflow history error:", error);

        if (String(currentTicketId) === String(ticketId)) {

            container.innerHTML = `
                <p class="workflow-history-empty">
                    ${escapeHTML(error.message)}
                </p>
            `;
        }
    }
}


// ==========================================
// 5. RENDER WORKFLOW HISTORY
// ==========================================

function renderWorkflowHistory(history) {

    const container = document.getElementById(
        "workflowHistoryContainer"
    );

    if (!container) return;

    if (!history || history.length === 0) {

        container.innerHTML = `
            <p class="workflow-history-empty">
                No workflow events recorded for this ticket.
            </p>
        `;

        return;
    }

    container.innerHTML = `
        <div class="workflow-timeline">

            ${history.map(event => {

                const eventType = String(
                    event.event_type || "WORKFLOW_EVENT"
                ).replace(/_/g, " ");

                const description = event.event_description || "No description available.";
                const actor = event.actor || "System";
                const timestamp = formatWorkflowDate(event.created_at);

                const hasValueChange =
                    event.old_value !== null &&
                    event.old_value !== undefined &&
                    event.new_value !== null &&
                    event.new_value !== undefined;

                return `
                    <div class="workflow-event">

                        <div class="workflow-event-marker"></div>

                        <div class="workflow-event-content">

                            <div class="workflow-event-header">

                                <strong>
                                    ${escapeHTML(eventType)}
                                </strong>

                                <span class="workflow-event-time">
                                    ${escapeHTML(timestamp)}
                                </span>

                            </div>

                            <p class="workflow-event-description">
                                ${escapeHTML(description)}
                            </p>

                            <div class="workflow-event-meta">
                                <span>
                                    Actor: ${escapeHTML(actor)}
                                </span>
                            </div>

                            ${hasValueChange ? `
                                <div class="workflow-event-change">
                                    ${escapeHTML(event.old_value)}
                                    →
                                    ${escapeHTML(event.new_value)}
                                </div>
                            ` : ""}

                        </div>

                    </div>
                `;

            }).join("")}

        </div>
    `;
}


// ==========================================
// 6. WORKFLOW DATE FORMAT
// ==========================================

function formatWorkflowDate(value) {

    if (!value) {
        return "Time unavailable";
    }

    const date = new Date(
        String(value).replace(" ", "T") + "Z"
    );

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString();
}


// ==========================================
// 7. GENERATE AGENT ASSIST RECOMMENDATION
// ==========================================

async function generateRecommendation() {

    if (currentTicketId === null) {

        showRecommendationMessage(
            "Please select a ticket first.",
            "error"
        );

        return;
    }

    const ticketId = currentTicketId;

    const button = document.getElementById(
        "generateRecommendationButton"
    );

    const placeholder = document.getElementById(
        "recommendationPlaceholder"
    );

    const content = document.getElementById(
        "recommendationContent"
    );

    if (!button || !placeholder || !content) {
        console.error("Recommendation elements are missing.");
        return;
    }

    button.disabled = true;
    button.textContent = "Generating recommendations...";

    placeholder.hidden = false;
    content.hidden = true;

    placeholder.textContent =
        "Analyzing ticket details and preparing contextual support recommendations...";

    showRecommendationMessage(
        "Processing ticket information...",
        "info"
    );

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(ticketId)}/recommendation`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to generate recommendations."
            );
        }

        if (String(currentTicketId) !== String(ticketId)) {
            return;
        }

        const recommendation = data.recommendation;

        if (
            !recommendation ||
            typeof recommendation !== "object"
        ) {
            throw new Error("Invalid recommendation data received.");
        }

        displayRecommendation(recommendation);

        placeholder.hidden = true;
        content.hidden = false;

        showRecommendationMessage(
            "Agent Assist recommendations generated successfully.",
            "success"
        );

    } catch (error) {

        console.error("Agent Assist error:", error);

        if (String(currentTicketId) === String(ticketId)) {

            placeholder.hidden = false;
            content.hidden = true;

            placeholder.textContent =
                "Unable to generate recommendations. Please try again.";

            showRecommendationMessage(error.message, "error");
        }

    } finally {

        if (String(currentTicketId) === String(ticketId)) {

            button.disabled = false;
            button.textContent = "↻ Generate Again";
        }
    }
}


// ==========================================
// 8. DISPLAY STRUCTURED RECOMMENDATION
// ==========================================

function displayRecommendation(recommendation) {

    setText(
        "recommendedAction",
        recommendation.recommended_action ||
        "No specific action was returned."
    );

    setText(
        "resolutionApproach",
        recommendation.resolution_approach ||
        "No resolution approach was returned."
    );

    setText(
        "escalationRecommendation",
        recommendation.escalation_recommendation ||
        "No escalation recommendation was returned."
    );

    const knowledge = recommendation.knowledge_base || {};

    setText(
        "knowledgeBaseTitle",
        knowledge.article_title || "No article available."
    );

    setText(
        "knowledgeBaseGuidance",
        knowledge.guidance || "No troubleshooting guidance available."
    );

    setText(
        "knowledgeBaseSource",
        knowledge.source || "Local Knowledge Base"
    );
}


// ==========================================
// 9. RECOMMENDATION MESSAGE
// ==========================================

function showRecommendationMessage(message, type = "info") {

    const messageElement = document.getElementById(
        "recommendationMessage"
    );

    if (!messageElement) return;

    const colors = {
        success: "#15803d",
        error: "#dc2626",
        info: "#4169e1"
    };

    messageElement.textContent = message;
    messageElement.style.color = colors[type] || colors.info;
}


// ==========================================
// 10. UPDATE TICKET STATUS
// ==========================================

async function updateTicketStatus() {

    if (currentTicketId === null) {

        showStatusMessage("No ticket selected.", "error");

        return;
    }

    const statusSelect = document.getElementById("detailStatusSelect");
    const updateButton = document.getElementById("updateTicketStatus");

    if (!statusSelect || !updateButton) return;

    const newStatus = statusSelect.value;
    const ticketId = currentTicketId;

    updateButton.disabled = true;
    updateButton.textContent = "Updating...";

    showStatusMessage("Updating ticket status...", "info");

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(ticketId)}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Status update failed."
            );
        }

        await loadTickets();

        if (String(currentTicketId) === String(ticketId)) {
            await loadWorkflowHistory(ticketId);
        }

        showStatusMessage(
            "Ticket status updated successfully!",
            "success"
        );

    } catch (error) {

        console.error("Status update error:", error);

        showStatusMessage(error.message, "error");

    } finally {

        if (String(currentTicketId) === String(ticketId)) {

            updateButton.disabled = false;
            updateButton.textContent = "Update Status";
        }
    }
}


// ==========================================
// 11. STATUS MESSAGE
// ==========================================

function showStatusMessage(message, type = "success") {

    const messageElement = document.getElementById(
        "statusUpdateMessage"
    );

    if (!messageElement) return;

    const colors = {
        success: "#15803d",
        error: "#dc2626",
        info: "#4169e1"
    };

    messageElement.textContent = message;
    messageElement.style.color = colors[type] || colors.success;
}


// ==========================================
// 12. CLOSE TICKET DETAILS MODAL
// ==========================================

function closeTicketDetailsModal() {

    const modal = document.getElementById("ticketDetailsModal");

    if (modal) {
        modal.classList.remove("active");
    }

    document.body.classList.remove("modal-open");

    currentTicketId = null;

    resetRecommendation();
}


// ==========================================
// 13. CREATE TICKET MODAL CONTROLS
// ==========================================

function openCreateModal() {

    document.getElementById("createTicketModal")
        ?.classList.add("active");

    document.body.classList.add("modal-open");
}


function closeCreateModal() {

    document.getElementById("createTicketModal")
        ?.classList.remove("active");

    document.body.classList.remove("modal-open");
}