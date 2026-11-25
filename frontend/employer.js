
/* =====================================
   1. EMPLOYER AUTHENTICATION
===================================== */

const employerToken = sessionStorage.getItem("employerToken");

// Redirect if employer is not logged in
if (!employerToken) {
    window.location.replace("login.html");
}

// Reusable authentication headers
function getAuthHeaders() {
    return {
        Authorization: `Bearer ${employerToken}`
    };
}

// Handle expired or invalid authentication
function handleUnauthorized(response) {
    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("employerToken");
        sessionStorage.removeItem("employer");

        window.location.replace("login.html");

        return true;
    }

    return false;
}

// Read API responses safely
async function readResponse(response) {
    const text = await response.text();

    try {
        return text ? JSON.parse(text) : {};
    } catch {
        throw new Error("Invalid response from server.");
    }
}


/* =====================================
   2. APPLICATION DASHBOARD
===================================== */

const API_URL = "http://localhost:5000/api/applications";

const applicationsBody = document.getElementById("applicationsBody");
const dashboardMessage = document.getElementById("dashboardMessage");


// Load all applications
async function loadApplications() {
    try {
        const response = await fetch(API_URL, {
            headers: getAuthHeaders()
        });

        if (handleUnauthorized(response)) return;

        const applications = await readResponse(response);

        if (!response.ok) {
            throw new Error(applications.message || "Unable to load applications");
        }

        displayApplications(applications);
        updateStatistics(applications);

    } catch (error) {
        console.error(error);
        dashboardMessage.textContent = error.message;
        dashboardMessage.style.color = "red";
    }
}


// Display applications
function displayApplications(applications) {
    applicationsBody.innerHTML = "";

    if (applications.length === 0) {
        applicationsBody.innerHTML =
            '<tr><td colspan="6">No applications received yet.</td></tr>';
        return;
    }

    applications.forEach((application) => {

        const row = document.createElement("tr");

        const applicant = document.createElement("td");
        applicant.textContent = application.applicant_name;

        const position = document.createElement("td");
        position.textContent = application.job_title;

        const contact = document.createElement("td");
        contact.textContent =
            `${application.email} | ${application.phone || "No phone"}`;

        const coverLetter = document.createElement("td");
        coverLetter.textContent = application.cover_letter;

        const statusCell = document.createElement("td");

        const select = document.createElement("select");

        ["Pending", "Reviewed", "Accepted", "Rejected"].forEach((status) => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            select.appendChild(option);
        });

        select.value = application.status;

        select.classList.add(
            "status-" + application.status.toLowerCase()
        );

        statusCell.appendChild(select);

        const action = document.createElement("td");

        const button = document.createElement("button");
        button.className = "status-button";
        button.textContent = "Update";

        button.addEventListener("click", () => {
            updateStatus(application.id, select.value, button);
        });

        action.appendChild(button);

        row.append(
            applicant,
            position,
            contact,
            coverLetter,
            statusCell,
            action
        );

        applicationsBody.appendChild(row);
    });
}


// Calculate statistics
function updateStatistics(applications) {

    document.getElementById("totalCount").textContent =
        applications.length;

    document.getElementById("pendingCount").textContent =
        applications.filter(app => app.status === "Pending").length;

    document.getElementById("acceptedCount").textContent =
        applications.filter(app => app.status === "Accepted").length;

    document.getElementById("rejectedCount").textContent =
        applications.filter(app => app.status === "Rejected").length;
}


// Update application status
async function updateStatus(id, status, button) {

    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const response = await fetch(`${API_URL}/${id}/status`, {
            method: "PATCH",

            headers: {
                "Content-Type": "application/json",
                ...getAuthHeaders()
            },

            body: JSON.stringify({ status })
        });

        if (handleUnauthorized(response)) return;

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(result.message || "Failed to update status");
        }

        dashboardMessage.textContent = result.message;
        dashboardMessage.style.color = "green";

        await loadApplications();

    } catch (error) {
        dashboardMessage.textContent = error.message;
        dashboardMessage.style.color = "red";

    } finally {
        button.disabled = false;
        button.textContent = "Update";
    }
}


/* =====================================
   3. PUBLISH NEW JOB
===================================== */

const jobForm = document.getElementById("jobForm");
const jobMessage = document.getElementById("jobMessage");


// Check that the job form exists
if (jobForm) {

    jobForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const jobData = {
            title: document.getElementById("jobTitle").value.trim(),

            company: document.getElementById("companyName").value.trim(),

            location: document.getElementById("jobLocation").value.trim(),

            job_type: document.getElementById("jobType").value,

            description: document.getElementById("jobDescription").value.trim()
        };

        const button = jobForm.querySelector("button[type='submit']");

        button.disabled = true;
        button.textContent = "Publishing...";

        try {

            const response = await fetch(
                "http://localhost:5000/api/jobs",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        ...getAuthHeaders()
                    },

                    body: JSON.stringify(jobData)
                }
            );

            if (handleUnauthorized(response)) return;

            const result = await readResponse(response);

            if (!response.ok) {
                throw new Error(result.message || "Failed to publish job");
            }

            jobMessage.textContent = result.message;
            jobMessage.style.color = "green";

            jobForm.reset();

        } catch (error) {

            jobMessage.textContent = error.message;
            jobMessage.style.color = "red";

        } finally {

            button.disabled = false;
            button.textContent = "Publish Job";
        }
    });
}


/* =====================================
   4. LOGOUT
===================================== */

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", () => {

        sessionStorage.removeItem("employerToken");
        sessionStorage.removeItem("employer");

        window.location.replace("login.html");
    });
}


/* =====================================
   5. START DASHBOARD
===================================== */

// Load applications only when a token exists
if (employerToken) {
    loadApplications();
}
