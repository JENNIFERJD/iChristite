import mongoose from 'mongoose';
import { nanoid } from 'nanoid';



const resumeSchema = new mongoose.Schema({
  fileId: { type: String, required: true },
  fileUrl: { type: String, required: true, trim: true },
  fileName: { type: String, required: true, trim: true },
  fileSize: { type: Number, required: true, min: 1 },
  mimeType: { type: String, required: true, trim: true },
  uploadedAt: { type: Date, default: Date.now }
}, { _id: false });

const questionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    maxlength: 1000
  },
  videoUrl: {
    type: String,
    default: ''
  },
  prepSeconds: {
    type: Number,
    required: true,
    min: 5,
    max: 300,
    default: 10
  },
  answerSeconds: {
    type: Number,
    required: true,
    min: 30,
    max: 600,
    default: 90
  },
  order: {
    type: Number,
    required: true
  }
});

const interviewSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  role: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  candidate: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    }
  },
  questions: {
    type: [questionSchema],
    validate: {
      validator: function(v) {
        return v && v.length > 0;
      },
      message: 'At least one question is required'
    }
  },
  token: {
    type: String,
    unique: true,
    default: () => nanoid(32)
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'expired'],
    default: 'pending'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  startedAt: Date,
  completedAt: Date,
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  },
  resume: { type: resumeSchema, default: null }
}, {
  timestamps: true
});

interviewSchema.virtual('interviewUrl').get(function() {
  return `${process.env.FRONTEND_URL || 'http://localhost:8080'}?token=${this.token}`;
});

export default mongoose.model('Interview', interviewSchema);
