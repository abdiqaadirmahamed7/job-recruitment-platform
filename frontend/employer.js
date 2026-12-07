/* =====================================
   1. EMPLOYER AUTHENTICATION
===================================== */

const employerToken = sessionStorage.getItem("employerToken");

if (!employerToken) {
  window.location.replace("login.html");
}

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${employerToken}`,
  };
}

function handleUnauthorized(response) {
  if (response.status === 401 || response.status === 403) {
    sessionStorage.removeItem("employerToken");
    sessionStorage.removeItem("employer");

    window.location.replace("login.html");
    return true;
  }

  return false;
}

async function readResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid response from server.");
  }
}

/* =====================================
   2. API URLS AND HTML ELEMENTS
===================================== */

const API_URL = "http://localhost:5000/api/applications";
const JOBS_API_URL = "http://localhost:5000/api/jobs";

const applicationsBody = document.getElementById("applicationsBody");
const dashboardMessage = document.getElementById("dashboardMessage");

const jobForm = document.getElementById("jobForm");
const jobMessage = document.getElementById("jobMessage");

const editJobId = document.getElementById("editJobId");
const jobFormHeading = document.getElementById("jobFormHeading");
const jobSubmitButton = document.getElementById("jobSubmitButton");
const cancelEditButton = document.getElementById("cancelEditButton");

const manageJobsBody = document.getElementById("manageJobsBody");
const manageJobsMessage = document.getElementById("manageJobsMessage");

let isSavingJob = false;
let employerJobs = [];
let employerApplications = [];

/* =====================================
   3. APPLICATION DASHBOARD
===================================== */

async function loadApplications() {
  try {
    const response = await fetch(API_URL, {
      headers: getAuthHeaders(),
    });

    if (handleUnauthorized(response)) return;

    const applications = await readResponse(response);

    if (!response.ok) {
      throw new Error(applications.message || "Unable to load applications");
    }

    employerApplications = applications;

    displayApplications(applications);
    updateStatistics(applications);
  } catch (error) {
    console.error(error);

    dashboardMessage.textContent = error.message;
    dashboardMessage.style.color = "red";
  }
}

/* =====================================
   4. DISPLAY APPLICATIONS
===================================== */

function displayApplications(applications) {
  applicationsBody.innerHTML = "";

  if (applications.length === 0) {
    applicationsBody.innerHTML =
      '<tr><td colspan="6">No applications received yet.</td></tr>';
    return;
  }

  applications.forEach((application) => {
    const row = document.createElement("tr");

    // Applicant
    const applicant = document.createElement("td");
    applicant.textContent = application.applicant_name;

    // Position
    const position = document.createElement("td");
    position.textContent = application.job_title;

    // Contact
    const contact = document.createElement("td");
    contact.textContent = `${application.email} | ${application.phone || "No phone"}`;

    // Cover letter
    const coverLetter = document.createElement("td");
    coverLetter.textContent = application.cover_letter;

    // Status
    const statusCell = document.createElement("td");
    const select = document.createElement("select");

    const allowedStatuses = ["Pending", "Reviewed", "Accepted", "Rejected"];

    allowedStatuses.forEach((status) => {
      const option = document.createElement("option");

      option.value = status;
      option.textContent = status;

      select.appendChild(option);
    });

    select.value = application.status;

    select.classList.add("status-" + application.status.toLowerCase());

    // Check whether this application can be accepted
    const job = employerJobs.find(
      (item) => Number(item.id) === Number(application.job_id),
    );

    const anotherAccepted = employerApplications.some(
      (app) =>
        Number(app.job_id) === Number(application.job_id) &&
        Number(app.id) !== Number(application.id) &&
        app.status === "Accepted",
    );

    const jobClosed = job && job.status === "Closed";

    const alreadyAccepted = application.status === "Accepted";

    const acceptanceBlocked = jobClosed || anotherAccepted;

    // Prevent accepting another candidate
    if (!alreadyAccepted && acceptanceBlocked) {
      const acceptedOption = select.querySelector('option[value="Accepted"]');

      acceptedOption.disabled = true;
    }

    // Already accepted candidates cannot be changed
    if (alreadyAccepted) {
      select.disabled = true;
      select.title = "This candidate has already been accepted.";
    }

    // Show job status information
    if (jobClosed && !alreadyAccepted) {
      select.title = "This vacancy is closed.";
    } else if (anotherAccepted) {
      select.title = "Another candidate has already been accepted.";
    }

    statusCell.appendChild(select);

    // Action
    const action = document.createElement("td");

    const button = document.createElement("button");

    button.className = "status-button";
    button.textContent = "Update";

    if (alreadyAccepted) {
      button.disabled = true;
      button.textContent = "Accepted";
    } else {
      button.addEventListener("click", () => {
        updateStatus(application.id, select.value, button);
      });
    }

    action.appendChild(button);

    row.append(applicant, position, contact, coverLetter, statusCell, action);

    applicationsBody.appendChild(row);
  });
}

/* =====================================
   5. APPLICATION STATISTICS
===================================== */

function updateStatistics(applications) {
  document.getElementById("totalCount").textContent = applications.length;

  document.getElementById("pendingCount").textContent = applications.filter(
    (app) => app.status === "Pending",
  ).length;

  document.getElementById("acceptedCount").textContent = applications.filter(
    (app) => app.status === "Accepted",
  ).length;

  document.getElementById("rejectedCount").textContent = applications.filter(
    (app) => app.status === "Rejected",
  ).length;
}

/* =====================================
   6. UPDATE APPLICATION STATUS
===================================== */

async function updateStatus(id, status, button) {
  const application = employerApplications.find(
    (app) => Number(app.id) === Number(id),
  );

  if (!application) return;

  if (application.status === "Accepted") {
    dashboardMessage.textContent = "This candidate has already been accepted.";

    dashboardMessage.style.color = "red";
    return;
  }

  const job = employerJobs.find(
    (item) => Number(item.id) === Number(application.job_id),
  );

  const anotherAccepted = employerApplications.some(
    (app) =>
      Number(app.job_id) === Number(application.job_id) &&
      Number(app.id) !== Number(application.id) &&
      app.status === "Accepted",
  );

  if (status === "Accepted" && (job?.status === "Closed" || anotherAccepted)) {
    dashboardMessage.textContent =
      "This vacancy is closed or already has an accepted candidate.";

    dashboardMessage.style.color = "red";
    return;
  }

  button.disabled = true;
  button.textContent = "Updating...";

  try {
    const response = await fetch(`${API_URL}/${id}/status`, {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },

      body: JSON.stringify({ status }),
    });

    if (handleUnauthorized(response)) return;

    const result = await readResponse(response);

    if (!response.ok) {
      throw new Error(result.message || "Failed to update status");
    }

    dashboardMessage.textContent = result.message;
    dashboardMessage.style.color = "green";

    // Refresh applications and jobs
    await loadEmployerJobs();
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
   7. LOAD EMPLOYER'S JOBS
===================================== */

async function loadEmployerJobs() {
  try {
    const response = await fetch(`${JOBS_API_URL}/my-jobs`, {
      headers: getAuthHeaders(),
    });

    if (handleUnauthorized(response)) return;

    const jobs = await readResponse(response);

    if (!response.ok) {
      throw new Error(jobs.message || "Failed to load jobs");
    }

    employerJobs = jobs;

    displayEmployerJobs(jobs);
    updateJobStatistics(jobs);
  } catch (error) {
    console.error(error);

    manageJobsBody.innerHTML = "";

    manageJobsMessage.textContent = error.message;
    manageJobsMessage.style.color = "red";
  }
}

/* =====================================
   8. JOB STATISTICS
===================================== */

function updateJobStatistics(jobs) {
  const total = jobs.length;

  const open = jobs.filter((job) => job.status === "Open").length;

  const closed = jobs.filter((job) => job.status === "Closed").length;

  document.getElementById("totalJobsCount").textContent = total;

  document.getElementById("openJobsCount").textContent = open;

  document.getElementById("closedJobsCount").textContent = closed;
}

/* =====================================
   9. DISPLAY EMPLOYER'S JOBS
===================================== */

function displayEmployerJobs(jobs) {
  manageJobsBody.innerHTML = "";

  if (jobs.length === 0) {
    manageJobsBody.innerHTML =
      '<tr><td colspan="6">No jobs published yet.</td></tr>';

    return;
  }

  jobs.forEach((job) => {
    const row = document.createElement("tr");

    const title = document.createElement("td");
    title.textContent = job.title;

    const company = document.createElement("td");
    company.textContent = job.company;

    const location = document.createElement("td");
    location.textContent = job.location || "Not specified";

    const jobType = document.createElement("td");
    jobType.textContent = job.job_type || "Not specified";

    // Job status badge
    const statusCell = document.createElement("td");

    const badge = document.createElement("span");

    const isOpen = job.status === "Open";

    badge.className = isOpen
      ? "job-status status-open"
      : "job-status status-closed";

    badge.textContent = isOpen ? "Open" : "Closed";

    statusCell.appendChild(badge);

    // Actions
    const actions = document.createElement("td");

    const editButton = document.createElement("button");

    editButton.className = "status-button";
    editButton.textContent = "Edit";
    editButton.style.marginRight = "8px";

    editButton.addEventListener("click", () => {
      startEditJob(job);
    });

    const deleteButton = document.createElement("button");

    deleteButton.className = "status-button";
    deleteButton.textContent = "Delete";
    deleteButton.style.backgroundColor = "#dc2626";

    deleteButton.addEventListener("click", () => {
      deleteJob(job.id, job.title, deleteButton);
    });

    actions.append(editButton, deleteButton);

    row.append(title, company, location, jobType, statusCell, actions);

    manageJobsBody.appendChild(row);
  });
}

/* =====================================
   10. START EDITING A JOB
===================================== */

function startEditJob(job) {
  if (isSavingJob) return;

  editJobId.value = job.id;

  document.getElementById("jobTitle").value = job.title;

  document.getElementById("companyName").value = job.company;

  document.getElementById("jobLocation").value = job.location || "";

  document.getElementById("jobType").value = job.job_type || "";

  document.getElementById("jobDescription").value = job.description;

  jobFormHeading.textContent = "Edit Job";

  jobSubmitButton.textContent = "Save Changes";

  cancelEditButton.hidden = false;

  jobMessage.textContent = "";

  jobForm.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
}

/* =====================================
   11. RESET JOB FORM
===================================== */

function resetJobForm() {
  jobForm.reset();

  editJobId.value = "";

  jobFormHeading.textContent = "Publish a New Job";

  jobSubmitButton.textContent = "Publish Job";

  cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", () => {
  if (isSavingJob) return;

  resetJobForm();

  jobMessage.textContent = "";
});

/* =====================================
   12. PUBLISH OR UPDATE JOB
===================================== */

jobForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (isSavingJob) return;

  const jobId = editJobId.value;

  const isEditing = Boolean(jobId);

  const jobData = {
    title: document.getElementById("jobTitle").value.trim(),

    company: document.getElementById("companyName").value.trim(),

    location: document.getElementById("jobLocation").value.trim(),

    job_type: document.getElementById("jobType").value,

    description: document.getElementById("jobDescription").value.trim(),
  };

  if (!jobData.title || !jobData.company || !jobData.description) {
    jobMessage.textContent = "Title, company and description are required.";

    jobMessage.style.color = "red";

    return;
  }

  const url = isEditing ? `${JOBS_API_URL}/${jobId}` : JOBS_API_URL;

  const method = isEditing ? "PUT" : "POST";

  isSavingJob = true;

  jobSubmitButton.disabled = true;
  cancelEditButton.disabled = true;

  jobSubmitButton.textContent = isEditing ? "Saving..." : "Publishing...";

  try {
    const response = await fetch(url, {
      method,

      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },

      body: JSON.stringify(jobData),
    });

    if (handleUnauthorized(response)) return;

    const result = await readResponse(response);

    if (!response.ok) {
      throw new Error(result.message || "Failed to save job");
    }

    resetJobForm();

    jobMessage.textContent = result.message;
    jobMessage.style.color = "green";

    manageJobsMessage.textContent = "";

    await loadEmployerJobs();
    await loadApplications();
  } catch (error) {
    jobMessage.textContent = error.message;
    jobMessage.style.color = "red";
  } finally {
    isSavingJob = false;

    jobSubmitButton.disabled = false;
    cancelEditButton.disabled = false;

    jobSubmitButton.textContent = editJobId.value
      ? "Save Changes"
      : "Publish Job";
  }
});

/* =====================================
   13. DELETE JOB
===================================== */

async function deleteJob(id, title, button) {
  if (isSavingJob) return;

  const confirmed = confirm(`Are you sure you want to delete "${title}"?`);

  if (!confirmed) return;

  button.disabled = true;
  button.textContent = "Deleting...";

  try {
    const response = await fetch(`${JOBS_API_URL}/${id}`, {
      method: "DELETE",

      headers: getAuthHeaders(),
    });

    if (handleUnauthorized(response)) return;

    const result = await readResponse(response);

    if (!response.ok) {
      throw new Error(result.message || "Failed to delete job");
    }

    manageJobsMessage.textContent = result.message;
    manageJobsMessage.style.color = "green";

    if (editJobId.value === String(id)) {
      resetJobForm();

      jobMessage.textContent = "";
    }

    await loadEmployerJobs();
    await loadApplications();
  } catch (error) {
    manageJobsMessage.textContent = error.message;
    manageJobsMessage.style.color = "red";
  } finally {
    button.disabled = false;
    button.textContent = "Delete";
  }
}

/* =====================================
   14. LOGOUT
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
   15. START DASHBOARD
===================================== */

if (employerToken) {
  async function initializeDashboard() {
    await loadEmployerJobs();

    await loadApplications();
  }

  initializeDashboard();
}
