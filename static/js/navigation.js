// ==========================================
// COGNIFYAI - NAVIGATION.JS
// Page navigation
// ==========================================

function navigateToPage(pageName) {

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    const targetSection = document.getElementById(
        `${pageName}-section`
    );

    const targetLink = document.querySelector(
        `.nav-link[data-page="${pageName}"]`
    );

    if (targetSection) {
        targetSection.classList.add("active");
    }

    if (targetLink) {
        targetLink.classList.add("active");
    }

    if (pageName === "analytics") {
        updateAnalytics();
    }

    if (pageName === "tickets") {
        renderAllTickets();
    }

    if (pageName === "chat") {
        loadChatConversations();
    }
}