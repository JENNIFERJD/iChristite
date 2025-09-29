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


// routes/upload.js - FULLY CORRECTED for Prisma
import express from "express";
import multer from "multer";
import { google } from "googleapis";
import { Readable } from "stream";
import path from "path";
import { authenticate } from "../middleware/auth.js";
import { PrismaClient } from '@prisma/client';
import { GoogleAuth } from 'google-auth-library';


const prisma = new PrismaClient();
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

function makeOAuthClient() {
  assertEnvOrThrow();
  const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
  oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
  return oAuth2Client;
}

// Service Account setup
function createServiceAccountClient() {
  const auth = new GoogleAuth({
    keyFile: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH, // Path to service account JSON
    scopes: ['https://www.googleapis.com/auth/drive.file']
  });
  
  return google.drive({ version: 'v3', auth });
}

function sanitizeName(name) {
  return (name || "")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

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
// Video upload route - FINAL FIX
// ==================
router.post("/upload/:token", upload.single("recording"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No recording file" });

    const { token } = req.params;
    const { questionIndex, questionText, duration } = req.body;

    console.log(`🎥 Upload attempt - Token: ${token}, Question: ${questionIndex}`);

    // ✅ Find interview using Prisma
    const interview = await prisma.interview.findUnique({
      where: { token },
      include: {
        job: {
          include: {
            questions: { orderBy: { questionOrder: 'asc' } }
          }
        }
      }
    });

    // ✅ Check status with enum values
    if (!interview) {
      console.log(`❌ No interview found for token: ${token}`);
      return res.status(404).json({ error: "Interview not found" });
    }

    if (interview.status !== 'IN_PROGRESS') {
      console.log(`❌ Interview status is ${interview.status}, expected IN_PROGRESS`);
      return res.status(404).json({ error: `Interview is ${interview.status.toLowerCase()}, must be in progress` });
    }

    console.log(`✅ Interview found: ID ${interview.id}, Status: ${interview.status}`);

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
    

    // ✅ Use correct Prisma field names
    // const drive = createServiceAccountClient();
    const candidateName = interview.candidateName || "Unknown";
    const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

    // ✅ Build safe file name (fixed the questionText issue)
    const ts = Date.now();
    const ext = path.extname(req.file.originalname || "") || ".webm";
    const qIndex = parseInt(questionIndex ?? "0", 10);
    const safeQuestionText = (questionText || `question_${qIndex}`).replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `${interview.id}_q${qIndex}_${safeQuestionText}_${ts}${ext}`;

    console.log(`📁 Uploading file: ${fileName}`);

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

    console.log(`🔗 Drive upload successful: ${driveResponse.data.id}`);

    // ✅ Save recording with Prisma
    const recording = await prisma.recording.create({
      data: {
        interviewId: interview.id,
        questionIndex: qIndex,
        questionText: questionText || interview.job.questions[qIndex]?.text || `Question ${qIndex + 1}`,
        fileUrl: driveResponse.data.webViewLink,
        fileName,
        fileSize: req.file.size,
        duration: duration ? parseFloat(duration) : null,
        mimeType: req.file.mimetype,
        status: 'COMPLETED',
      }
    });

    console.log(`💾 Database save successful: Recording ID ${recording.id}`);

    res.json({
      message: "✅ Uploaded successfully",
      link: driveResponse.data.webViewLink,
      fileId: driveResponse.data.id,
      recording: {
        id: recording.id,
        questionIndex: recording.questionIndex,
        fileName: recording.fileName,
        fileSize: recording.fileSize,
        uploadedAt: recording.createdAt
      }
    });
  } catch (err) {
    // ✅ Better error handling
    console.error("❌ Upload failed:", {
      error: err.message,
      stack: err.stack,
      response: err.response?.data
    });
    
    const detail = err.response?.data || err.message || String(err);
    const status = err.status || 500;
    res.status(status).json({ error: "Upload failed", details: detail });
  }
});


// ===================
// Resume upload route - CORRECTED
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

    // ✅ Find interview using Prisma
    const interview = await prisma.interview.findUnique({
      where: { token }
    });

    // ✅ Check valid status for resume upload
    if (!interview || !['PENDING', 'IN_PROGRESS'].includes(interview.status)) {
      return res.status(404).json({ error: "Interview not found or cannot upload resume at this stage" });
    }

    // OAuth preflight
    const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
    oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
    try {
      await oAuth2Client.getAccessToken();
    } catch (err) {
      console.error("OAuth refresh failed:", err.response?.data || err.message);
      return res.status(401).json({ error: "Google OAuth invalid_grant", details: err.response?.data || err.message });
    }
    const drive = google.drive({ version: "v3", auth: oAuth2Client });

    // ✅ Use correct Prisma field
    const candidateName = interview.candidateName || "Unknown";
    const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

    // ✅ Use interview.id
    const ts = Date.now();
    const fileName = `${interview.id}_resume_${ts}${ext}`;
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

    // ✅ Update interview with resume info using Prisma
    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data: {
        resumeFileId: driveResponse.data.id,
        resumeFileUrl: driveResponse.data.webViewLink,
        resumeFileName: req.file.originalname,
        resumeFileSize: req.file.size,
        resumeMimeType: req.file.mimetype,
        resumeUploadedAt: new Date(),
      }
    });

    return res.json({
      message: "✅ Resume uploaded successfully",
      link: driveResponse.data.webViewLink,
      fileId: driveResponse.data.id,
      resume: {
        id: updatedInterview.resumeFileId,
        url: updatedInterview.resumeFileUrl,
        name: updatedInterview.resumeFileName,
        size: updatedInterview.resumeFileSize,
        uploadedAt: updatedInterview.resumeUploadedAt
      }
    });
  } catch (err) {
    const detail = err.response?.data || err.message || String(err);
    console.error("❌ Resume upload failed:", detail);
    return res.status(500).json({ error: "Resume upload failed", details: detail });
  }
});

// ==================
// GET recordings route - CORRECTED
// ==================
router.get("/:token", authenticate, async (req, res) => {
  try {
    const cleanToken = String(req.params.token || "").trim();
    
    // ✅ Find interview using Prisma with recordings included
    const interview = await prisma.interview.findUnique({
      where: { token: cleanToken },
      include: {
        recordings: {
          orderBy: { questionIndex: 'asc' }
        }
      }
    });

    if (!interview) {
      return res.status(404).json({ success: false, error: "Interview not found" });
    }

    if (!interview.recordings.length) {
      return res.status(404).json({ success: false, message: "No recordings found for this interview" });
    }

    res.json({
      success: true,
      count: interview.recordings.length,
      recordings: interview.recordings.map(r => ({
        id: r.id,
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

// =======================
// GET resume metadata route - CORRECTED
// =======================
router.get("/resume/:token", authenticate, async (req, res) => {
  try {
    const token = String(req.params.token || "").trim();
    
    // ✅ Find interview using Prisma (not update!)
    const interview = await prisma.interview.findUnique({
      where: { token },
      select: {
        resumeFileId: true,
        resumeFileUrl: true,
        resumeFileName: true,
        resumeFileSize: true,
        resumeMimeType: true,
        resumeUploadedAt: true,
      }
    });

    if (!interview) {
      return res.status(404).json({ error: "Interview not found" });
    }
    if (!interview.resumeFileId) {
      return res.status(404).json({ error: "No resume uploaded" });
    }

    return res.json({ 
      success: true, 
      resume: {
        id: interview.resumeFileId,
        url: interview.resumeFileUrl,
        name: interview.resumeFileName,
        size: interview.resumeFileSize,
        mimeType: interview.resumeMimeType,
        uploadedAt: interview.resumeUploadedAt
      }
    });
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