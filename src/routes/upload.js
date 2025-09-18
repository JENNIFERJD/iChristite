// routes/upload.js
import express from "express";
import multer from "multer";
import { google } from "googleapis";
import { Readable } from "stream";
import path from "path";
import Interview from "../models/Interview.js";
import Recording from "../models/Recording.js";
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// ✅ Load env vars
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = "http://localhost:3000/oauth2callback"; // must match config
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;
const DRIVE_FOLDER_ID = "1U3sipuGtc86LunOct_O0HCLs7xnkF1we"; // Main shared folder

// ✅ Setup OAuth2 client
const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });

const drive = google.drive({ version: "v3", auth: oAuth2Client });

// 🔧 Utility: sanitize folder names
function sanitizeName(name) {
  return name
    .trim()
    .replace(/\s+/g, "_")           // spaces → underscores
    .replace(/[^a-zA-Z0-9_-]/g, ""); // keep only safe chars
}

// 🔧 Ensure candidate subfolder exists
async function getOrCreateCandidateFolder(candidateName, token) {
  const safeCandidateName = sanitizeName(candidateName || "Unknown");
  const nestedFolderName = `${safeCandidateName}_${token}`;

  const folderQuery = `'${DRIVE_FOLDER_ID}' in parents and name='${nestedFolderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const folderList = await drive.files.list({ q: folderQuery, fields: "files(id, name)" });

  if (folderList.data.files.length > 0) {
    return folderList.data.files[0].id;
  }

  const folderMetadata = {
    name: nestedFolderName,
    mimeType: "application/vnd.google-apps.folder",
    parents: [DRIVE_FOLDER_ID],
  };

  const createdFolder = await drive.files.create({ resource: folderMetadata, fields: "id" });
  return createdFolder.data.id;
}

// ==================
// UPLOAD ROUTE
// ==================
router.post("/upload/:token", upload.single("recording"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No recording file" });

    const { token } = req.params;
    const { questionIndex, questionText, duration } = req.body;

    // Find interview in-progress
    const interview = await Interview.findOne({ token, status: "in_progress" });
    if (!interview) {
      return res.status(404).json({ error: "Interview not found or not in progress" });
    }

    const candidateName = interview.candidate?.name || "Unknown";
    const candidateFolderId = await getOrCreateCandidateFolder(candidateName, token);

    // Build file name
    const timestamp = Date.now();
    const fileExtension = path.extname(req.file.originalname) || ".webm";
    const fileName = `${interview._id}_q${questionIndex}_${timestamp}${fileExtension}`;

    // ✅ Upload to Drive inside candidate’s folder
    const fileMetadata = {
      name: fileName,
      parents: [candidateFolderId],
    };

    const media = {
      mimeType: req.file.mimetype,
      body: Readable.from(req.file.buffer),
    };

    const driveResponse = await drive.files.create({
      resource: fileMetadata,
      media,
      fields: "id, webViewLink",
    });

    // ✅ Make file public (anyone with link can view)
    await drive.permissions.create({
      fileId: driveResponse.data.id,
      requestBody: { role: "reader", type: "anyone" },
    });

    // ✅ Save metadata in DB
    const recording = new Recording({
      interview: interview._id,
      questionIndex: parseInt(questionIndex, 10),
      questionText:"we need to add text",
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
    console.error("❌ Upload failed:", err.message);
    res.status(500).json({ error: "Upload failed", details: err.message });
  }
});

// Your GET route with proper error handling
router.get("/:token", authenticate, async (req, res) => {
  try {
    const { token } = req.params;
    console.log(`Fetching recordings for token: ${token}`);

    // Trim token to handle whitespace issues
    const cleanToken = token.trim();
    
    // Find interview by token
    const interview = await Interview.findOne({ token: cleanToken });
    if (!interview) {
      console.log(`Interview not found for token: ${cleanToken}`);
      return res.status(404).json({ 
        success: false, 
        error: "Interview not found" 
      });
    }

    console.log(`Found interview with _id: ${interview._id}`);

    // Find recordings by interview._id
    const recordings = await Recording.find({ interview: interview._id })
      .sort({ questionIndex: 1 })
      .select('questionIndex questionText fileUrl fileName fileSize duration mimeType status createdAt');

    console.log(`Found ${recordings.length} recordings`);

    if (!recordings.length) {
      return res.status(404).json({ 
        success: false, 
        message: "No recordings found for this interview" 
      });
    }

    res.json({
      success: true,
      count: recordings.length,
      recordings: recordings.map(recording => ({
        questionIndex: recording.questionIndex,
        questionText: recording.questionText,
        fileUrl: recording.fileUrl,
        fileName: recording.fileName,
        fileSize: recording.fileSize,
        duration: recording.duration,
        mimeType: recording.mimeType,
        status: recording.status,
        uploadedAt: recording.createdAt
      }))
    });

  } catch (error) {
    console.error("Error fetching recordings:", error);
    res.status(500).json({ 
      success: false, 
      error: "Failed to fetch recordings",
      details: error.message 
    });
  }
});



export default router;
