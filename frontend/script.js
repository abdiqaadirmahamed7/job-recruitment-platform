
// Backend API address
const API_URL = "http://localhost:5000/api/jobs";

// HTML elements
const jobsContainer = document.getElementById("jobsContainer");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const jobCount = document.getElementById("jobCount");

const modal = document.getElementById("applicationModal");
const closeModal = document.getElementById("closeModal");
const selectedJob = document.getElementById("selectedJob");

const applicationForm = document.getElementById("applicationForm");
const applicationMessage = document.getElementById("applicationMessage");

let allJobs = [];

// 1. Retrieve jobs from backend
async function loadJobs() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to retrieve jobs");
        }

        allJobs = await response.json();

        displayJobs(allJobs);

    } catch (error) {
        jobsContainer.innerHTML = "";
        document.getElementById("errorMessage").textContent =
            "Unable to load jobs. Please check your backend server.";

        jobCount.textContent = "Jobs unavailable";

        console.error(error);
    }
}

// 2. Display jobs
function displayJobs(jobs) {
    jobsContainer.innerHTML = "";

    jobCount.textContent = `${jobs.length} job(s) available`;

    if (jobs.length === 0) {
        jobsContainer.textContent = "No jobs found.";
        return;
    }

    jobs.forEach(job => {
        const card = document.createElement("article");
        card.className = "job-card";

        const title = document.createElement("h3");
        title.textContent = job.title;

        const company = document.createElement("p");
        company.className = "company-name";
        company.textContent = job.company;

        const details = document.createElement("div");
        details.className = "job-details";

        const location = document.createElement("span");
        location.className = "job-tag";
        location.textContent = job.location || "Location not specified";

        const type = document.createElement("span");
        type.className = "job-tag";
        type.textContent = job.job_type || "Job type not specified";

        details.append(location, type);

        const description = document.createElement("p");
        description.className = "job-description";
        description.textContent = job.description;

        const applyButton = document.createElement("button");
        applyButton.className = "apply-button";
        applyButton.textContent = "Apply Now";

        applyButton.addEventListener("click", () => {
            openApplicationForm(job);
        });

        card.append(
            title,
            company,
            details,
            description,
            applyButton
        );

        jobsContainer.appendChild(card);
    });
}

// 3. Search jobs
function searchJobs() {
    const keyword = searchInput.value.trim().toLowerCase();

    const filteredJobs = allJobs.filter(job =>
        job.title.toLowerCase().includes(keyword) ||
        job.company.toLowerCase().includes(keyword) ||
        (job.location || "").toLowerCase().includes(keyword)
    );

    displayJobs(filteredJobs);
}

searchButton.addEventListener("click", searchJobs);

searchInput.addEventListener("input", searchJobs);

// 4. Open application form
function openApplicationForm(job) {
    selectedJob.textContent =
        `Applying for: ${job.title} at ${job.company}`;

    applicationForm.dataset.jobId = job.id;

    applicationMessage.textContent = "";

    modal.style.display = "block";
}

// 5. Close application form
closeModal.addEventListener("click", () => {
    modal.style.display = "none";
});

modal.addEventListener("click", event => {
    if (event.target === modal) {
        modal.style.display = "none";
    }
});

// 6. Load jobs when page opens
loadJobs();


applicationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const jobId = applicationForm.dataset.jobId;

    const applicationData = {
        job_id: Number(jobId),
        applicant_name: document.getElementById("applicantName").value.trim(),
        email: document.getElementById("applicantEmail").value.trim(),
        phone: document.getElementById("applicantPhone").value.trim(),
        cover_letter: document.getElementById("coverLetter").value.trim()
    };

    const submitButton = applicationForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
        const response = await fetch(
            "http://localhost:5000/api/applications",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(applicationData)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        applicationMessage.textContent = result.message;
        applicationMessage.style.color = "green";

        applicationForm.reset();

    } catch (error) {
        applicationMessage.textContent = error.message;
        applicationMessage.style.color = "red";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Application";
    }
});
