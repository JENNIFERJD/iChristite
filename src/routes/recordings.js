import express from 'express';
import multer from 'multer';
import path from 'path';
import Interview from '../models/Interview.js';
import Recording from '../models/Recording.js';

import { recomputeInterviewAiScore } from './helpers/interviewScores';


const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['video/webm', 'video/mp4', 'video/mov'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only WebM, MP4, and MOV are allowed.'));
    }
  }
});

router.post('/upload/:token', upload.single('recording'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No recording file provided' });
    }

    const { token } = req.params;
    const { questionIndex, questionText, duration } = req.body;

    const interview = await Interview.findOne({ 
      token,
      status: 'in_progress'
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found or not in progress' });
    }

    const timestamp = Date.now();
    const fileExtension = path.extname(req.file.originalname) || '.webm';
    const fileName = `${interview._id}_q${questionIndex}_${timestamp}${fileExtension}`;

    // For now, save locally (you can add cloud storage later)
    const fs = await import('fs/promises');
    const uploadDir = path.join(process.cwd(), 'uploads', 'recordings');
    await fs.mkdir(uploadDir, { recursive: true });
    
    const localPath = path.join(uploadDir, fileName);
    await fs.writeFile(localPath, req.file.buffer);
    const fileUrl = `/uploads/recordings/${fileName}`;

    const recording = new Recording({
      interview: interview._id,
      questionIndex: parseInt(questionIndex),
      questionText,
      fileUrl,
      fileName,
      fileSize: req.file.size,
      duration: duration ? parseFloat(duration) : null,
      mimeType: req.file.mimetype,
      status: 'completed'
    });

    await recording.save();

    res.json({
      message: 'Recording uploaded successfully',
      recording: {
        id: recording._id,
        questionIndex: recording.questionIndex,
        fileUrl: recording.fileUrl,
        fileSize: recording.fileSize,
        duration: recording.duration,
        uploadedAt: recording.createdAt
      }
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to process recording upload', message: error.message });
  }
});



export default router;
