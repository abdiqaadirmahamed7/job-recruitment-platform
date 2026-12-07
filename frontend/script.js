// Backend API addresses
const API_URL = "http://localhost:5000/api/jobs";
const APPLICATIONS_API_URL = "http://localhost:5000/api/applications";

// HTML elements
const jobsContainer = document.getElementById("jobsContainer");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const jobCount = document.getElementById("jobCount");
const errorMessage = document.getElementById("errorMessage");

const modal = document.getElementById("applicationModal");
const closeModal = document.getElementById("closeModal");
const selectedJob = document.getElementById("selectedJob");

const applicationForm = document.getElementById("applicationForm");
const applicationMessage = document.getElementById("applicationMessage");

let allJobs = [];
let isSubmitting = false;

// =====================================
// 1. Retrieve jobs from backend
// =====================================

async function loadJobs() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("Unable to retrieve jobs");
    }

    allJobs = await response.json();

    errorMessage.textContent = "";

    searchJobs();
  } catch (error) {
    jobsContainer.innerHTML = "";

    errorMessage.textContent =
      "Unable to load jobs. Please check your backend server.";

    jobCount.textContent = "Jobs unavailable";

    console.error(error);
  }
}

// =====================================
// 2. Display jobs
// =====================================

function displayJobs(jobs) {
  jobsContainer.innerHTML = "";

  const openJobs = jobs.filter((job) => job.status === "Open").length;

  const closedJobs = jobs.filter((job) => job.status === "Closed").length;

  jobCount.textContent = `${jobs.length} job(s) found | ${openJobs} Open | ${closedJobs} Closed`;

  if (jobs.length === 0) {
    jobsContainer.textContent = "No jobs found.";
    return;
  }

  jobs.forEach((job) => {
    const isOpen = job.status === "Open";

    const card = document.createElement("article");
    card.className = "job-card";

    if (!isOpen) {
      card.classList.add("closed-job-card");
    }

    // Job status
    const statusBadge = document.createElement("span");

    statusBadge.className = isOpen
      ? "job-status status-open"
      : "job-status status-closed";

    statusBadge.textContent = isOpen ? "Open" : "Closed";

    // Job title
    const title = document.createElement("h3");
    title.textContent = job.title;

    // Company
    const company = document.createElement("p");
    company.className = "company-name";
    company.textContent = job.company;

    // Job details
    const details = document.createElement("div");
    details.className = "job-details";

    const location = document.createElement("span");
    location.className = "job-tag";

    location.textContent = job.location || "Location not specified";

    const type = document.createElement("span");
    type.className = "job-tag";

    type.textContent = job.job_type || "Job type not specified";

    details.append(location, type);

    // Description
    const description = document.createElement("p");
    description.className = "job-description";
    description.textContent = job.description;

    // Apply button
    const applyButton = document.createElement("button");
    applyButton.className = "apply-button";

    if (isOpen) {
      applyButton.textContent = "Apply Now";

      applyButton.addEventListener("click", () => {
        openApplicationForm(job);
      });
    } else {
      applyButton.textContent = "Applications Closed";
      applyButton.disabled = true;
      applyButton.classList.add("closed-button");
    }

    card.append(statusBadge, title, company, details, description, applyButton);

    jobsContainer.appendChild(card);
  });
}

// =====================================
// 3. Search jobs
// =====================================

function searchJobs() {
  const keyword = searchInput.value.trim().toLowerCase();

  const filteredJobs = allJobs.filter(
    (job) =>
      job.title.toLowerCase().includes(keyword) ||
      job.company.toLowerCase().includes(keyword) ||
      (job.location || "").toLowerCase().includes(keyword),
  );

  displayJobs(filteredJobs);
}

searchButton.addEventListener("click", searchJobs);

searchInput.addEventListener("input", searchJobs);

// =====================================
// 4. Open application form
// =====================================

function openApplicationForm(job) {
  if (isSubmitting) {
    return;
  }

  // Prevent applications for closed jobs
  if (job.status !== "Open") {
    alert("This vacancy is already closed.");
    return;
  }

  applicationForm.reset();

  selectedJob.textContent = `Applying for: ${job.title} at ${job.company}`;

  applicationForm.dataset.jobId = job.id;

  applicationMessage.textContent = "";

  modal.style.display = "block";
}

// =====================================
// 5. Close application form
// =====================================

closeModal.addEventListener("click", () => {
  if (!isSubmitting) {
    modal.style.display = "none";
  }
});

modal.addEventListener("click", (event) => {
  if (event.target === modal && !isSubmitting) {
    modal.style.display = "none";
  }
});

// =====================================
// 6. Submit application
// =====================================

applicationForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (isSubmitting) {
    return;
  }

  const jobId = Number(applicationForm.dataset.jobId);

  const currentJob = allJobs.find((job) => Number(job.id) === jobId);

  if (!currentJob || currentJob.status !== "Open") {
    applicationMessage.textContent = "This vacancy is no longer available.";

    applicationMessage.style.color = "red";

    return;
  }

  const applicationData = {
    job_id: jobId,

    applicant_name: document.getElementById("applicantName").value.trim(),

    email: document.getElementById("applicantEmail").value.trim().toLowerCase(),

    phone: document.getElementById("applicantPhone").value.trim(),

    cover_letter: document.getElementById("coverLetter").value.trim(),
  };

  const submitButton = applicationForm.querySelector('button[type="submit"]');

  isSubmitting = true;

  submitButton.disabled = true;
  submitButton.textContent = "Submitting...";

  applicationMessage.textContent = "";

  try {
    const response = await fetch(APPLICATIONS_API_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(applicationData),
    });

    const result = await response.json();

    if (!response.ok) {
      // Refresh jobs if vacancy status has changed
      if (response.status === 409) {
        await loadJobs();
      }

      throw new Error(result.message || "Failed to submit application.");
    }

    applicationMessage.textContent = result.message;
    applicationMessage.style.color = "green";

    applicationForm.reset();

    await loadJobs();
  } catch (error) {
    applicationMessage.textContent = error.message;
    applicationMessage.style.color = "red";
  } finally {
    isSubmitting = false;

    submitButton.disabled = false;
    submitButton.textContent = "Submit Application";
  }
});

// =====================================
// 7. Load jobs when page opens
// =====================================

loadJobs();
