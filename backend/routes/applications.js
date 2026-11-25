const express = require("express");
const router = express.Router();
const db = require("../db");
const authenticateEmployer = require("../middleware/auth");

// Submit an application
router.post("/", async (req, res) => {
  const { job_id, applicant_name, email, phone, cover_letter } = req.body;

  if (!job_id || !applicant_name || !email || !cover_letter) {
    return res.status(400).json({
      message: "Please complete all required fields.",
    });
  }

  try {
    // Check whether the job exists
    const [jobs] = await db.execute("SELECT id FROM jobs WHERE id = ?", [
      job_id,
    ]);

    if (jobs.length === 0) {
      return res.status(404).json({
        message: "Job not found.",
      });
    }

    // Save application
    const [result] = await db.execute(
      `INSERT INTO applications
            (job_id, applicant_name, email, phone, cover_letter)
            VALUES (?, ?, ?, ?, ?)`,
      [job_id, applicant_name, email, phone || null, cover_letter],
    );

    res.status(201).json({
      message: "Application submitted successfully!",
      applicationId: result.insertId,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to submit application.",
    });
  }
});

// GET: Retrieve all applications for employer dashboard
router.get("/", authenticateEmployer, async (req, res) => {
  try {
    const [applications] = await db.execute(
      `
    SELECT
        applications.id,
        applications.applicant_name,
        applications.email,
        applications.phone,
        applications.cover_letter,
        applications.status,
        applications.applied_at,
        jobs.title AS job_title,
        jobs.company
    FROM applications
    INNER JOIN jobs
        ON applications.job_id = jobs.id
    WHERE jobs.employer_id = ?
    ORDER BY applications.applied_at DESC
`,
      [req.user.id],
    );

    res.status(200).json(applications);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to retrieve applications",
    });
  }
});

// PATCH: Update application status
router.patch("/:id/status", authenticateEmployer, async (req, res) => {
  const { status } = req.body;

  const allowedStatuses = ["Pending", "Reviewed", "Accepted", "Rejected"];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      message: "Invalid application status",
    });
  }

  try {
    const [result] = await db.execute(
    `UPDATE applications
     INNER JOIN jobs ON applications.job_id = jobs.id
     SET applications.status = ?
     WHERE applications.id = ?
     AND jobs.employer_id = ?`,
    [status, req.params.id, req.user.id]
);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    res.json({
      message: "Application status updated successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to update application status",
    });
  }
});

module.exports = router;
