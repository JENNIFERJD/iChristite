
import { google } from "googleapis";
import readline from "readline";
import dotenv from "dotenv";


dotenv.config();

const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI || "http://localhost:3000/oauth2callback";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("❌ Missing CLIENT_ID or CLIENT_SECRET. Check your .env file.");
  process.exit(1);
}

const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

// 1. Generate consent URL
const authUrl = oAuth2Client.generateAuthUrl({
  access_type: "offline",
  scope: ["https://www.googleapis.com/auth/drive.file"],
  prompt: "consent", // forces refresh_token every time
});
console.log("Authorize this app by visiting:\n", authUrl);

// 2. Wait for code input
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question("Enter the code from that page: ", async (code) => {
  try {
    const { tokens } = await oAuth2Client.getToken(code);
    console.log("✅ Access token:", tokens.access_token);
    console.log("✅ Refresh token:", tokens.refresh_token);
  } catch (err) {
    console.error("❌ Failed to exchange code:", err.message);
  }
  rl.close();
});
