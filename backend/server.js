const jobsRouter = require("./routes/jobs");
const applicationsRouter = require("./routes/applications");
const authRouter = require("./routes/auth");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Job Recruitment API is running!",
  });
});

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/jobs", jobsRouter);

app.get("/api/test-db", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT 1 AS result");

    res.json({
      message: "Database connected successfully!",
      result: rows[0].result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

app.use("/api/applications", applicationsRouter);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
