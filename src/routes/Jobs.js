// routes/jobs.js - Enhanced with best practices
import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.js';
import { nanoid } from 'nanoid';

const prisma = new PrismaClient();
const router = express.Router();

// Input validation middleware
function isSupportedVideoFormat(url) {
  return (
    url.includes('youtube.com/') ||
    url.includes('youtu.be/') ||
    url.includes('vimeo.com/') ||
    url.includes('loom.com/') ||
    url.includes('drive.google.com/')
  );
}

const validateJobInput = (req, res, next) => {
  const { title, type, role, questions } = req.body;

  const errors = [];
  const validTypes = ["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "FREELANCE"];

  // Basic validations
  if (!title || title.trim().length === 0) {
    errors.push('Title is required and cannot be empty');
  }
  if (!role || role.trim().length === 0) {
    errors.push('Role is required and cannot be empty');
  }
  if (!type || !validTypes.includes(type)) {
    errors.push("A valid job type is required.");
  }
  if (!questions || !Array.isArray(questions) || questions.length < 2) {
    errors.push('Include at least an introduction AND one interview question.');
  }

  // Question validations
  if (Array.isArray(questions)) {
    questions.forEach((q, index) => {
      if (!q.text || q.text.trim().length === 0) {
        errors.push(`Question ${index + 1} text is required`);
      }
      // Video URL required and must be supported provider
      if (!q.videoUrl || q.videoUrl.trim().length === 0) {
        errors.push(`Question ${index + 1} requires a video URL (not optional)`);
      } else if (!isSupportedVideoFormat(q.videoUrl.trim())) {
        errors.push(`Question ${index + 1}: video URL is not supported. Use Loom, YouTube, Vimeo, or Drive.`);
      }
      if (q.prepSeconds && (q.prepSeconds < 5 || q.prepSeconds > 300)) {
        errors.push(`Question ${index + 1} prep seconds must be between 5 and 300`);
      }
      if (q.answerSeconds && (q.answerSeconds < 30 || q.answerSeconds > 600)) {
        errors.push(`Question ${index + 1} answer seconds must be between 30 and 600`);
      }
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  next();
};



// Create job with questions
router.post('/', authenticate, validateJobInput, async (req, res) => {
  try {
    const { title, role, description, questions } = req.body;
    
    const job = await prisma.job.create({
      data: {
        title: title.trim(),
        role: role.trim(),
        type: req.body.type,
        description: description?.trim() || null,
        createdBy: req.user.userId,
        questions: {
          create: questions.map((q, index) => ({
            text: q.text.trim(),
            videoUrl: q.videoUrl?.trim() || null,
            prepSeconds: q.prepSeconds || 10,
            answerSeconds: q.answerSeconds || 90,
            questionOrder: index
          }))
        }
      },
      include: {
        questions: {
          orderBy: { questionOrder: 'asc' }
        }
      }
    });
    
    res.status(201).json({
      message: 'Job created successfully',
      job
    });
  } catch (error) {
    console.error('Job creation error:', error);
    res.status(500).json({ error: 'Failed to create job', message: error.message });
  }
});

// Get jobs for authenticated user with pagination and filtering
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build filter conditions
    const where = { createdBy: req.user.userId };
    
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { role: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    if (role) {
      where.role = { contains: role, mode: 'insensitive' };
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        include: {
          questions: {
            orderBy: { questionOrder: 'asc' }
          },
          _count: {
            select: { interviews: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.job.count({ where })
    ]);
    
    res.json({ 
      jobs,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / parseInt(limit)),
        count: jobs.length,
        totalCount: total
      }
    });
  } catch (error) {
    console.error('Jobs fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch jobs', message: error.message });
  }
});

// Get single job
router.get('/:id', authenticate, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const job = await prisma.job.findFirst({
      where: { 
        id: jobId,
        createdBy: req.user.userId 
      },
      include: {
        questions: {
          orderBy: { questionOrder: 'asc' }
        },
        interviews: {
          include: {
            _count: {
              select: { recordings: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found or access denied' });
    }
    
    res.json({ job });
  } catch (error) {
    console.error('Job fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch job', message: error.message });
  }
});

// Update job
router.put('/:id', authenticate, validateJobInput, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    const { title, role, description, questions } = req.body;
    
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    // Check if job exists and user owns it
    const existingJob = await prisma.job.findFirst({
      where: { id: jobId, createdBy: req.user.userId }
    });

    if (!existingJob) {
      return res.status(404).json({ error: 'Job not found or access denied' });
    }

    // Update job with questions (delete old questions and create new ones)
    const updatedJob = await prisma.$transaction(async (tx) => {
      // Delete existing questions
      await tx.jobQuestion.deleteMany({
        where: { jobId: jobId }
      });

      // Update job and create new questions
      return await tx.job.update({
        where: { id: jobId },
        data: {
          title: title.trim(),
          role: role.trim(),
          description: description?.trim() || null,
          questions: {
            create: questions.map((q, index) => ({
              text: q.text.trim(),
              videoUrl: q.videoUrl?.trim() || null,
              prepSeconds: q.prepSeconds || 10,
              answerSeconds: q.answerSeconds || 90,
              questionOrder: index
            }))
          }
        },
        include: {
          questions: {
            orderBy: { questionOrder: 'asc' }
          }
        }
      });
    });
    
    res.json({
      message: 'Job updated successfully',
      job: updatedJob
    });
  } catch (error) {
    console.error('Job update error:', error);
    res.status(500).json({ error: 'Failed to update job', message: error.message });
  }
});

// // Delete job
// router.delete('/:id', authenticate, async (req, res) => {
//   try {
//     const jobId = parseInt(req.params.id);
    
//     if (isNaN(jobId)) {
//       return res.status(400).json({ error: 'Invalid job ID' });
//     }

//     // Check if job exists and user owns it
//     const existingJob = await prisma.job.findFirst({
//       where: { id: jobId, createdBy: req.user.userId }
//     });

//     if (!existingJob) {
//       return res.status(404).json({ error: 'Job not found or access denied' });
//     }

//     // Check if job has associated interviews
//     const interviewCount = await prisma.interview.count({
//       where: { jobId: jobId }
//     });

//     if (interviewCount > 0) {
//       return res.status(409).json({ 
//         error: 'Cannot delete job with associated interviews',
//         interviewCount
//       });
//     }

//     // Delete job (questions will be deleted due to CASCADE)
//     await prisma.job.delete({
//       where: { id: jobId }
//     });
    
//     res.json({ message: 'Job deleted successfully' });
//   } catch (error) {
//     console.error('Job deletion error:', error);
//     res.status(500).json({ error: 'Failed to delete job', message: error.message });
//   }
// });

router.delete("/:id", authenticate, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    if (isNaN(jobId))
      return res.status(400).json({ error: "Invalid job ID" });

    const existingJob = await prisma.job.findFirst({
      where: { id: jobId, createdBy: req.user.userId }
    });
    
    if (!existingJob)
      return res.status(404).json({ error: "Job not found or access denied" });

    // Delete job and cascade to interviews and questions
    await prisma.interview.deleteMany({ where: { jobId } });
    await prisma.job.delete({ where: { id: jobId } });

    res.json({ message: "Job deleted successfully" });
  } catch (error) {
    console.error("Job deletion error", error);
    res.status(500).json({ error: "Failed to delete job", message: error.message });
  }
});


// Duplicate job
router.post('/:id/duplicate', authenticate, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const originalJob = await prisma.job.findFirst({
      where: { id: jobId, createdBy: req.user.userId },
      include: {
        questions: {
          orderBy: { questionOrder: 'asc' }
        }
      }
    });

    if (!originalJob) {
      return res.status(404).json({ error: 'Job not found or access denied' });
    }

    const duplicatedJob = await prisma.job.create({
      data: {
        title: `${originalJob.title} (Copy)`,
        role: originalJob.role,
        description: originalJob.description,
        createdBy: req.user.userId,
        questions: {
          create: originalJob.questions.map((q) => ({
            text: q.text,
            videoUrl: q.videoUrl,
            prepSeconds: q.prepSeconds,
            answerSeconds: q.answerSeconds,
            questionOrder: q.questionOrder
          }))
        }
      },
      include: {
        questions: {
          orderBy: { questionOrder: 'asc' }
        }
      }
    });

    res.status(201).json({
      message: 'Job duplicated successfully',
      job: duplicatedJob
    });
  } catch (error) {
    console.error('Job duplication error:', error);
    res.status(500).json({ error: 'Failed to duplicate job', message: error.message });
  }
});

// Get job analytics
router.get('/:id/analytics', authenticate, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    
    if (isNaN(jobId)) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const job = await prisma.job.findFirst({
      where: { id: jobId, createdBy: req.user.userId }
    });

    if (!job) {
      return res.status(404).json({ error: 'Job not found or access denied' });
    }

    const analytics = await prisma.interview.groupBy({
      by: ['status'],
      where: { jobId: jobId },
      _count: {
        id: true
      }
    });

    const totalInterviews = await prisma.interview.count({
      where: { jobId: jobId }
    });

    const avgScore = await prisma.interview.aggregate({
      where: { 
        jobId: jobId,
        interviewScore: { gt: 0 }
      },
      _avg: {
        interviewScore: true
      }
    });

    res.json({
      jobId: jobId,
      jobTitle: job.title,
      totalInterviews,
      statusBreakdown: analytics.reduce((acc, item) => {
        acc[item.status.toLowerCase()] = item._count.id;
        return acc;
      }, {}),
      averageScore: avgScore._avg.interviewScore || 0
    });
  } catch (error) {
    console.error('Job analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch job analytics', message: error.message });
  }
});

export default router;
