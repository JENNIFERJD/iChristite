
// // routes/upload.js - FULLY CORRECTED for Prisma
// import express from "express";
// import multer from "multer";
// import { google } from "googleapis";
// import { Readable } from "stream";
// import path from "path";
// import { authenticate } from "../middleware/auth.js";
// import { PrismaClient } from '@prisma/client';
// import { GoogleAuth } from 'google-auth-library';


// const prisma = new PrismaClient();
// const router = express.Router();
// const upload = multer({ storage: multer.memoryStorage() });

// // Env validation
// const CLIENT_ID = process.env.CLIENT_ID;
// const CLIENT_SECRET = process.env.CLIENT_SECRET;
// const REDIRECT_URI = process.env.REDIRECT_URI || "http://localhost:3000/oauth2callback";
// const REFRESH_TOKEN = process.env.REFRESH_TOKEN;
// const DRIVE_FOLDER_ID = process.env.DRIVE_FOLDER_ID || "1U3sipuGtc86LunOct_O0HCLs7xnkF1we";

// function assertEnvOrThrow() {
//   const missing = [];
//   if (!CLIENT_ID) missing.push("CLIENT_ID");
//   if (!CLIENT_SECRET) missing.push("CLIENT_SECRET");
//   if (!REDIRECT_URI) missing.push("REDIRECT_URI");
//   if (!REFRESH_TOKEN) missing.push("REFRESH_TOKEN");
//   if (missing.length) {
//     const msg = `Missing env: ${missing.join(", ")}`;
//     throw Object.assign(new Error(msg), { status: 500 });
//   }
// }

// function makeOAuthClient() {
//   assertEnvOrThrow();
//   const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
//   oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
//   return oAuth2Client;
// }

// // Service Account setup
// function createServiceAccountClient() {
//   const auth = new GoogleAuth({
//     keyFile: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH, // Path to service account JSON
//     scopes: ['https://www.googleapis.com/auth/drive.file']
//   });
  
//   return google.drive({ version: 'v3', auth });
// }

// function sanitizeName(name) {
//   return (name || "")
//     .trim()
//     .replace(/\s+/g, "_")
//     .replace(/[^a-zA-Z0-9_-]/g, "");
// }

// async function getOrCreateCandidateFolder(drive, candidateName, token) {
//   if (!drive?.files) throw new Error("Drive client not initialized");
//   const safeCandidateName = sanitizeName(candidateName || "Unknown");
//   const nestedFolderName = `${safeCandidateName}_${token}`;

//   const folderQuery = `'${DRIVE_FOLDER_ID}' in parents and name='${nestedFolderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
//   const folderList = await drive.files.list({ q: folderQuery, fields: "files(id, name)" });
//   if (folderList.data.files?.length) return folderList.data.files[0].id;

//   const folderMetadata = {
//     name: nestedFolderName,
//     mimeType: "application/vnd.google-apps.folder",
//     parents: [DRIVE_FOLDER_ID],
//   };
//   const createdFolder = await drive.files.create({ resource: folderMetadata, fields: "id" });
//   return createdFolder.data.id;
// }


// import { createClient } from '@deepgram/sdk';

// /**
//  * Transcribe video buffer using Deepgram directly
//  * @param {Buffer} buffer - Video file buffer
//  * @param {string} mimetype - File mime type
//  * @returns {Promise<string|null>} - Formatted transcription or null
//  */
// async function transcribeVideoBuffer(buffer, mimetype) {
//   try {
//     if (!process.env.DEEPGRAM_API_KEY) {
//       console.error('❌ DEEPGRAM_API_KEY not configured');
//       return null;
//     }

//     const deepgram = createClient(process.env.DEEPGRAM_API_KEY);
    
//     console.log('🎙️ Starting Deepgram transcription...');
//     const startTime = Date.now();
    
//     const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
//       buffer,
//       {
//         model: 'nova-3',
//         language: 'en',
//         punctuate: true,
//         diarize: true,
//         utterances: true,
//         smart_format: true
//       }
//     );

//     if (error) {
//       console.error('❌ Deepgram API error:', error);
//       return null;
//     }

//     // Extract transcript
//     const transcript = result.results.channels[0].alternatives[0].transcript;
    
//     if (!transcript || transcript.trim().length === 0) {
//       console.log('⚠️ Empty transcription received');
//       return null;
//     }

//     // Format into paragraphs (3 sentences each)
//     const sentences = transcript.trim().split(/(?<=[.!?])\s+/).filter(s => s.trim());
//     const paragraphs = [];
    
//     for (let i = 0; i < sentences.length; i += 3) {
//       const paragraph = sentences.slice(i, i + 3).join(' ').trim();
//       if (paragraph) {
//         paragraphs.push(paragraph);
//       }
//     }
    
//     const formattedTranscription = paragraphs.join('\n\n');
//     const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
//     console.log(`✅ Transcription completed in ${duration}s (${transcript.length} chars)`);
    
//     return formattedTranscription;
    
//   } catch (error) {
//     console.error('❌ Transcription error:', error.message);
//     return null;
//   }
// }



// // ==================
// // Video upload route - FINAL FIX
// // ==================
// // router.post("/upload/:token", upload.single("recording"), async (req, res) => {
// //   try {
// //     if (!req.file) return res.status(400).json({ error: "No recording file" });

// //     const { token } = req.params;
// //     const { questionIndex, questionText, duration } = req.body;

// //     console.log(`🎥 Upload attempt - Token: ${token}, Question: ${questionIndex}`);

// //     // ✅ Find interview using Prisma
// //     const interview = await prisma.interview.findUnique({
// //       where: { token },
// //       include: {
// //         job: {
// //           include: {
// //             questions: { orderBy: { questionOrder: 'asc' } }
// //           }
// //         }
// //       }
// //     });

// //     // ✅ Check status with enum values
// //     if (!interview) {
// //       console.log(`❌ No interview found for token: ${token}`);
// //       return res.status(404).json({ error: "Interview not found" });
// //     }

// //     if (interview.status !== 'IN_PROGRESS') {
// //       console.log(`❌ Interview status is ${interview.status}, expected IN_PROGRESS`);
// //       return res.status(404).json({ error: `Interview is ${interview.status.toLowerCase()}, must be in progress` });
// //     }

// //     console.log(`✅ Interview found: ID ${interview.id}, Status: ${interview.status}`);

// //     // OAuth preflight
// //     let oAuth2Client;
// //     try {
// //       oAuth2Client = makeOAuthClient();
// //       await oAuth2Client.getAccessToken();
// //     } catch (err) {
// //       console.error("OAuth refresh failed:", err.response?.data || err.message);
// //       const msg = err.response?.data || err.message || "invalid_grant";
// //       return res.status(401).json({ error: "Google OAuth invalid_grant", details: msg });
// //     }
// //     const drive = google.drive({ version: "v3", auth: oAuth2Client });
    

// //     // ✅ Use correct Prisma field names
// //     // const drive = createServiceAccountClient();
// //     const candidateName = interview.candidateName || "Unknown";
// //     const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

// //     // ✅ Build safe file name (fixed the questionText issue)
// //     const ts = Date.now();
// //     const ext = path.extname(req.file.originalname || "") || ".webm";
// //     const qIndex = parseInt(questionIndex ?? "0", 10);
// //     const safeQuestionText = (questionText || `question_${qIndex}`).replace(/[^a-zA-Z0-9]/g, '_');
// //     const fileName = `${interview.id}_q${qIndex}_${safeQuestionText}_${ts}${ext}`;

// //     console.log(`📁 Uploading file: ${fileName}`);

// //     // Upload to Drive
// //     const fileMetadata = { name: fileName, parents: [candidateFolderId] };
// //     const media = { mimeType: req.file.mimetype, body: Readable.from(req.file.buffer) };
// //     const driveResponse = await drive.files.create({
// //       resource: fileMetadata,
// //       media,
// //       fields: "id, webViewLink",
// //       supportsAllDrives: true,
// //     });

// //     // Link-shareable
// //     await drive.permissions.create({
// //       fileId: driveResponse.data.id,
// //       requestBody: { role: "reader", type: "anyone" },
// //     });

// //     console.log(`🔗 Drive upload successful: ${driveResponse.data.id}`);

// //     // ✅ Save recording with Prisma
// //     const recording = await prisma.recording.create({
// //       data: {
// //         interviewId: interview.id,
// //         questionIndex: qIndex,
// //         questionText: questionText || interview.job.questions[qIndex]?.text || `Question ${qIndex + 1}`,
// //         fileUrl: driveResponse.data.webViewLink,
// //         fileName,
// //         fileSize: req.file.size,
// //         duration: duration ? parseFloat(duration) : null,
// //         mimeType: req.file.mimetype,
// //         status: 'COMPLETED',
// //       }
// //     });

// //     console.log(`💾 Database save successful: Recording ID ${recording.id}`);

// //     res.json({
// //       message: "✅ Uploaded successfully",
// //       link: driveResponse.data.webViewLink,
// //       fileId: driveResponse.data.id,
// //       recording: {
// //         id: recording.id,
// //         questionIndex: recording.questionIndex,
// //         fileName: recording.fileName,
// //         fileSize: recording.fileSize,
// //         uploadedAt: recording.createdAt
// //       }
// //     });
// //   } catch (err) {
// //     // ✅ Better error handling
// //     console.error("❌ Upload failed:", {
// //       error: err.message,
// //       stack: err.stack,
// //       response: err.response?.data
// //     });
    
// //     const detail = err.response?.data || err.message || String(err);
// //     const status = err.status || 500;
// //     res.status(status).json({ error: "Upload failed", details: detail });
// //   }
// // });




// router.post('/upload/:token', upload.single('recording'), async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ error: 'No recording file' });
//     }

//     const { token } = req.params;
//     const { questionIndex, questionText, duration } = req.body;

//     // Find interview
//     const interview = await prisma.interview.findUnique({
//       where: { token },
//       include: {
//         job: {
//           include: {
//             questions: { orderBy: { questionOrder: 'asc' } }
//           }
//         }
//       }
//     });

//     if (!interview || interview.status !== 'IN_PROGRESS') {
//       return res.status(404).json({ error: 'Interview not found or not in progress' });
//     }

//     // **NEW: Transcribe video BEFORE uploading**
//     console.log('🎙️ Transcribing video...');
//     const transcription = await transcribeVideoBuffer(req.file.buffer, req.file.mimetype);
//     console.log('Transcription result:', transcription ? transcription.slice(0, 100) + '...' : 'No transcription');
//     console.log('✅ Transcription completed');

//     // Setup Drive client
//     const oAuth2Client = makeOAuthClient();
//     const drive = google.drive({ version: 'v3', auth: oAuth2Client });

//     const safeCandidate = sanitizeName(interview.candidateName || 'Unknown');
//     const candidateFolderId = await getOrCreateCandidateFolder(drive, safeCandidate, token);

//     // Build file name
//     const ts = Date.now();
//     const ext = path.extname(req.file.originalname) || '.webm';
//     const qIndex = parseInt(questionIndex ?? 0, 10);
//     const safeQuestionText = (questionText || `question${qIndex}`).replace(/[^a-zA-Z0-9]/g, '_');
//     const fileName = `${safeCandidate}_${ts}_q${qIndex}${ext}`;

//     console.log('📤 Uploading to Google Drive...');
    
//     // Upload video to Drive
//     const fileMetadata = {
//       name: fileName,
//       parents: [candidateFolderId]
//     };
    
//     const media = {
//       mimeType: req.file.mimetype,
//       body: Readable.from(req.file.buffer)
//     };

//     const driveResponse = await drive.files.create({
//       resource: fileMetadata,
//       media,
//       fields: 'id, webViewLink'
//     });

//     // Make file public
//     await drive.permissions.create({
//       fileId: driveResponse.data.id,
//       requestBody: {
//         role: 'reader',
//         type: 'anyone'
//       }
//     });

//     console.log('✅ Video uploaded successfully');

//     // **NEW: Save with transcription**
//     const recording = await prisma.recording.create({
//       data: {
//         interviewId: interview.id,
//         questionIndex: qIndex,
//         questionText: questionText || interview.job.questions[qIndex]?.text || `Question ${qIndex + 1}`,
//         fileUrl: driveResponse.data.webViewLink,
//         fileName,
//         fileSize: req.file.size,
//         duration: duration ? parseFloat(duration) : null,
//         mimeType: req.file.mimetype,
//         transcription: transcription, // **SAVE TRANSCRIPTION**
//         status: 'COMPLETED'
//       }
//     });

//     console.log('✅ Saved to database with transcription');

//     res.json({
//       message: 'Uploaded successfully',
//       link: driveResponse.data.webViewLink,
//       fileId: driveResponse.data.id,
//       transcription: transcription, // **RETURN TRANSCRIPTION**
//       recording: {
//         id: recording.id,
//         questionIndex: recording.questionIndex,
//         fileName: recording.fileName,
//         fileSize: recording.fileSize,
//         uploadedAt: recording.createdAt
//       }
//     });

//   } catch (err) {
//     console.error('Upload failed:', err.message);
//     res.status(500).json({ 
//       error: 'Upload failed', 
//       details: err.message 
//     });
//   }
// });


// // ===================
// // Resume upload route - CORRECTED
// // ===================
// router.post("/resume/:token", upload.single("resume"), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ error: "No resume file" });

//     const { token } = req.params;

//     // Validate PDF/DOC/DOCX up to 10MB
//     const maxBytes = 10 * 1024 * 1024;
//     const allowedExt = [".pdf", ".doc", ".docx"];
//     const allowedMime = [
//       "application/pdf",
//       "application/msword",
//       "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
//     ];
//     const ext = (path.extname(req.file.originalname || "") || "").toLowerCase();
//     if (!allowedExt.includes(ext) || !allowedMime.includes(req.file.mimetype)) {
//       return res.status(400).json({ error: "Invalid file type. Allowed: PDF, DOC, DOCX" });
//     }
//     if (req.file.size > maxBytes) {
//       return res.status(400).json({ error: "File too large. Max 10MB" });
//     }

//     // ✅ Find interview using Prisma
//     const interview = await prisma.interview.findUnique({
//       where: { token }
//     });

//     // ✅ Check valid status for resume upload
//     if (!interview || !['PENDING', 'IN_PROGRESS'].includes(interview.status)) {
//       return res.status(404).json({ error: "Interview not found or cannot upload resume at this stage" });
//     }

//     // OAuth preflight
//     const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
//     oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
//     try {
//       await oAuth2Client.getAccessToken();
//     } catch (err) {
//       console.error("OAuth refresh failed:", err.response?.data || err.message);
//       return res.status(401).json({ error: "Google OAuth invalid_grant", details: err.response?.data || err.message });
//     }
//     const drive = google.drive({ version: "v3", auth: oAuth2Client });

//     // ✅ Use correct Prisma field
//     const candidateName = interview.candidateName || "Unknown";

//     const safeCandidate = sanitizeName(candidateName);
//     const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

//     // ✅ Use interview.id
//     const ts = Date.now();
//     const fileName = `${safeCandidate}_resume_${ts}${ext}`;
//     const fileMetadata = { name: fileName, parents: [candidateFolderId] };
//     const media = { mimeType: req.file.mimetype, body: Readable.from(req.file.buffer) };
//     const driveResponse = await drive.files.create({
//       resource: fileMetadata,
//       media,
//       fields: "id, webViewLink",
//       supportsAllDrives: true,
//     });

//     // Link-shareable
//     await drive.permissions.create({
//       fileId: driveResponse.data.id,
//       requestBody: { role: "reader", type: "anyone" },
//     });

//     // ✅ Update interview with resume info using Prisma
//     const updatedInterview = await prisma.interview.update({
//       where: { id: interview.id },
//       data: {
//         resumeFileId: driveResponse.data.id,
//         resumeFileUrl: driveResponse.data.webViewLink,
//         resumeFileName: req.file.originalname,
//         resumeFileSize: req.file.size,
//         resumeMimeType: req.file.mimetype,
//         resumeUploadedAt: new Date(),
//       }
//     });

//     return res.json({
//       message: "✅ Resume uploaded successfully",
//       link: driveResponse.data.webViewLink,
//       fileId: driveResponse.data.id,
//       resume: {
//         id: updatedInterview.resumeFileId,
//         url: updatedInterview.resumeFileUrl,
//         name: updatedInterview.resumeFileName,
//         size: updatedInterview.resumeFileSize,
//         uploadedAt: updatedInterview.resumeUploadedAt
//       }
//     });
//   } catch (err) {
//     const detail = err.response?.data || err.message || String(err);
//     console.error("❌ Resume upload failed:", detail);
//     return res.status(500).json({ error: "Resume upload failed", details: detail });
//   }
// });

// // ==================
// // GET recordings route - CORRECTED
// // ==================
// router.get("/:token", authenticate, async (req, res) => {
//   try {
//     const cleanToken = String(req.params.token || "").trim();
    
//     // ✅ Find interview using Prisma with recordings included
//     const interview = await prisma.interview.findUnique({
//       where: { token: cleanToken },
//       include: {
//         recordings: {
//           orderBy: { questionIndex: 'asc' }
//         }
//       }
//     });

//     if (!interview) {
//       return res.status(404).json({ success: false, error: "Interview not found" });
//     }

//     if (!interview.recordings.length) {
//       return res.status(404).json({ success: false, message: "No recordings found for this interview" });
//     }

//     res.json({
//       success: true,
//       count: interview.recordings.length,
//       recordings: interview.recordings.map(r => ({
//         id: r.id,
//         questionIndex: r.questionIndex,
//         questionText: r.questionText,
//         fileUrl: r.fileUrl,
//         fileName: r.fileName,
//         fileSize: r.fileSize,
//         duration: r.duration,
//         mimeType: r.mimeType,
//         status: r.status,
//         transcription: r.transcription,
//         uploadedAt: r.createdAt,
//       })),
//     });
//   } catch (error) {
//     console.error("Error fetching recordings:", error);
//     res.status(500).json({ success: false, error: "Failed to fetch recordings", details: error.message });
//   }
// });



// // ==================
// // GET SINGLE RECORDING - NEW ENDPOINT
// // ==================
// router.get("/recording/:recordingId", authenticate, async (req, res) => {
//   try {
//     const recordingId = parseInt(req.params.recordingId);

//     const recording = await prisma.recording.findUnique({
//       where: { id: recordingId },
//       include: {
//         interview: {
//           select: {
//             id: true,
//             candidateName: true,
//             token: true
//           }
//         }
//       }
//     });

//     if (!recording) {
//       return res.status(404).json({ success: false, error: "Recording not found" });
//     }

//     res.json({
//       success: true,
//       recording: {
//         id: recording.id,
//         questionIndex: recording.questionIndex,
//         questionText: recording.questionText,
//         fileUrl: recording.fileUrl,
//         fileName: recording.fileName,
//         fileSize: recording.fileSize,
//         duration: recording.duration,
//         mimeType: recording.mimeType,
//         transcription: recording.transcription, // ✅ FULL TRANSCRIPTION
//         status: recording.status,
//         uploadedAt: recording.createdAt,
//         interview: recording.interview
//       }
//     });
//   } catch (error) {
//     console.error("Error fetching recording:", error);
//     res.status(500).json({ success: false, error: "Failed to fetch recording", details: error.message });
//   }
// });

// // =======================
// // GET resume metadata route - CORRECTED
// // =======================
// router.get("/resume/:token", authenticate, async (req, res) => {
//   try {
//     const token = String(req.params.token || "").trim();
    
//     // ✅ Find interview using Prisma (not update!)
//     const interview = await prisma.interview.findUnique({
//       where: { token },
//       select: {
//         resumeFileId: true,
//         resumeFileUrl: true,
//         resumeFileName: true,
//         resumeFileSize: true,
//         resumeMimeType: true,
//         resumeUploadedAt: true,
//       }
//     });

//     if (!interview) {
//       return res.status(404).json({ error: "Interview not found" });
//     }
//     if (!interview.resumeFileId) {
//       return res.status(404).json({ error: "No resume uploaded" });
//     }

//     return res.json({ 
//       success: true, 
//       resume: {
//         id: interview.resumeFileId,
//         url: interview.resumeFileUrl,
//         name: interview.resumeFileName,
//         size: interview.resumeFileSize,
//         mimeType: interview.resumeMimeType,
//         uploadedAt: interview.resumeUploadedAt
//       }
//     });
//   } catch (err) {
//     return res.status(500).json({ error: "Failed to fetch resume", details: err.message });
//   }
// });


// // Add this constant at the top with other constants
// const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyDNuM1qmIxojPPi_SLgOMmgawakeDuIjzk";

// // Add this function before your routes
// async function evaluateWithGemini(question, transcription, api_key) {
//   if (!transcription) {
//     console.log("Cannot evaluate because transcription is empty.");
//     return null;
//   }

//   const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${api_key}`;
//   const prompt = `You are an expert interview evaluator for technical roles.
// Evaluate the candidate's answer to the given question based on relevance, completeness, clarity, depth, and structure.
// Score out of 100 (e.g., 85 for good but incomplete).

// Question: ${question}

// Candidate's Answer: ${transcription}

// Respond ONLY in valid JSON format with no additional text:
// {
//     "score": <integer between 0 and 100>,
//     "pros": "<Brief pros section (40-60 words): Highlight strengths like clear explanation, relevant examples, depth of knowledge.>",
//     "cons": "<Brief cons section (40-60 words): Highlight weaknesses like missing key points, lack of clarity, superficial coverage.>"
// }`;

//   const data = {
//     contents: [{
//       parts: [{
//         text: prompt
//       }]
//     }],
//     generationConfig: {
//       temperature: 0.3,
//       maxOutputTokens: 2048
//     }
//   };

//   const headers = {
//     "Content-Type": "application/json"
//   };

//   try {
//     const response = await fetch(url, {
//       method: 'POST',
//       headers: headers,
//       body: JSON.stringify(data)
//     });
//     let responseText = await response.text();
//     console.log('Full Gemini Response:', responseText);
    
//     if (!response.ok) {
//       throw new Error(`HTTP ${response.status}: ${responseText}`);
//     }
//     responseText = responseText.replace(/``````/g, "").trim();
//     const result = JSON.parse(responseText);
//     if (!result.candidates || !result.candidates[0]) {
//       throw new Error('No candidates in response');
//     }
    
//     const candidate = result.candidates[0];
//     if (!candidate.content || !candidate.content.parts || !candidate.content.parts[0]) {
//       throw new Error('No text in response parts');
//     }
    
//     let content = candidate.content.parts[0].text.trim();
    
//     // Remove markdown code fences if present
//     if (content.startsWith('```')) {
//       content = content.replace(/^```json\n?/, '').replace(/\n?```$/, '');
//     }
    
//     if (!content) {
//       throw new Error('Empty content in response');
//     }
    
//     const evaluation = JSON.parse(content);
//     return evaluation;
//   } catch (e) {
//     console.log(`API request failed: ${e}`);
//     return null;
//   }
// }

// // Add this route after your existing routes, before export default router
// router.post('/evaluate', authenticate, async (req, res) => {
//   const { transcript, question, recordingId } = req.body;

//   // Validation
//   if (!GEMINI_API_KEY) {
//     return res.status(500).json({ detail: "Gemini API key not configured." });
//   }
//   if (!transcript || !question) {
//     return res.status(400).json({ detail: "Transcript and question are required." });
//   }
//   if (!recordingId) {
//     return res.status(400).json({ detail: "Recording ID is required." });
//   }

//   try {
//     // Verify recording exists
//     const recording = await prisma.recording.findUnique({
//       where: { id: parseInt(recordingId) }
//     });

//     if (!recording) {
//       return res.status(404).json({ detail: "Recording not found." });
//     }

//     // Evaluate
//     console.log(`Evaluating answer to question: '${question}'`);
//     const evaluation = await evaluateWithGemini(question, transcript, GEMINI_API_KEY);
    
//     if (!evaluation) {
//       return res.status(500).json({ detail: "Evaluation failed. Check API key and network." });
//     }

//     // Save evaluation to database
//     const updatedRecording = await prisma.recording.update({
//       where: { id: parseInt(recordingId) },
//       data: {
//         aiScore: evaluation.score,
//         strength: evaluation.pros,
//         weakness: evaluation.cons
//       }
//     });

//     console.log(`Evaluation saved for recording ${recordingId}`);

//     res.json({
//       score: evaluation.score,
//       pros: evaluation.pros,
//       cons: evaluation.cons,
//       saved: true,
//       recordingId: updatedRecording.id
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ detail: "Internal server error." });
//   }
// });



// export default router;





// // In Google OAuth, a refresh token in Production has no fixed lifetime and can work indefinitely, but it can stop working if revoked, rotated, unused for long periods, or if the consent screen is in Testing where tokens expire after 7 days.

// // Key timelines
// // Production consent screen: Refresh tokens are long‑lived with no preset expiry, but applications must handle the possibility they stop working due to revocation or other events.

// // Testing consent screen (External): Refresh tokens expire after 7 days, causing “invalid_grant” unless reauthorized.

// // OAuth Playground: Tokens generated there are often revoked within about 24 hours and should not be used for production flows.

// // Inactivity and revocation: Tokens may stop working if unused for extended periods or after user actions like password reset or manual revocation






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

/**
 * Format timestamp as YYYY-MM-DD_HH-MM-SS
 * @param {Date} date - Date object to format
 * @returns {string} Formatted timestamp
 */
function formatTimestamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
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


import { createClient } from '@deepgram/sdk';

/**
 * Transcribe video buffer using Deepgram directly
 * @param {Buffer} buffer - Video file buffer
 * @param {string} mimetype - File mime type
 * @returns {Promise<string|null>} - Formatted transcription or null
 */
async function transcribeVideoBuffer(buffer, mimetype) {
  try {
    if (!process.env.DEEPGRAM_API_KEY) {
      console.error('❌ DEEPGRAM_API_KEY not configured');
      return null;
    }

    const deepgram = createClient(process.env.DEEPGRAM_API_KEY);
    
    console.log('🎙️ Starting Deepgram transcription...');
    const startTime = Date.now();
    
    const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
      buffer,
      {
        model: 'nova-3',
        language: 'en',
        punctuate: true,
        diarize: true,
        utterances: true,
        smart_format: true
      }
    );

    if (error) {
      console.error('❌ Deepgram API error:', error);
      return null;
    }

    // Extract transcript
    const transcript = result.results.channels[0].alternatives[0].transcript;
    
    if (!transcript || transcript.trim().length === 0) {
      console.log('⚠️ Empty transcription received');
      return null;
    }

    // Format into paragraphs (3 sentences each)
    const sentences = transcript.trim().split(/(?<=[.!?])\s+/).filter(s => s.trim());
    const paragraphs = [];
    
    for (let i = 0; i < sentences.length; i += 3) {
      const paragraph = sentences.slice(i, i + 3).join(' ').trim();
      if (paragraph) {
        paragraphs.push(paragraph);
      }
    }
    
    const formattedTranscription = paragraphs.join('\n\n');
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log(`✅ Transcription completed in ${duration}s (${transcript.length} chars)`);
    
    return formattedTranscription;
    
  } catch (error) {
    console.error('❌ Transcription error:', error.message);
    return null;
  }
}



// ==================
// Video upload route - FINAL FIX
// ==================
// router.post("/upload/:token", upload.single("recording"), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ error: "No recording file" });

//     const { token } = req.params;
//     const { questionIndex, questionText, duration } = req.body;

//     console.log(`🎥 Upload attempt - Token: ${token}, Question: ${questionIndex}`);

//     // ✅ Find interview using Prisma
//     const interview = await prisma.interview.findUnique({
//       where: { token },
//       include: {
//         job: {
//           include: {
//             questions: { orderBy: { questionOrder: 'asc' } }
//           }
//         }
//       }
//     });

//     // ✅ Check status with enum values
//     if (!interview) {
//       console.log(`❌ No interview found for token: ${token}`);
//       return res.status(404).json({ error: "Interview not found" });
//     }

//     if (interview.status !== 'IN_PROGRESS') {
//       console.log(`❌ Interview status is ${interview.status}, expected IN_PROGRESS`);
//       return res.status(404).json({ error: `Interview is ${interview.status.toLowerCase()}, must be in progress` });
//     }

//     console.log(`✅ Interview found: ID ${interview.id}, Status: ${interview.status}`);

//     // OAuth preflight
//     let oAuth2Client;
//     try {
//       oAuth2Client = makeOAuthClient();
//       await oAuth2Client.getAccessToken();
//     } catch (err) {
//       console.error("OAuth refresh failed:", err.response?.data || err.message);
//       const msg = err.response?.data || err.message || "invalid_grant";
//       return res.status(401).json({ error: "Google OAuth invalid_grant", details: msg });
//     }
//     const drive = google.drive({ version: "v3", auth: oAuth2Client });
    

//     // ✅ Use correct Prisma field names
//     // const drive = createServiceAccountClient();
//     const candidateName = interview.candidateName || "Unknown";
//     const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

//     // ✅ Build safe file name (fixed the questionText issue)
//     const ts = Date.now();
//     const ext = path.extname(req.file.originalname || "") || ".webm";
//     const qIndex = parseInt(questionIndex ?? "0", 10);
//     const safeQuestionText = (questionText || `question_${qIndex}`).replace(/[^a-zA-Z0-9]/g, '_');
//     const fileName = `${interview.id}_q${qIndex}_${safeQuestionText}_${ts}${ext}`;

//     console.log(`📁 Uploading file: ${fileName}`);

//     // Upload to Drive
//     const fileMetadata = { name: fileName, parents: [candidateFolderId] };
//     const media = { mimeType: req.file.mimetype, body: Readable.from(req.file.buffer) };
//     const driveResponse = await drive.files.create({
//       resource: fileMetadata,
//       media,
//       fields: "id, webViewLink",
//       supportsAllDrives: true,
//     });

//     // Link-shareable
//     await drive.permissions.create({
//       fileId: driveResponse.data.id,
//       requestBody: { role: "reader", type: "anyone" },
//     });

//     console.log(`🔗 Drive upload successful: ${driveResponse.data.id}`);

//     // ✅ Save recording with Prisma
//     const recording = await prisma.recording.create({
//       data: {
//         interviewId: interview.id,
//         questionIndex: qIndex,
//         questionText: questionText || interview.job.questions[qIndex]?.text || `Question ${qIndex + 1}`,
//         fileUrl: driveResponse.data.webViewLink,
//         fileName,
//         fileSize: req.file.size,
//         duration: duration ? parseFloat(duration) : null,
//         mimeType: req.file.mimetype,
//         status: 'COMPLETED',
//       }
//     });

//     console.log(`💾 Database save successful: Recording ID ${recording.id}`);

//     res.json({
//       message: "✅ Uploaded successfully",
//       link: driveResponse.data.webViewLink,
//       fileId: driveResponse.data.id,
//       recording: {
//         id: recording.id,
//         questionIndex: recording.questionIndex,
//         fileName: recording.fileName,
//         fileSize: recording.fileSize,
//         uploadedAt: recording.createdAt
//       }
//     });
//   } catch (err) {
//     // ✅ Better error handling
//     console.error("❌ Upload failed:", {
//       error: err.message,
//       stack: err.stack,
//       response: err.response?.data
//     });
    
//     const detail = err.response?.data || err.message || String(err);
//     const status = err.status || 500;
//     res.status(status).json({ error: "Upload failed", details: detail });
//   }
// });




router.post('/upload/:token', upload.single('recording'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No recording file' });
    }

    const { token } = req.params;
    const { questionIndex, questionText, duration } = req.body;

    // Find interview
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

    if (!interview || interview.status !== 'IN_PROGRESS') {
      return res.status(404).json({ error: 'Interview not found or not in progress' });
    }

    // **NEW: Transcribe video BEFORE uploading**
    console.log('🎙️ Transcribing video...');
    const transcription = await transcribeVideoBuffer(req.file.buffer, req.file.mimetype);
    console.log('Transcription result:', transcription ? transcription.slice(0, 100) + '...' : 'No transcription');
    console.log('✅ Transcription completed');

    // Setup Drive client
    const oAuth2Client = makeOAuthClient();
    const drive = google.drive({ version: 'v3', auth: oAuth2Client });

    const safeCandidate = sanitizeName(interview.candidateName || 'Unknown');
    const candidateFolderId = await getOrCreateCandidateFolder(drive, safeCandidate, token);

    // Build file name with formatted timestamp: CandidateName_YYYY-MM-DD_HH-MM-SS_qN.ext
    const timestamp = formatTimestamp();
    const ext = path.extname(req.file.originalname) || '.webm';
    const qIndex = parseInt(questionIndex ?? 0, 10);
    const fileName = `${safeCandidate}_${timestamp}_q${qIndex}${ext}`;

    console.log('📤 Uploading to Google Drive...');
    console.log(`📝 File name: ${fileName}`);
    
    // Upload video to Drive
    const fileMetadata = {
      name: fileName,
      parents: [candidateFolderId]
    };
    
    const media = {
      mimeType: req.file.mimetype,
      body: Readable.from(req.file.buffer)
    };

    const driveResponse = await drive.files.create({
      resource: fileMetadata,
      media,
      fields: 'id, webViewLink'
    });

    // Make file public
    await drive.permissions.create({
      fileId: driveResponse.data.id,
      requestBody: {
        role: 'reader',
        type: 'anyone'
      }
    });

    console.log('✅ Video uploaded successfully');

    // **NEW: Save with transcription**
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
        transcription: transcription, // **SAVE TRANSCRIPTION**
        status: 'COMPLETED'
      }
    });

    console.log('✅ Saved to database with transcription');

    res.json({
      message: 'Uploaded successfully',
      link: driveResponse.data.webViewLink,
      fileId: driveResponse.data.id,
      transcription: transcription, // **RETURN TRANSCRIPTION**
      recording: {
        id: recording.id,
        questionIndex: recording.questionIndex,
        fileName: recording.fileName,
        fileSize: recording.fileSize,
        uploadedAt: recording.createdAt
      }
    });

  } catch (err) {
    console.error('Upload failed:', err.message);
    res.status(500).json({ 
      error: 'Upload failed', 
      details: err.message 
    });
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

    const safeCandidate = sanitizeName(candidateName);
    const candidateFolderId = await getOrCreateCandidateFolder(drive, candidateName, token);

    // Build file name with formatted timestamp: CandidateName_resume_YYYY-MM-DD_HH-MM-SS.ext
    const timestamp = formatTimestamp();
    const fileName = `${safeCandidate}_resume_${timestamp}${ext}`;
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
        transcription: r.transcription,
        aiScore: r.aiScore,
        strength: r.strength,
        weakness: r.weakness,
        uploadedAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("Error fetching recordings:", error);
    res.status(500).json({ success: false, error: "Failed to fetch recordings", details: error.message });
  }
});



// ==================
// GET SINGLE RECORDING - NEW ENDPOINT
// ==================
router.get("/recording/:recordingId", authenticate, async (req, res) => {
  try {
    const recordingId = parseInt(req.params.recordingId);

    const recording = await prisma.recording.findUnique({
      where: { id: recordingId },
      include: {
        interview: {
          select: {
            id: true,
            candidateName: true,
            token: true
          }
        }
      }
    });

    if (!recording) {
      return res.status(404).json({ success: false, error: "Recording not found" });
    }

    res.json({
      success: true,
      recording: {
        id: recording.id,
        questionIndex: recording.questionIndex,
        questionText: recording.questionText,
        fileUrl: recording.fileUrl,
        fileName: recording.fileName,
        fileSize: recording.fileSize,
        duration: recording.duration,
        mimeType: recording.mimeType,
        transcription: recording.transcription, // ✅ FULL TRANSCRIPTION
        status: recording.status,
        uploadedAt: recording.createdAt,
        interview: recording.interview
      }
    });
  } catch (error) {
    console.error("Error fetching recording:", error);
    res.status(500).json({ success: false, error: "Failed to fetch recording", details: error.message });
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


// Add this constant at the top with other constants
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyDNuM1qmIxojPPi_SLgOMmgawakeDuIjzk";

// Add this function before your routes
async function evaluateWithGemini(question, transcription, api_key) {
  if (!transcription) {
    console.log("Cannot evaluate because transcription is empty.");
    return null;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${api_key}`;
  const prompt = `You are an expert interview evaluator for technical roles.
Evaluate the candidate's answer to the given question based on relevance, completeness, clarity, depth, and structure.
Score out of 100 (e.g., 85 for good but incomplete).

Question: ${question}

Candidate's Answer: ${transcription}

Respond ONLY in valid JSON format with no additional text:
{
    "score": <integer between 0 and 100>,
    "pros": "<Brief pros section (40-60 words): Highlight strengths like clear explanation, relevant examples, depth of knowledge.>",
    "cons": "<Brief cons section (40-60 words): Highlight weaknesses like missing key points, lack of clarity, superficial coverage.>"
}`;

  const data = {
    contents: [{
      parts: [{
        text: prompt
      }]
    }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 2048
    }
  };

  const headers = {
    "Content-Type": "application/json"
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data)
    });
    let responseText = await response.text();
    console.log('Full Gemini Response:', responseText);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${responseText}`);
    }
    responseText = responseText.replace(/``````/g, "").trim();
    const result = JSON.parse(responseText);
    if (!result.candidates || !result.candidates[0]) {
      throw new Error('No candidates in response');
    }
    
    const candidate = result.candidates[0];
    if (!candidate.content || !candidate.content.parts || !candidate.content.parts[0]) {
      throw new Error('No text in response parts');
    }
    
    let content = candidate.content.parts[0].text.trim();
    
    // Remove markdown code fences if present
    if (content.startsWith('```')) {
      content = content.replace(/^```json\n?/, '').replace(/\n?```$/, '');
    }
    
    if (!content) {
      throw new Error('Empty content in response');
    }
    
    const evaluation = JSON.parse(content);
    return evaluation;
  } catch (e) {
    console.log(`API request failed: ${e}`);
    return null;
  }
}

// Add this route after your existing routes, before export default router
router.post('/evaluate', authenticate, async (req, res) => {
  const { transcript, question, recordingId } = req.body;

  // Validation
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ detail: "Gemini API key not configured." });
  }
  if (!transcript || !question) {
    return res.status(400).json({ detail: "Transcript and question are required." });
  }
  if (!recordingId) {
    return res.status(400).json({ detail: "Recording ID is required." });
  }

  try {
    // Verify recording exists
    const recording = await prisma.recording.findUnique({
      where: { id: parseInt(recordingId) }
    });

    if (!recording) {
      return res.status(404).json({ detail: "Recording not found." });
    }

    // Evaluate
    console.log(`Evaluating answer to question: '${question}'`);
    const evaluation = await evaluateWithGemini(question, transcript, GEMINI_API_KEY);
    
    if (!evaluation) {
      return res.status(500).json({ detail: "Evaluation failed. Check API key and network." });
    }

    // Save evaluation to database
    const updatedRecording = await prisma.recording.update({
      where: { id: parseInt(recordingId) },
      data: {
        aiScore: evaluation.score,
        strength: evaluation.pros,
        weakness: evaluation.cons
      }
    });

    console.log(`Evaluation saved for recording ${recordingId}`);

    res.json({
      score: evaluation.score,
      pros: evaluation.pros,
      cons: evaluation.cons,
      saved: true,
      recordingId: updatedRecording.id
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ detail: "Internal server error." });
  }
});



export default router;





// In Google OAuth, a refresh token in Production has no fixed lifetime and can work indefinitely, but it can stop working if revoked, rotated, unused for long periods, or if the consent screen is in Testing where tokens expire after 7 days.

// Key timelines
// Production consent screen: Refresh tokens are long‑lived with no preset expiry, but applications must handle the possibility they stop working due to revocation or other events.

// Testing consent screen (External): Refresh tokens expire after 7 days, causing “invalid_grant” unless reauthorized.

// OAuth Playground: Tokens generated there are often revoked within about 24 hours and should not be used for production flows.

// Inactivity and revocation: Tokens may stop working if unused for extended periods or after user actions like password reset or manual revocation