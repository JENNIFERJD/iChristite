// server.js
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const nodemailer = require("nodemailer");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Ensure uploads folder exists
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

// 📧 Setup Nodemailer Transport (Mock if no SMTP config)
let transporter;
if (
  process.env.SMTP_HOST &&
  process.env.SMTP_PORT &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  console.log("✅ SMTP Transport enabled");
} else {
  transporter = {
    sendMail: (options) => {
      console.log("\n[MOCK EMAIL - No SMTP Config]");
      console.log("To:", options.to);
      console.log("Subject:", options.subject);
      console.log("Body:", options.html);
      return Promise.resolve();
    },
  };
  console.log("⚠️ Running in MOCK EMAIL mode (no SMTP config)");
}

// 🧑‍💻 Mock Admin Login
app.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (email === "admin@interviewpro.com" && password === "admin123") {
    return res.json({ token: "mock-jwt-token-" + Date.now() });
  }
  return res.status(401).json({ error: "Invalid credentials" });
});

// 📧 Test Email Config
app.get("/email/test-config", (req, res) => {
  res.json({ status: "ok", message: "Email config working (mock or real)" });
});

// �� Send Email
app.post("/email/send", async (req, res) => {
  try {
    const { to, subject, html } = req.body;
    await transporter.sendMail({
      from: `"Caprae Capital" <no-reply@capraecapital.com>`,
      to,
      subject,
      html,
    });
    res.json({ success: true });
  } catch (err) {
    console.error("Email send error:", err);
    res.status(500).json({ error: "Failed to send email" });
  }
});

// 🎥 Video Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

app.post("/upload", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  res.json({ success: true, filePath: `/uploads/${req.file.filename}` });
});

// 📑 Dashboard mock interviews (later connect DB)
let interviews = [];

app.get("/interviews", (req, res) => {
  res.json(interviews);
});

app.post("/interviews", (req, res) => {
  const interview = { id: Date.now(), ...req.body };
  interviews.push(interview);
  res.json(interview);
});

// 🚀 Start Server
app.listen(PORT, () =>
  console.log(`✅ Server running at http://localhost:${PORT}`)
);

