
const express = require("express");
const router = express.Router();

const db = require("../db");
const authenticateEmployer = require("../middleware/auth");

// =====================================
// POST: Submit an application
// =====================================

router.post("/", async (req, res) => {

    const {
        job_id,
        applicant_name,
        email,
        phone,
        cover_letter
    } = req.body;

    if (!job_id || !applicant_name || !email || !cover_letter) {
        return res.status(400).json({
            message: "Please complete all required fields."
        });
    }

    let connection;

    try {

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Check and lock the job
        const [jobs] = await connection.execute(
            `SELECT id, status FROM jobs
             WHERE id = ? FOR UPDATE`,
            [job_id]
        );

        if (jobs.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Job not found."
            });
        }

        // Prevent applications for closed jobs
        if (jobs[0].status === "Closed") {
            await connection.rollback();

            return res.status(409).json({
                message: "This vacancy is already closed."
            });
        }

        // Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // Prevent duplicate applications
        const [existingApplications] = await connection.execute(
            `SELECT id FROM applications
             WHERE job_id = ?
             AND LOWER(TRIM(email)) = ?`,
            [job_id, normalizedEmail]
        );

        if (existingApplications.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                message: "You have already applied for this job."
            });
        }

        // Save application
        const [result] = await connection.execute(
            `INSERT INTO applications
            (job_id, applicant_name, email, phone, cover_letter)
            VALUES (?, ?, ?, ?, ?)`,
            [
                job_id,
                applicant_name,
                normalizedEmail,
                phone || null,
                cover_letter
            ]
        );

        await connection.commit();

        res.status(201).json({
            message: "Application submitted successfully!",
            applicationId: result.insertId
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error(error);

        res.status(500).json({
            message: "Failed to submit application."
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
});


// =====================================
// GET: Retrieve employer's applications
// =====================================

router.get("/", authenticateEmployer, async (req, res) => {

    try {

        const [applications] = await db.execute(
            `SELECT
                applications.id,
                applications.job_id,
                applications.applicant_name,
                applications.email,
                applications.phone,
                applications.cover_letter,
                applications.status,
                applications.applied_at,
                jobs.title AS job_title,
                jobs.company,
                jobs.status AS job_status
            FROM applications
            INNER JOIN jobs
                ON applications.job_id = jobs.id
            WHERE jobs.employer_id = ?
            ORDER BY applications.applied_at DESC`,
            [req.user.id]
        );

        res.status(200).json(applications);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to retrieve applications"
        });
    }
});


// =====================================
// PATCH: Update application status
// =====================================

router.patch("/:id/status", authenticateEmployer, async (req, res) => {

    const { status } = req.body;

    const allowedStatuses = [
        "Pending",
        "Reviewed",
        "Accepted",
        "Rejected"
    ];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: "Invalid application status"
        });
    }

    let connection;

    try {

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Find application and verify ownership
        const [applications] = await connection.execute(
            `SELECT applications.job_id
             FROM applications
             INNER JOIN jobs
                ON applications.job_id = jobs.id
             WHERE applications.id = ?
             AND jobs.employer_id = ?`,
            [req.params.id, req.user.id]
        );

        if (applications.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Application not found"
            });
        }

        const jobId = applications[0].job_id;

        // Lock the job to prevent simultaneous acceptance
        const [jobs] = await connection.execute(
            `SELECT id, status FROM jobs
             WHERE id = ? AND employer_id = ?
             FOR UPDATE`,
            [jobId, req.user.id]
        );

        if (jobs.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Job not found"
            });
        }

        // Get current application status
        const [currentApplications] = await connection.execute(
            `SELECT id, status FROM applications
             WHERE id = ? AND job_id = ?
             FOR UPDATE`,
            [req.params.id, jobId]
        );

        if (currentApplications.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Application not found"
            });
        }

        const currentStatus = currentApplications[0].status;

        // Prevent changing an accepted candidate
        if (currentStatus === "Accepted" && status !== "Accepted") {
            await connection.rollback();

            return res.status(409).json({
                message: "An accepted candidate cannot be changed."
            });
        }

        // Handle candidate acceptance
        if (status === "Accepted") {

            // Prevent accepting another candidate
            if (
                jobs[0].status === "Closed" &&
                currentStatus !== "Accepted"
            ) {
                await connection.rollback();

                return res.status(409).json({
                    message: "A candidate has already been accepted for this vacancy."
                });
            }

            // Check for another accepted application
            const [acceptedApplications] = await connection.execute(
                `SELECT id FROM applications
                 WHERE job_id = ?
                 AND status = 'Accepted'
                 AND id != ?
                 FOR UPDATE`,
                [jobId, req.params.id]
            );

            if (acceptedApplications.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    message: "Only one candidate can be accepted per vacancy."
                });
            }

            // Accept candidate
            await connection.execute(
                `UPDATE applications
                 SET status = 'Accepted'
                 WHERE id = ?`,
                [req.params.id]
            );

            // Automatically close the vacancy
            await connection.execute(
                `UPDATE jobs
                 SET status = 'Closed'
                 WHERE id = ?`,
                [jobId]
            );

            await connection.commit();

            return res.status(200).json({
                message: "Candidate accepted successfully. Vacancy is now closed."
            });
        }

        // Handle other application statuses
        await connection.execute(
            `UPDATE applications
             SET status = ?
             WHERE id = ?`,
            [status, req.params.id]
        );

        await connection.commit();

        res.status(200).json({
            message: "Application status updated successfully"
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error(error);

        res.status(500).json({
            message: "Failed to update application status"
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
});


// =====================================
// EXPORT ROUTER
// =====================================

module.exports = router;
