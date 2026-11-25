const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();

// EMPLOYER REGISTRATION
router.post("/register", async (req, res) => {
  const { company_name, email, password } = req.body;

  if (!company_name || !email || !password) {
    return res.status(400).json({
      message: "All fields are required",
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      message: "Password must contain at least 8 characters",
    });
  }

  try {
    const [existing] = await db.execute(
      "SELECT id FROM employers WHERE email = ?",
      [email.trim().toLowerCase()],
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await db.execute(
      `INSERT INTO employers
            (company_name, email, password)
            VALUES (?, ?, ?)`,
      [company_name.trim(), email.trim().toLowerCase(), hashedPassword],
    );

    res.status(201).json({
      message: "Employer registered successfully",
      employerId: result.insertId,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Registration failed",
    });
  }
});

// EMPLOYER LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  try {
    const [employers] = await db.execute(
      "SELECT * FROM employers WHERE email = ?",
      [email.trim().toLowerCase()],
    );

    if (employers.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const employer = employers[0];

    const passwordMatch = await bcrypt.compare(password, employer.password);

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: employer.id,
        email: employer.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" },
    );

    res.json({
      message: "Login successful",
      token,
      employer: {
        id: employer.id,
        company_name: employer.company_name,
        email: employer.email,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
});

module.exports = router;
