// deepgram-routes.js
import express from 'express';
import fetch from 'node-fetch';
import { createClient } from '@deepgram/sdk';

const router = express.Router();
const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

// ---- Helpers ----
function driveDirectUrlFromShareLink(link) {
  if (!link) return null;
  const match = link.match(/[-\w]{25,}/);
  if (!match) return null;
  return `https://drive.google.com/uc?export=download&id=${match[0]}`;
}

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

// ---- Route 1: Use public (direct) URL ----
// POST /transcribe/url  { url: "<drive share or direct url>", model?: "nova-3", language?: "en" }
router.post('/transcribe/url', async (req, res) => {
  try {
    const { url: incomingUrl, model = 'nova-3', language = 'en' } = req.body;
    if (!incomingUrl) return res.status(400).json({ error: 'Missing url in body' });

    const downloadUrl = driveDirectUrlFromShareLink(incomingUrl) || incomingUrl;

    // Quick HEAD-check to avoid Drive confirm HTML pages
    const head = await headUrl(downloadUrl);
    if (!head.ok) {
      return res.status(400).json({ error: 'Unable to reach URL', details: head.error || head });
    }

    if (head.contentType.includes('text/html')) {
      return res.status(422).json({
        error: 'URL resolved to HTML (likely Drive confirm page). Use public direct-download URL or stream the file server-side.',
      });
    }

    // Optional size guard (adjust threshold as you wish)
    const SIZE_THRESHOLD = 500 * 1024 * 1024; // 500MB
    if (head.contentLength && head.contentLength > SIZE_THRESHOLD) {
      return res.status(422).json({ error: 'File too large to transcribe via remote URL. Consider streaming/uploading.' });
    }

    // Call Deepgram with the URL
    const { result, error } = await deepgram.listen.prerecorded.transcribeUrl(
      { url: downloadUrl },
      { model, language, punctuate: true, diarize: true, utterances: true } // Add utterances for better segmentation
    );
    if (error) throw error;

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Route 2: Download server-side and stream (works for private Drive files) ----
// POST /transcribe/stream { url: "<drive share or file api url>", driveAuthToken?: "ya29...", model?: "nova-3", language?: "en" }
router.post('/transcribe/stream', async (req, res) => {
  try {
    const { url: fileUrl, driveAuthToken, model = 'nova-3', language = 'en' } = req.body;
    if (!fileUrl) return res.status(400).json({ error: 'Missing url in body' });

    // If it's a Drive share link, convert to the "download" URL (may still require auth)
    const downloadUrl = driveDirectUrlFromShareLink(fileUrl) || fileUrl;

    // Fetch the file server-side; if private, include the OAuth token in Authorization header
    const fetchOpts = {
      method: 'GET',
      redirect: 'follow',
      headers: {},
    };
    if (driveAuthToken) fetchOpts.headers.Authorization = `Bearer ${driveAuthToken}`;

    const resp = await fetch(downloadUrl, fetchOpts);
    if (!resp.ok) {
      return res.status(400).json({ error: 'Failed to fetch file from source', status: resp.status });
    }

    // Optional: check content-type and size
    const ct = resp.headers.get('content-type') || '';
    const contentLength = parseInt(resp.headers.get('content-length') || '0', 10) || 0;
    if (ct.includes('text/html')) {
      return res.status(422).json({ error: 'Source returned HTML instead of media; cannot stream.' });
    }
    const SIZE_THRESHOLD = 500 * 1024 * 1024; // 500MB
    if (contentLength > SIZE_THRESHOLD) {
      return res.status(422).json({ error: 'File too large to buffer in memory. Consider true streaming or chunking.' });
    }

    // Buffer the response body (for large files, consider piping as a stream instead)
    const arrayBuffer = await resp.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Transcribe with Deepgram
    const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
      { buffer, mimetype: ct },
      { model, language, punctuate: true, diarize: true, utterances: true }
    );
    if (error) throw error;

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
