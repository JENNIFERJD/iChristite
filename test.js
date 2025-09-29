
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import FormData from 'form-data';

async function uploadVideo() {
  const token = 'I_Br-7BuFseG8ZRB1Q-Fi_P8gorjnpJE';
  const url = `http://localhost:8080/api/recordings/upload/${token}`;

  const videoPath = path.resolve("C:/Users/Manveen/Downloads/new/temp/Mrt0qvMsfLrCIP3REO3RFiNe1skuTVzL_q0_1757527825203.webm");

  if (!fs.existsSync(videoPath)) {
    console.error('File not found at path:', videoPath);
    return;
  }

  const form = new FormData();
  const stream = fs.createReadStream(videoPath);
  stream.on('error', (e) => console.error('Read stream error:', e)); 
  form.append('recording', stream);
  form.append('questionIndex', '0');
  form.append('questionText', 'Test upload via OAuth2 backend');
  form.append('duration', '120');

  const contentLength = await new Promise((resolve, reject) => {
    form.getLength((err, len) => (err ? reject(err) : resolve(len)));
  });

  try {
    const response = await axios.post(url, form, {
      headers: { ...form.getHeaders(), 'Content-Length': contentLength },
      maxBodyLength: Infinity,
      timeout: 120000,
      validateStatus: () => true, // let non-2xx fall through for logging
    });

    if (response.status >= 200 && response.status < 300) {
      console.log('Upload successful:', response.data);
    } else {
      console.error('Upload failed -> status:', response.status, 'data:', response.data);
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

uploadVideo();

