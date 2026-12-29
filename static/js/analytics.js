// ==========================================
// COGNIFYAI - ANALYTICS.JS
// Analytics, charts and team workload
// ==========================================


// ==========================================
// 1. ANALYTICS SUMMARY
// ==========================================

function updateAnalytics() {

    const total = allTickets.length;

    const high = allTickets.filter(
        ticket => ticket.priority === "High"
    ).length;

    const resolved = allTickets.filter(
        ticket => ["Resolved", "Closed"].includes(ticket.status)
    ).length;

    const escalated = allTickets.filter(
        ticket => ticket.escalation_status === "Escalated"
    ).length;

    const negative = allTickets.filter(
        ticket => (ticket.sentiment || "Neutral") === "Negative"
    ).length;

    const urgent = allTickets.filter(
        ticket => (ticket.urgency || "Low") === "High"
    ).length;

    setText("analyticsTotal", total);
    setText("analyticsHigh", high);
    setText("analyticsResolved", resolved);
    setText("analyticsEscalated", escalated);
    setText("analyticsNegative", negative);
    setText("analyticsUrgent", urgent);

    renderAnalyticsCharts();
    renderTeamWorkload();
}


// ==========================================
// 2. CHART DATA HELPERS
// ==========================================

function countBy(tickets, field, values) {

    return values.map(value => ({

        label: value,

        count: tickets.filter(
            ticket => (ticket[field] || getDefaultValue(field)) === value
        ).length

    }));
}


function getDefaultValue(field) {

    if (field === "sentiment") return "Neutral";

    if (field === "urgency") return "Low";

    return "";
}


function createOrUpdateChart(
    chartInstance,
    canvasId,
    type,
    labels,
    values
) {

    const canvas = document.getElementById(canvasId);

    if (!canvas || typeof Chart === "undefined") {
        return chartInstance;
    }

    if (chartInstance) {
        chartInstance.destroy();
    }

    return new Chart(canvas, {

        type: type,

        data: {

            labels: labels,

            datasets: [{

                label: "Number of Tickets",

                data: values,

                backgroundColor: [
                    "#3b82f6",
                    "#f59e0b",
                    "#10b981",
                    "#8b5cf6",
                    "#ef4444"
                ],

                borderWidth: 1,
                borderColor: "#ffffff"

            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {
                    position: "bottom"
                }
            },

            scales: type === "bar" ? {

                y: {

                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    }
                }

            } : {}
        }
    });
}


// ==========================================
// 3. RENDER ANALYTICS CHARTS
// ==========================================

function renderAnalyticsCharts() {

    const categories = [
        "Order",
        "Payment",
        "Technical",
        "Account",
        "General"
    ];

    const categoryData = countBy(
        allTickets,
        "category",
        categories
    );

    categoryChart = createOrUpdateChart(
        categoryChart,
        "categoryChart",
        "bar",
        categoryData.map(item => item.label),
        categoryData.map(item => item.count)
    );


    const priorities = ["High", "Medium", "Low"];

    const priorityData = countBy(
        allTickets,
        "priority",
        priorities
    );

    priorityChart = createOrUpdateChart(
        priorityChart,
        "priorityChart",
        "doughnut",
        priorityData.map(item => item.label),
        priorityData.map(item => item.count)
    );


    const statuses = [
        "Open",
        "In Progress",
        "Resolved",
        "Closed"
    ];

    const statusData = countBy(
        allTickets,
        "status",
        statuses
    );

    statusChart = createOrUpdateChart(
        statusChart,
        "statusChart",
        "doughnut",
        statusData.map(item => item.label),
        statusData.map(item => item.count)
    );


    const escalationData = [

        {
            label: "Escalated",

            count: allTickets.filter(
                ticket => ticket.escalation_status === "Escalated"
            ).length
        },

        {
            label: "Normal",

            count: allTickets.filter(
                ticket => ticket.escalation_status !== "Escalated"
            ).length
        }

    ];

    escalationChart = createOrUpdateChart(
        escalationChart,
        "escalationChart",
        "pie",
        escalationData.map(item => item.label),
        escalationData.map(item => item.count)
    );


    const sentiments = [
        "Positive",
        "Negative",
        "Neutral"
    ];

    const sentimentData = countBy(
        allTickets,
        "sentiment",
        sentiments
    );

    sentimentChart = createOrUpdateChart(
        sentimentChart,
        "sentimentChart",
        "doughnut",
        sentimentData.map(item => item.label),
        sentimentData.map(item => item.count)
    );


    const urgencies = [
        "High",
        "Medium",
        "Low"
    ];

    const urgencyData = countBy(
        allTickets,
        "urgency",
        urgencies
    );

    urgencyChart = createOrUpdateChart(
        urgencyChart,
        "urgencyChart",
        "bar",
        urgencyData.map(item => item.label),
        urgencyData.map(item => item.count)
    );
}


// ==========================================
// 4. SUPPORT TEAM WORKLOAD
// ==========================================

function renderTeamWorkload() {

    const tableBody = document.getElementById("teamWorkloadBody");

    if (!tableBody) return;

    const teams = {};

    allTickets.forEach(ticket => {

        const team = ticket.assigned_team || "General Support";

        if (!teams[team]) {

            teams[team] = {
                total: 0,
                open: 0,
                inProgress: 0,
                completed: 0
            };
        }

        teams[team].total++;

        if (ticket.status === "Open") {
            teams[team].open++;
        }

        if (ticket.status === "In Progress") {
            teams[team].inProgress++;
        }

        if (["Resolved", "Closed"].includes(ticket.status)) {
            teams[team].completed++;
        }
    });

    const teamEntries = Object.entries(teams);

    if (teamEntries.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5">No team workload data available.</td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = teamEntries.map(([team, data]) => `

        <tr>

            <td>${escapeHTML(team)}</td>

            <td>${data.total}</td>

            <td>${data.open}</td>

            <td>${data.inProgress}</td>

            <td>${data.completed}</td>

        </tr>

    `).join("");
}