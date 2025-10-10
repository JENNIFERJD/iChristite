// transcribe.js
import express from 'express';
import fetch from 'node-fetch';
import { createClient } from '@deepgram/sdk';

const router = express.Router();
const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

// ---- Helper Functions ----

/**
 * Converts Google Drive share link to direct download URL
 * @param {string} link - Google Drive share link
 * @returns {string|null} Direct download URL or null
 */
function driveDirectUrlFromShareLink(link) {
  if (!link) return null;
  const match = link.match(/[-\w]{25,}/);
  if (!match) return null;
  return `https://drive.google.com/uc?export=download&id=${match[0]}`;
}

/**
 * Performs HEAD request to validate URL
 * @param {string} url - URL to check
 * @returns {Object} Response metadata
 */
async function headUrl(url) {
  try {
    const resp = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    const contentType = resp.headers.get('content-type') || '';
    const contentLength = parseInt(resp.headers.get('content-length') || '0', 10) || 0;
    return { ok: resp.ok, contentType, contentLength, status: resp.status };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Formats transcript into paragraphs
 * @param {string} text - Raw transcript text
 * @param {number} sentences_per_paragraph - Sentences per paragraph (default: 3)
 * @returns {string} Formatted transcript
 */
function formatIntoParagraphs(text, sentences_per_paragraph = 3) {
  if (!text) return "";
  const sentences = text.trim().split(/(?<=[.!?])\s+/).filter(s => s.trim());
  const formatted_text = [];
  for (let i = 0; i < sentences.length; i += sentences_per_paragraph) {
    const paragraph = sentences.slice(i, i + sentences_per_paragraph).join(' ').trim();
    if (paragraph) {
      formatted_text.push(paragraph);
    }
  }
  return formatted_text.join('\n\n');
}

// ---- Route 1: Transcribe from public/direct URL ----
// POST /transcribe/url { url: "", model?: "nova-3", language?: "en" }
router.post('/url', async (req, res) => {
  try {
    const { url: incomingUrl, model = 'nova-3', language = 'en' } = req.body;
    
    if (!incomingUrl) {
      return res.status(400).json({ error: 'Missing url in body' });
    }

    // Convert Drive share links to direct download URLs
    const downloadUrl = driveDirectUrlFromShareLink(incomingUrl) || incomingUrl;

    // Validate URL with HEAD request
    const head = await headUrl(downloadUrl);
    if (!head.ok) {
      return res.status(400).json({ 
        error: 'Unable to reach URL', 
        details: head.error || head 
      });
    }

    // Check for HTML responses (Drive confirmation pages)
    if (head.contentType.includes('text/html')) {
      return res.status(422).json({
        error: 'URL resolved to HTML (likely Drive confirm page). Use public direct-download URL or stream the file server-side.',
      });
    }

    // File size guard (500MB threshold)
    const SIZE_THRESHOLD = 500 * 1024 * 1024;
    if (head.contentLength && head.contentLength > SIZE_THRESHOLD) {
      return res.status(422).json({ 
        error: 'File too large to transcribe via remote URL. Consider streaming/uploading.' 
      });
    }

    // Transcribe with Deepgram
    console.log('Transcribing video with Deepgram...');
    const { result, error } = await deepgram.listen.prerecorded.transcribeUrl(
      { url: downloadUrl },
      { 
        model, 
        language, 
        punctuate: true, 
        diarize: true, 
        utterances: true,
        smart_format: true 
      }
    );

    if (error) throw error;

    // Extract transcript and format
    const raw_transcript = result.results.channels[0].alternatives[0].transcript;
    const formatted_transcription = formatIntoParagraphs(raw_transcript);

    res.json({ 
      transcription: formatted_transcription,
      raw_result: result 
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Route 2: Transcribe by downloading server-side (supports private Drive files) ----
// POST /transcribe/stream { url: "", driveAuthToken?: "ya29...", model?: "nova-3", language?: "en" }
router.post('/stream', async (req, res) => {
  try {
    const { url: fileUrl, driveAuthToken, model = 'nova-3', language = 'en' } = req.body;

    if (!fileUrl) {
      return res.status(400).json({ error: 'Missing url in body' });
    }

    // Convert Drive share links to direct download URLs
    const downloadUrl = driveDirectUrlFromShareLink(fileUrl) || fileUrl;

    // Fetch file server-side with optional OAuth token
    const fetchOpts = {
      method: 'GET',
      redirect: 'follow',
      headers: {},
    };
    if (driveAuthToken) {
      fetchOpts.headers.Authorization = `Bearer ${driveAuthToken}`;
    }

    const resp = await fetch(downloadUrl, fetchOpts);
    if (!resp.ok) {
      return res.status(400).json({ 
        error: 'Failed to fetch file from source', 
        status: resp.status 
      });
    }

    // Validate content type
    const ct = resp.headers.get('content-type') || '';
    const contentLength = parseInt(resp.headers.get('content-length') || '0', 10) || 0;
    
    if (ct.includes('text/html')) {
      return res.status(422).json({ 
        error: 'Source returned HTML instead of media; cannot stream.' 
      });
    }

    // File size guard
    const SIZE_THRESHOLD = 500 * 1024 * 1024;
    if (contentLength > SIZE_THRESHOLD) {
      return res.status(422).json({ 
        error: 'File too large to buffer in memory. Consider true streaming or chunking.' 
      });
    }

    // Buffer the file
    console.log('Downloading and transcribing video...');
    const arrayBuffer = await resp.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Transcribe with Deepgram
    const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
      { buffer, mimetype: ct },
      { 
        model, 
        language, 
        punctuate: true, 
        diarize: true, 
        utterances: true,
        smart_format: true 
      }
    );

    if (error) throw error;

    // Extract transcript and format
    const raw_transcript = result.results.channels[0].alternatives[0].transcript;
    const formatted_transcription = formatIntoParagraphs(raw_transcript);

    res.json({ 
      transcription: formatted_transcription,
      raw_result: result 
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Route 3: Transcribe from local file path or URL ----
// POST /api/transcribe { videoPath: "", model?: "nova-3", language?: "en" }
router.post('/', async (req, res) => {
  try {
    const { videoPath, model = 'nova-3', language = 'en' } = req.body;

    // Validation
    if (!process.env.DEEPGRAM_API_KEY) {
      return res.status(500).json({ detail: "Deepgram API key not configured." });
    }
    if (!videoPath) {
      return res.status(400).json({ detail: "videoPath is required." });
    }

    // Check if it's a URL or local file path
    const isUrl = videoPath.startsWith('http://') || videoPath.startsWith('https://');
    
    if (isUrl) {
      // Handle URL
      const downloadUrl = driveDirectUrlFromShareLink(videoPath) || videoPath;

      console.log('Transcribing video from URL with Deepgram...');
      const { result, error } = await deepgram.listen.prerecorded.transcribeUrl(
        { url: downloadUrl },
        { 
          model, 
          language, 
          punctuate: true, 
          diarize: true, 
          utterances: true,
          smart_format: true 
        }
      );

      if (error) throw error;

      const raw_transcript = result.results.channels[0].alternatives[0].transcript;
      const formatted_transcription = formatIntoParagraphs(raw_transcript);

      return res.json({ 
        transcription: formatted_transcription,
        raw_result: result 
      });
    } else {
      // Handle local file path
      const fs = await import('fs');
      const path = await import('path');

      // Normalize Windows path
      const normalizedPath = videoPath.replace(/\\/g, '/');

      // Check if file exists
      if (!fs.existsSync(normalizedPath)) {
        return res.status(400).json({ 
          detail: `File not found: ${normalizedPath}` 
        });
      }

      // Read file into buffer
      console.log('Reading local file and transcribing with Deepgram...');
      const fileBuffer = fs.readFileSync(normalizedPath);
      
      // Determine mimetype from file extension
      const ext = path.extname(normalizedPath).toLowerCase();
      const mimetypeMap = {
        '.mp3': 'audio/mp3',
        '.mp4': 'video/mp4',
        '.wav': 'audio/wav',
        '.m4a': 'audio/m4a',
        '.flac': 'audio/flac',
        '.ogg': 'audio/ogg',
        '.webm': 'video/webm',
        '.avi': 'video/avi',
        '.mov': 'video/quicktime',
      };
      
      const mimetype = mimetypeMap[ext] || 'application/octet-stream';

      // Transcribe with Deepgram
      const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
        fileBuffer,
        { 
          model, 
          language, 
          punctuate: true, 
          diarize: true, 
          utterances: true,
          smart_format: true 
        }
      );

      if (error) throw error;

      const raw_transcript = result.results.channels[0].alternatives[0].transcript;
      const formatted_transcription = formatIntoParagraphs(raw_transcript);

      return res.json({ 
        transcription: formatted_transcription,
        raw_result: result 
      });
    }

  } catch (error) {
    console.error(error);
    res.status(500).json({ 
      detail: "Internal server error.",
      error: error.message 
    });
  }
});

export default router;
