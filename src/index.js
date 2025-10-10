import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import setupRoutes from './routes/setup.js';
import interviewRoutes from './routes/interviews.js';
import uploadRouter from "./routes/upload.js";
import emailRoutes from './routes/email.js';
import jobroutes from './routes/jobs.js';
import transcribeRouter from './routes/transcribe.js';



// import recordingsRoutes from './routes/recordings.js';



const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();




// --- logging middleware FIRST ---
// app.use((req, res, next) => {
//   console.log('-----------------------------------');
//   console.log('Incoming Request:', new Date().toLocaleTimeString());
//   console.log('Method:', req.method);
//   console.log('URL:', req.originalUrl);
//   console.log('Headers:', req.headers);
//   console.log('-----------------------------------');
//   next(); // Pass control to the next middleware
// });
// --- End of logging middleware ---


// Your existing middleware (cors, express.json, etc.)
app.use(cors({
  origin: 'http://127.0.0.1:5500',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));



app.use(express.static(path.join(__dirname, '../public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'InterviewPro backend is running!',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/test', (req, res) => {
  res.json({
    message: 'Backend is working!',
    cors: 'Enabled',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/setup', setupRoutes);
app.use('/api/interviews', interviewRoutes);
// app.use('/api/recordings', recordingsRoutes);
// app.use('/api/upload', uploadRouter);
app.use('/api/transcribe', transcribeRouter);
app.use("/api/recordings", uploadRouter);
app.use('/api/email', emailRoutes);
app.use('/api/jobs',jobroutes)


const PORT = process.env.PORT || 8080;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
