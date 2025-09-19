// // routes/upload.js
// import express from "express";
// import multer from "multer";
// import { google } from "googleapis";
// import { Readable } from "stream";
// import path from "path";
// import Interview from "../models/Interview.js";
// import Recording from "../models/Recording.js";
// import { authenticate } from '../middleware/auth.js';

// const router = express.Router();
// const upload = multer({ storage: multer.memoryStorage() });

// // ✅ Load env vars
// const CLIENT_ID = process.env.CLIENT_ID;
// const CLIENT_SECRET = process.env.CLIENT_SECRET;
// const REDIRECT_URI = "http://localhost:3000/oauth2callback"; // must match config
// const REFRESH_TOKEN = process.env.REFRESH_TOKEN;
// const DRIVE_FOLDER_ID = "1U3sipuGtc86LunOct_O0HCLs7xnkF1we"; // Main shared folder

// // ✅ Setup OAuth2 client
// const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
// oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });

// const drive = google.drive({ version: "v3", auth: oAuth2Client });

// // 🔧 Utility: sanitize folder names
// function sanitizeName(name) {
//   return name
//     .trim()
//     .replace(/\s+/g, "_")           // spaces → underscores
//     .replace(/[^a-zA-Z0-9_-]/g, ""); // keep only safe chars
// }

// // 🔧 Ensure candidate subfolder exists
// async function getOrCreateCandidateFolder(candidateName, token) {
//   const safeCandidateName = sanitizeName(candidateName || "Unknown");
//   const nestedFolderName = `${safeCandidateName}_${token}`;

//   const folderQuery = `'${DRIVE_FOLDER_ID}' in parents and name='${nestedFolderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
//   const folderList = await drive.files.list({ q: folderQuery, fields: "files(id, name)" });

//   if (folderList.data.files.length > 0) {
//     return folderList.data.files[0].id;
//   }

//   const folderMetadata = {
//     name: nestedFolderName,
//     mimeType: "application/vnd.google-apps.folder",
//     parents: [DRIVE_FOLDER_ID],
//   };

//   const createdFolder = await drive.files.create({ resource: folderMetadata, fields: "id" });
//   return createdFolder.data.id;
// }

// // ==================
// // UPLOAD ROUTE
// // ==================
// router.post("/upload/:token", upload.single("recording"), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ error: "No recording file" });

//     const { token } = req.params;
//     const { questionIndex, questionText, duration } = req.body;

//     // Find interview in-progress
//     const interview = await Interview.findOne({ token, status: "in_progress" });
//     if (!interview) {
//       return res.status(404).json({ error: "Interview not found or not in progress" });
//     }

//     const candidateName = interview.candidate?.name || "Unknown";
//     const candidateFolderId = await getOrCreateCandidateFolder(candidateName, token);

//     // Build file name
//     const timestamp = Date.now();
//     const fileExtension = path.extname(req.file.originalname) || ".webm";
//     const fileName = `${interview._id}_q${questionIndex}_${timestamp}${fileExtension}`;

//     // ✅ Upload to Drive inside candidate’s folder
//     const fileMetadata = {
//       name: fileName,
//       parents: [candidateFolderId],
//     };

//     const media = {
//       mimeType: req.file.mimetype,
//       body: Readable.from(req.file.buffer),
//     };

//     const driveResponse = await drive.files.create({
//       resource: fileMetadata,
//       media,
//       fields: "id, webViewLink",
//     });

//     // ✅ Make file public (anyone with link can view)
//     await drive.permissions.create({
//       fileId: driveResponse.data.id,
//       requestBody: { role: "reader", type: "anyone" },
//     });

//     // ✅ Save metadata in DB
//     const recording = new Recording({
//       interview: interview._id,
//       questionIndex: parseInt(questionIndex, 10),
//       questionText:"we need to add text",
//       fileUrl: driveResponse.data.webViewLink,
//       fileName,
//       fileSize: req.file.size,
//       duration: duration ? parseFloat(duration) : null,
//       mimeType: req.file.mimetype,
//       status: "completed",
//     });

//     await recording.save();

//     res.json({
//       message: "✅ Uploaded successfully",
//       link: driveResponse.data.webViewLink,
//       fileId: driveResponse.data.id,
//     });
//   } catch (err) {
//     console.error("❌ Upload failed:", err.message);
//     res.status(500).json({ error: "Upload failed", details: err.message });
//   }
// });

// // Your GET route with proper error handling
// router.get("/:token", authenticate, async (req, res) => {
//   try {
//     const { token } = req.params;
//     console.log(`Fetching recordings for token: ${token}`);

//     // Trim token to handle whitespace issues
//     const cleanToken = token.trim();
    
//     // Find interview by token
//     const interview = await Interview.findOne({ token: cleanToken });
//     if (!interview) {
//       console.log(`Interview not found for token: ${cleanToken}`);
//       return res.status(404).json({ 
//         success: false, 
//         error: "Interview not found" 
//       });
//     }

//     console.log(`Found interview with _id: ${interview._id}`);

//     // Find recordings by interview._id
//     const recordings = await Recording.find({ interview: interview._id })
//       .sort({ questionIndex: 1 })
//       .select('questionIndex questionText fileUrl fileName fileSize duration mimeType status createdAt');

//     console.log(`Found ${recordings.length} recordings`);

//     if (!recordings.length) {
//       return res.status(404).json({ 
//         success: false, 
//         message: "No recordings found for this interview" 
//       });
//     }

//     res.json({
//       success: true,
//       count: recordings.length,
//       recordings: recordings.map(recording => ({
//         questionIndex: recording.questionIndex,
//         questionText: recording.questionText,
//         fileUrl: recording.fileUrl,
//         fileName: recording.fileName,
//         fileSize: recording.fileSize,
//         duration: recording.duration,
//         mimeType: recording.mimeType,
//         status: recording.status,
//         uploadedAt: recording.createdAt
//       }))
//     });

//   } catch (error) {
//     console.error("Error fetching recordings:", error);
//     res.status(500).json({ 
//       success: false, 
//       error: "Failed to fetch recordings",
//       details: error.message 
//     });
//   }
// });



// export default router;


// routes/upload.js
import express from "express";
import multer from "multer";
import { google } from "googleapis";
import { Readable } from "stream";
import path from "path";
import Interview from "../models/Interview.js";
import Recording from "../models/Recording.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Env validation
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI || "http://localhost:3000/oauth2callback";
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;
const DRIVE_FOLDER_ID = process.env.DRIVE_FOLDER_ID || "1U3sipuGtc86LunOct_O0HCLs7xnkF1we";

function assertEnvOrThrow() {
  const missing = [];
  if (!CLIENT_ID) missing.push("CLIENT_ID");
  if (!CLIENT_SECRET) missing.push("CLIENT_SECRET");
  if (!REDIRECT_URI) missing.push("REDIRECT_URI");
  if (!REFRESH_TOKEN) missing.push("REFRESH_TOKEN");
  if (missing.length) {
    const msg = `Missing env: ${missing.join(", ")}`;
    throw Object.assign(new Error(msg), { status: 500 });
  }
}

// OAuth client factory
function makeOAuthClient() {
  assertEnvOrThrow();
  const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
  oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
  return oAuth2Client;
}

// Utilities
function sanitizeName(name) {
  return (name || "")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

// Ensure candidate folder exists (Drive client is passed in)
async function getOrCreateCandidateFolder(drive, candidateName, token) {
  if (!drive?.files) throw new Error("Drive client not initialized");
  const safeCandidateName = sanitizeName(candidateName || "Unknown");
  const nestedFolderName = `${safeCandidateName}_${token}`;

  const folderQuery = `'${DRIVE_FOLDER_ID}' in parents and name='${nestedFolderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const folderList = await drive.files.list({ q: folderQuery, fields: "files(id, name)" });
  if (folderList.data.files?.length) return folderList.data.files[0].id;

  const folderMetadata = {
    name: nestedFolderName,
    mimeType: "application/vnd.google-apps.folder",
    parents: [DRIVE_FOLDER_ID],
  };
  const createdFolder = await drive.files.create({ resource: folderMetadata, fields: "id" });
  return createdFolder.data.id;
}

// ==================
// Video upload route
// ==================
router.post("/upload/:token", upload.single("recording"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No recording file" });

    const { token } = req.params;
    const { questionIndex, questionText, duration } = req.body;

    // Find interview in progress
    const interview = await Interview.findOne({ token, status: "in_progress" });
    if (!interview) {
      return res.status(404).json({ error: "Interview not found or not in progress" });
    }

    // OAuth preflight
    let oAuth2Client;
    try {
      oAuth2Client = makeOAuthClient();
      await oAuth2Client.getAccessToken();
    } catch (err) {
      console.error("OAuth refresh failed:", err.response?.data || err.message);
      const msg = err.response?.data || err.message || "invalid_grant";
      return res.status(401).json({ error: "Google OAuth invalid_grant", details: msg });
    }
    const drive = google.drive({ version: "v3", auth: oAuth2Client });

    // Candidate folder (pass drive)
    const candidateName = interview.candidate?.name || "Unknown";
    const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

    // Build file name
    const ts = Date.now();
    const ext = path.extname(req.file.originalname || "") || ".webm";
    const fileName = `${interview._id}_q${parseInt(questionIndex ?? "0", 10)}_${ts}${ext}`;

    // Upload to Drive
    const fileMetadata = { name: fileName, parents: [candidateFolderId] };
    const media = { mimeType: req.file.mimetype, body: Readable.from(req.file.buffer) };
    const driveResponse = await drive.files.create({
      resource: fileMetadata,
      media,
      fields: "id, webViewLink",
      supportsAllDrives: true,
    });

    // Link-shareable
    await drive.permissions.create({
      fileId: driveResponse.data.id,
      requestBody: { role: "reader", type: "anyone" },
    });

    // Save DB record
    const recording = new Recording({
      interview: interview._id,
      questionIndex: parseInt(questionIndex ?? "0", 10),
      questionText: questionText || "",
      fileUrl: driveResponse.data.webViewLink,
      fileName,
      fileSize: req.file.size,
      duration: duration ? parseFloat(duration) : null,
      mimeType: req.file.mimetype,
      status: "completed",
    });
    await recording.save();

    res.json({
      message: "✅ Uploaded successfully",
      link: driveResponse.data.webViewLink,
      fileId: driveResponse.data.id,
    });
  } catch (err) {
    const detail = err.response?.data || err.message || String(err);
    console.error("❌ Upload failed:", detail);
    const status = err.status || 500;
    res.status(status).json({ error: "Upload failed", details: detail });
  }
});

// ===================
// Resume upload route
// ===================
router.post("/resume/:token", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No resume file" });

    const { token } = req.params;

    // Validate PDF/DOC/DOCX up to 10MB
    const maxBytes = 10 * 1024 * 1024;
    const allowedExt = [".pdf", ".doc", ".docx"];
    const allowedMime = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const ext = (path.extname(req.file.originalname || "") || "").toLowerCase();
    if (!allowedExt.includes(ext) || !allowedMime.includes(req.file.mimetype)) {
      return res.status(400).json({ error: "Invalid file type. Allowed: PDF, DOC, DOCX" });
    }
    if (req.file.size > maxBytes) {
      return res.status(400).json({ error: "File too large. Max 10MB" });
    }

    // Find interview in progress
    const interview = await Interview.findOne({ token, status: "in_progress" });
    if (!interview) {
      return res.status(404).json({ error: "Interview not found or not in progress" });
    }

    // OAuth preflight
    const oAuth2Client = new google.auth.OAuth2(
      CLIENT_ID,
      CLIENT_SECRET,
      REDIRECT_URI
    );
    oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
    try {
      await oAuth2Client.getAccessToken();
    } catch (err) {
      console.error("OAuth refresh failed:", err.response?.data || err.message);
      return res.status(401).json({ error: "Google OAuth invalid_grant", details: err.response?.data || err.message });
    }
    const drive = google.drive({ version: "v3", auth: oAuth2Client });

    // Reuse the existing candidate folder (PASS drive here — this was the bug)
    const candidateName = interview.candidate?.name || "Unknown";
    const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

    // Upload resume into the candidate folder
    const ts = Date.now();
    const fileName = `${interview._id}_resume_${ts}${ext}`;
    const fileMetadata = { name: fileName, parents: [candidateFolderId] };
    const media = { mimeType: req.file.mimetype, body: Readable.from(req.file.buffer) };
    const driveResponse = await drive.files.create({
      resource: fileMetadata,
      media,
      fields: "id, webViewLink",
      supportsAllDrives: true,
    });

    // Link-shareable
    await drive.permissions.create({
      fileId: driveResponse.data.id,
      requestBody: { role: "reader", type: "anyone" },
    });

    // Persist on Interview (single resume approach)
    interview.set("resume", {
      fileId: driveResponse.data.id,
      fileUrl: driveResponse.data.webViewLink,
      fileName,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedAt: new Date(),
    });
    await interview.save();

    return res.json({
      message: "✅ Resume uploaded successfully",
      link: driveResponse.data.webViewLink,
      fileId: driveResponse.data.id,
    });
  } catch (err) {
    const detail = err.response?.data || err.message || String(err);
    console.error("❌ Resume upload failed:", detail);
    return res.status(500).json({ error: "Resume upload failed", details: detail });
  }
});

// GET route 
router.get("/:token", authenticate, async (req, res) => {
  try {
    const cleanToken = String(req.params.token || "").trim();
    const interview = await Interview.findOne({ token: cleanToken });
    if (!interview) {
      return res.status(404).json({ success: false, error: "Interview not found" });
    }

    const recordings = await Recording.find({ interview: interview._id })
      .sort({ questionIndex: 1 })
      .select("questionIndex questionText fileUrl fileName fileSize duration mimeType status createdAt");

    if (!recordings.length) {
      return res.status(404).json({ success: false, message: "No recordings found for this interview" });
    }

    res.json({
      success: true,
      count: recordings.length,
      recordings: recordings.map(r => ({
        questionIndex: r.questionIndex,
        questionText: r.questionText,
        fileUrl: r.fileUrl,
        fileName: r.fileName,
        fileSize: r.fileSize,
        duration: r.duration,
        mimeType: r.mimeType,
        status: r.status,
        uploadedAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("Error fetching recordings:", error);
    res.status(500).json({ success: false, error: "Failed to fetch recordings", details: error.message });
  }
});


// Read resume metadata for an interview token
router.get("/resume/:token", authenticate, async (req, res) => {
  try {
    const token = String(req.params.token || "").trim();
    const interview = await Interview.findOne({ token });
    if (!interview) {
      return res.status(404).json({ error: "Interview not found" });
    }
    if (!interview.resume) {
      return res.status(404).json({ error: "No resume uploaded" });
    }
    return res.json({ success: true, resume: interview.resume });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch resume", details: err.message });
  }
});


export default router;




// In Google OAuth, a refresh token in Production has no fixed lifetime and can work indefinitely, but it can stop working if revoked, rotated, unused for long periods, or if the consent screen is in Testing where tokens expire after 7 days.

// Key timelines
// Production consent screen: Refresh tokens are long‑lived with no preset expiry, but applications must handle the possibility they stop working due to revocation or other events.

// Testing consent screen (External): Refresh tokens expire after 7 days, causing “invalid_grant” unless reauthorized.

// OAuth Playground: Tokens generated there are often revoked within about 24 hours and should not be used for production flows.

// Inactivity and revocation: Tokens may stop working if unused for extended periods or after user actions like password reset or manual revocation