const express = require("express");
const router = express.Router();

const db = require("../db");
const authenticateEmployer = require("../middleware/auth");

// =====================================
// GET: Retrieve all available jobs
// Public route - no login required
// =====================================

router.get("/", async (req, res) => {
  try {
    const [jobs] = await db.query(
      "SELECT * FROM jobs ORDER BY created_at DESC",
    );

    res.status(200).json(jobs);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to retrieve jobs",
    });
  }
});

// =====================================
// POST: Publish a new job
// Protected route - employer login required
// =====================================

router.post("/", authenticateEmployer, async (req, res) => {
  const { title, company, location, job_type, description } = req.body;

  if (!title || !company || !description) {
    return res.status(400).json({
      message: "Title, company and description are required",
    });
  }

  try {
    const [result] = await db.execute(
      `INSERT INTO jobs
            (title, company, location, job_type, description, employer_id)
            VALUES (?, ?, ?, ?, ?, ?)`,
      [
        title,
        company,
        location || null,
        job_type || null,
        description,
        req.user.id,
      ],
    );

    res.status(201).json({
      message: "Job published successfully",
      jobId: result.insertId,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to publish job",
    });
  }
});

// =====================================
// GET: Retrieve employer's own jobs
// Protected route
// =====================================

router.get("/my-jobs", authenticateEmployer, async (req, res) => {
  try {
    const [jobs] = await db.execute(
      `SELECT * FROM jobs
             WHERE employer_id = ?
             ORDER BY created_at DESC`,
      [req.user.id],
    );

    res.status(200).json(jobs);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to retrieve your jobs",
    });
  }
});

// =====================================
// PUT: Update an employer's own job
// Protected route
// =====================================

router.put("/:id", authenticateEmployer, async (req, res) => {
  const jobId = req.params.id;

  const { title, company, location, job_type, description } = req.body;

  if (!title || !company || !description) {
    return res.status(400).json({
      message: "Title, company and description are required",
    });
  }

  try {
    // Check job ownership
    const [jobs] = await db.execute(
      `SELECT id FROM jobs
             WHERE id = ? AND employer_id = ?`,
      [jobId, req.user.id],
    );

    if (jobs.length === 0) {
      return res.status(404).json({
        message: "Job not found or you do not have permission to edit it.",
      });
    }

    // Update job information
    await db.execute(
      `UPDATE jobs
             SET title = ?,
                 company = ?,
                 location = ?,
                 job_type = ?,
                 description = ?
             WHERE id = ?
             AND employer_id = ?`,
      [
        title,
        company,
        location || null,
        job_type || null,
        description,
        jobId,
        req.user.id,
      ],
    );

    res.status(200).json({
      message: "Job updated successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to update job",
    });
  }
});

// =====================================
// DELETE: Delete an employer's own job
// Protected route
// =====================================

router.delete("/:id", authenticateEmployer, async (req, res) => {
  const jobId = req.params.id;

  try {
    const [result] = await db.execute(
      `DELETE FROM jobs
             WHERE id = ?
             AND employer_id = ?
             AND NOT EXISTS (
                 SELECT 1 FROM applications
                 WHERE applications.job_id = jobs.id
             )`,
      [jobId, req.user.id],
    );

    if (result.affectedRows === 0) {
      return res.status(409).json({
        message:
          "Job cannot be deleted. It may have applications, may not exist, or may not belong to you.",
      });
    }

    res.status(200).json({
      message: "Job deleted successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to delete job",
    });
  }
});

// =====================================
// EXPORT ROUTER
// =====================================

module.exports = router;
