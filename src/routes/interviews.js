import express from 'express';
import Interview from '../models/Interview.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Create new interview (protected route)
router.post('/', authenticate, async (req, res) => {
  try {
    const { title, role, candidate, questions } = req.body;

    if (!title || !role || !candidate?.name || !candidate?.email || !questions?.length) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const orderedQuestions = questions.map((q, index) => ({
      ...q,
      order: index
    }));

    const interview = new Interview({
      title,
      role,
      candidate,
      questions: orderedQuestions,
      createdBy: req.user.userId
    });

    await interview.save();

    res.status(201).json({
      message: 'Interview created successfully',
      interview: {
        id: interview._id,
        title: interview.title,
        token: interview.token,
        interviewUrl: interview.interviewUrl,
        candidate: interview.candidate,
        status: interview.status,
        createdAt: interview.createdAt,
        expiresAt: interview.expiresAt
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create interview', message: error.message });
  }
});

// Get interview by token (for candidates)
router.get('/token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const interview = await Interview.findOne({ 
      token,
      status: { $in: ['pending', 'in_progress'] }
    }).select('-createdBy');

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found or has expired' });
    }

    if (new Date() > interview.expiresAt) {
      interview.status = 'expired';
      await interview.save();
      return res.status(410).json({ error: 'Interview has expired' });
    }

    res.json({
      interview: {
        id: interview._id,
        title: interview.title,
        role: interview.role,
        candidate: interview.candidate,
        questions: interview.questions.map(q => ({
          text: q.text,
          videoUrl: q.videoUrl,
          prepSeconds: q.prepSeconds,
          answerSeconds: q.answerSeconds,
          order: q.order
        })),
        status: interview.status
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch interview', message: error.message });
  }
});

// Start interview
router.patch('/token/:token/start', async (req, res) => {
  try {
    const { token } = req.params;

    const interview = await Interview.findOne({ token, status: 'pending' });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found or already started' });
    }

    interview.status = 'in_progress';
    interview.startedAt = new Date();
    await interview.save();

    res.json({
      message: 'Interview started successfully',
      status: interview.status,
      startedAt: interview.startedAt
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start interview', message: error.message });
  }
});



// In routes/interviews.js
router.patch('/token/:token/complete', async (req, res) => {
  try {
    const { token } = req.params;
    
    console.log('🔍 Looking for interview with token:', token);

    // ✅ CHANGE 'pending' to 'in_progress' to match your database
    const interview = await Interview.findOne({ 
      token: token, 
      status: 'in_progress'  // ← Changed from 'pending'
    });

    if (!interview) {
      console.log('❌ Interview not found or already completed');
      return res.status(404).json({ error: 'Interview not found or already completed' });
    }

    // Update interview status
    interview.status = 'completed';
    interview.completedAt = new Date();
    await interview.save();

    console.log('✅ Interview marked as completed:', interview._id);

    res.json({
      message: 'Interview completed successfully',
      status: interview.status,
      completedAt: interview.completedAt
    });

  } catch (error) {
    console.error('❌ Error completing interview:', error);
    res.status(500).json({ error: 'Failed to complete interview', message: error.message });
  }
});

// Get interviews (admin only)
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const filter = { createdBy: req.user.userId };
    if (status) filter.status = status;

    const [interviews, total] = await Promise.all([
      Interview.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .select('-questions.videoUrl'),
      Interview.countDocuments(filter)
    ]);

    res.json({
      interviews,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: interviews.length,
        totalCount: total
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch interviews', message: error.message });
  }
});

export default router;
