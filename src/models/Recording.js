import mongoose from 'mongoose';

const recordingSchema = new mongoose.Schema({
  interview: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true
  },
  questionIndex: {
    type: Number,
    required: true,
    min: 0
  },
  questionText: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  duration: {
    type: Number,
    min: 0
  },
  mimeType: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['uploading', 'completed', 'failed'],
    default: 'completed'
  }
}, {
  timestamps: true
});

export default mongoose.model('Recording', recordingSchema);
