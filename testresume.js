// test-resume.js
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import FormData from 'form-data';

async function uploadResume() {
  // Replace with a valid in-progress interview token
  const token = 'wcN0QO7H237Uv1SupPm2IXdkXGKsYJ-y'; // example
  // Resume upload endpoint (matches your router base + resume route)
  const url = `http://localhost:8080/api/recordings/resume/${token}`;

  // Point to a local PDF/DOC/DOCX (<= 10 MB)
  const resumePath = path.resolve("C:/Users/Manveen/Downloads/Manveensingh2025_[ML].pdf");

  if (!fs.existsSync(resumePath)) {
    console.error('File not found at path:', resumePath);
    return;
  }

  const form = new FormData();
  const stream = fs.createReadStream(resumePath);
  stream.on('error', (e) => console.error('Read stream error:', e));

  // IMPORTANT: the field name must be "resume"
  form.append('resume', stream);

  // Compute Content-Length for reliable streaming
  const contentLength = await new Promise((resolve, reject) => {
    form.getLength((err, len) => (err ? reject(err) : resolve(len)));
  });

  try {
    const response = await axios.post(url, form, {
      headers: { ...form.getHeaders(), 'Content-Length': contentLength },
      maxBodyLength: Infinity,
      timeout: 120000,
      validateStatus: () => true, // let non-2xx come through for logging
    });

    if (response.status >= 200 && response.status < 300) {
      console.log('Resume upload successful:', response.data);
    } else {
      console.error('Resume upload failed -> status:', response.status, 'data:', response.data);
    }
  } catch (error) {
    // Network/stream/DNS/timeouts end up here with no response
    console.error('Upload threw error:', {
      message: error.message,
      code: error.code,
      stack: error.stack,
      responseStatus: error.response?.status,
      responseData: error.response?.data,
    });
  }
}

uploadResume();
