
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
            "SELECT * FROM jobs ORDER BY created_at DESC"
        );

        res.status(200).json(jobs);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to retrieve jobs"
        });
    }
});


// =====================================
// POST: Publish a new job
// Protected route - employer login required
// =====================================

router.post("/", authenticateEmployer, async (req, res) => {

    const {
        title,
        company,
        location,
        job_type,
        description
    } = req.body;

    if (!title || !company || !description) {
        return res.status(400).json({
            message: "Title, company and description are required"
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
                req.user.id
            ]
        );

        res.status(201).json({
            message: "Job published successfully",
            jobId: result.insertId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to publish job"
        });
    }
});


// =====================================
// EXPORT ROUTER
// =====================================

module.exports = router;
