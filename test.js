import fs from 'fs';
import path from 'path';
import axios from 'axios';
import FormData from 'form-data';

async function uploadVideo() {
  const token = 'CrCF08AV1am6ZwNWecPuCTVLcteLEPuJ'; // your interview token
  const url = `http://localhost:8080/api/recordings/upload/${token}`;


  const videoPath = path.resolve("C:/Users/Manveen/Downloads/new/temp/Mrt0qvMsfLrCIP3REO3RFiNe1skuTVzL_q0_1757527825203.webm");

  const form = new FormData();
  form.append('recording', fs.createReadStream(videoPath));
  form.append('questionIndex', '0');
  form.append('questionText', 'Test upload via OAuth2 backend');
  form.append('duration', '120');

  try {
    const response = await axios.post(url, form, {
      headers: form.getHeaders(),
      maxBodyLength: Infinity,
    });
    console.log('Upload successful:', response.data);
  } catch (error) {
    console.error('Upload failed:', error.response?.data || error.message);
  }
}

uploadVideo();
