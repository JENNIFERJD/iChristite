// routes/interviews.js - PrismaClient version
import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.js';
import { nanoid } from 'nanoid';
import { transporter, generateEmailTemplate } from '../routes/email.js'; // Corrected path and function name

const prisma = new PrismaClient();
const router = express.Router();

// Input validation middleware for interview creation
const validateInterviewInput = (req, res, next) => {
  const { jobId, candidateName, candidateEmail, personalInfo } = req.body;
  
  const errors = [];
  
  // Job ID validation
  if (!jobId || isNaN(parseInt(jobId))) {
    errors.push('Valid job ID is required');
  }
  
  // Candidate name validation
  if (!candidateName || candidateName.trim().length === 0) {
    errors.push('Candidate name is required and cannot be empty');
  } else if (candidateName.trim().length > 200) {
    errors.push('Candidate name cannot exceed 200 characters');
  }
  
  // Email validation with regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!candidateEmail || !emailRegex.test(candidateEmail)) {
    errors.push('Valid candidate email is required');
  } else if (candidateEmail.length > 200) {
    errors.push('Candidate email cannot exceed 200 characters');
  }
  
  // Optional personal info validation
  if (personalInfo) {
    try {
      // If personalInfo is a string, try to parse it
      if (typeof personalInfo === 'string') {
        JSON.parse(personalInfo);
      }
    } catch (e) {
      errors.push('Personal info must be valid JSON');
    }
  }
  
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }
  
  next();
};

// Token validation middleware
const validateToken = (req, res, next) => {
  const { token } = req.params;
  
  if (!token || token.length < 16) {
    return res.status(400).json({ error: 'Invalid token format' });
  }
  
  next();
};

// Create interview from job (Enhanced with validation)
router.post('/', authenticate, validateInterviewInput, async (req, res) => {
  try {
    const { jobId, candidateName, candidateEmail, personalInfo } = req.body;

    // Check for duplicate interview (same candidate, same job, active status)
    // const existingInterview = await prisma.interview.findFirst({
    //   where: {
    //     jobId: parseInt(jobId),
    //     candidateEmail: candidateEmail.toLowerCase().trim(),
    //     status: {
    //       in: ['PENDING', 'IN_PROGRESS']
    //     }
    //   }
    // });

    // if (existingInterview) {
    //   return res.status(409).json({ 
    //     error: 'An active interview already exists for this candidate on this job',
    //     existingInterviewId: existingInterview.id
    //   });
    // }

    // Verify job exists and user owns it
    const job = await prisma.job.findFirst({
      where: { 
        id: parseInt(jobId),
        createdBy: req.user.userId
      },
      include: {
        questions: {
          orderBy: { questionOrder: 'asc' }
        }
      }
    });

    if (!job) {
      return res.status(404).json({ error: 'Job not found or you don\'t have permission' });
    }

    if (!job || !Array.isArray(job.questions) || job.questions.length === 0) {
      return res.status(400).json({ error: 'Cannot create interview for job without questions' });
    }

    // Create interview instance
    const interview = await prisma.interview.create({
      data: {
        jobId: job.id,
        candidateName: candidateName.trim(),
        candidateEmail: candidateEmail.toLowerCase().trim(),
        token: nanoid(32),
        createdBy: req.user.userId,
        // Store personal info as JSON if provided
        ...(personalInfo && { personalInfo })
      },
      include: {
        job: {
          include: {
            questions: {
              orderBy: { questionOrder: 'asc' }
            }
          }
        }
      }
    });

    res.status(201).json({
      message: 'Interview created successfully',
      interview: {
        id: interview.id,
        token: interview.token,
        interviewUrl: `${process.env.FRONTEND_URL || 'http://localhost:8080'}/candidate.html?token=${interview.token}`,
        candidate: {
          name: interview.candidateName,
          email: interview.candidateEmail
        },
        job: {
          id: interview.job.id,
          title: interview.job.title,
          role: interview.job.role,
          questionsCount: interview.job.questions.length
        },
        status: interview.status,
        createdAt: interview.createdAt,
        expiresAt: interview.expiresAt
      }
    });
  } catch (error) {
    console.error('Interview creation error:', error);
    res.status(500).json({ error: 'Failed to create interview', message: error.message });
  }
});

// Get interview by token (Enhanced with better validation)
router.get('/token/:token', validateToken, async (req, res) => {
  try {
    const { token } = req.params;

    const interview = await prisma.interview.findUnique({
      where: { token },
      include: {
        job: {
          include: {
            questions: {
              orderBy: { questionOrder: 'asc' }
            }
          }
        }
      }
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    // Check if interview has expired
    if (new Date() > interview.expiresAt) {
      await prisma.interview.update({
        where: { id: interview.id },
        data: { status: 'EXPIRED' }
      });
      return res.status(410).json({ 
        error: 'Interview has expired',
        expiredAt: interview.expiresAt
      });
    }

    // Check if interview is already completed or expired
    if (interview.status === 'COMPLETED') {
      return res.status(410).json({ 
        error: 'Interview has been completed',
        completedAt: interview.completedAt
      });
    }

    if (interview.status === 'EXPIRED') {
      return res.status(410).json({ 
        error: 'Interview has expired',
        expiredAt: interview.expiresAt
      });
    }

    res.json({
      interview: {
        id: interview.id,
        title: interview.job.title,
        role: interview.job.role,
        candidate: {
          name: interview.candidateName,
          email: interview.candidateEmail
        },
        questions: interview.job.questions.map(q => ({
          id: q.id,
          text: q.text,
          videoUrl: q.videoUrl,
          prepSeconds: q.prepSeconds,
          answerSeconds: q.answerSeconds,
          order: q.questionOrder
        })),
        status: interview.status,
        expiresAt: interview.expiresAt,
        timeRemaining: Math.max(0, new Date(interview.expiresAt) - new Date())
      }
    });
  } catch (error) {
    console.error('Interview fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch interview', message: error.message });
  }
});

// Start interview (Enhanced with state validation)
router.patch('/token/:token/start', validateToken, async (req, res) => {
  try {
    const { token } = req.params;

    const interview = await prisma.interview.findUnique({
      where: { token }
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    // State transition validation
    if (interview.status !== 'PENDING') {
      const statusMessages = {
        'IN_PROGRESS': 'Interview is already in progress',
        'COMPLETED': 'Interview has been completed',
        'EXPIRED': 'Interview has expired'
      };
      
      return res.status(400).json({ 
        error: statusMessages[interview.status] || 'Invalid interview state',
        currentStatus: interview.status
      });
    }

    // Check expiry
    if (new Date() > interview.expiresAt) {
      await prisma.interview.update({
        where: { id: interview.id },
        data: { status: 'EXPIRED' }
      });
      return res.status(410).json({ 
        error: 'Interview has expired',
        expiredAt: interview.expiresAt
      });
    }

    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data: {
        status: 'IN_PROGRESS',
        startedAt: new Date()
      }
    });

    res.json({
      message: 'Interview started successfully',
      status: updatedInterview.status,
      startedAt: updatedInterview.startedAt,
      expiresAt: updatedInterview.expiresAt
    });
  } catch (error) {
    console.error('Interview start error:', error);
    res.status(500).json({ error: 'Failed to start interview', message: error.message });
  }
});

// Complete interview (Enhanced with validation)
router.patch('/token/:token/complete', validateToken, async (req, res) => {
  try {
    const { token } = req.params;
    
    console.log('🔍 Looking for interview with token:', token);

    const interview = await prisma.interview.findUnique({
      where: { token }
    });

    if (!interview) {
      console.log('❌ Interview not found');
      return res.status(404).json({ error: 'Interview not found' });
    }

    // State transition validation
    if (interview.status !== 'IN_PROGRESS') {
      const statusMessages = {
        'PENDING': 'Interview must be started before completion',
        'COMPLETED': 'Interview has already been completed',
        'EXPIRED': 'Interview has expired'
      };
      
      console.log('❌ Invalid status for completion:', interview.status);
      return res.status(400).json({ 
        error: statusMessages[interview.status] || 'Invalid interview state for completion',
        currentStatus: interview.status
      });
    }

    // Update interview status
    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date()
      }
    });

    console.log('✅ Interview marked as completed:', updatedInterview.id);

    res.json({
      message: 'Interview completed successfully',
      status: updatedInterview.status,
      completedAt: updatedInterview.completedAt,
      duration: updatedInterview.startedAt ? 
        Math.round((new Date(updatedInterview.completedAt) - new Date(updatedInterview.startedAt)) / 1000) : null
    });

  } catch (error) {
    console.error('❌ Error completing interview:', error);
    res.status(500).json({ error: 'Failed to complete interview', message: error.message });
  }
});


// Get all interviews for authenticated user (No Pagination)
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      status, 
      jobId, 
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    // Build filter (same as before)
    const where = { createdBy: req.user.userId };
    
    // Enhanced status validation (unchanged)
    if (status) {
      const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'EXPIRED'];
      const statusMap = {
        'pending': 'PENDING',
        'in-progress': 'IN_PROGRESS', 
        'in_progress': 'IN_PROGRESS',
        'completed': 'COMPLETED',
        'expired': 'EXPIRED',
        'not-completed': ['PENDING', 'IN_PROGRESS', 'EXPIRED'],
        'active': ['PENDING', 'IN_PROGRESS']
      };
      
      const mappedStatus = statusMap[status.toLowerCase()] || status.toUpperCase();
      
      if (Array.isArray(mappedStatus)) {
        where.status = { in: mappedStatus };
      } else if (validStatuses.includes(mappedStatus)) {
        where.status = mappedStatus;
      } else {
        return res.status(400).json({ 
          error: 'Invalid status value', 
          validValues: validStatuses,
          received: status
        });
      }
    }
    
    if (jobId) where.jobId = parseInt(jobId);
    
    // Search across candidate name and email (unchanged)
    if (search) {
      where.OR = [
        { candidateName: { contains: search, mode: 'insensitive' } },
        { candidateEmail: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Build sort options (unchanged)
    const validSortFields = ['createdAt', 'startedAt', 'completedAt', 'candidateName', 'status', 'interviewScore', 'resumeScore'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderBy = { [sortField]: sortOrder === 'asc' ? 'asc' : 'desc' };

    // Fetch ALL interviews (no skip/take)
    const [interviews, total] = await Promise.all([
      prisma.interview.findMany({
        where,
        include: {
          job: {
            select: {
              id: true,
              title: true,
              role: true,
              description: true
            }
          },
          _count: {
            select: { recordings: true }
          }
        },
        orderBy
        // Removed: skip and take parameters
      }),
      prisma.interview.count({ where })
    ]);

    res.json({
      interviews: interviews.map(interview => ({
        id: interview.id,
        candidateName: interview.candidateName,
        candidateEmail: interview.candidateEmail,
        token: interview.token,
        status: interview.status,
        job: interview.job,
        recordingsCount: interview._count.recordings,
        
        // Interview scoring
        interviewScore: interview.interviewScore || 0,
        
        // Resume information
        resume: interview.resumeFileId ? {
          fileId: interview.resumeFileId,
          fileUrl: interview.resumeFileUrl,
          fileName: interview.resumeFileName,
          fileSize: interview.resumeFileSize,
          mimeType: interview.resumeMimeType,
          uploadedAt: interview.resumeUploadedAt,
          score: interview.resumeScore || 0,
          downloadUrl: `/api/upload/resume/${interview.token}/download`
        } : null,
        
        // Convenience fields
        hasResume: !!interview.resumeFileId,
        resumeScore: interview.resumeScore || 0,
        
        // Timestamps
        startedAt: interview.startedAt,
        completedAt: interview.completedAt,
        createdAt: interview.createdAt,
        expiresAt: interview.expiresAt,
        
        // Calculate duration
        duration: interview.startedAt && interview.completedAt ?
          Math.round((new Date(interview.completedAt) - new Date(interview.startedAt)) / 1000) : null,
          
        // Status helpers
        isExpired: interview.expiresAt < new Date(),
        isCompleted: interview.status === 'COMPLETED',
        isInProgress: interview.status === 'IN_PROGRESS',
        isPending: interview.status === 'PENDING'
      })),
      // Simplified response structure
      totalCount: total,
      returnedCount: interviews.length,
      filters: {
        status,
        jobId: jobId ? parseInt(jobId) : undefined,
        search
      },
      // Enhanced summary
      summary: {
        totalInterviews: total,
        completedInterviews: interviews.filter(i => i.status === 'COMPLETED').length,
        pendingInterviews: interviews.filter(i => i.status === 'PENDING').length,
        inProgressInterviews: interviews.filter(i => i.status === 'IN_PROGRESS').length,
        withResumes: interviews.filter(i => i.resumeFileId).length,
        averageInterviewScore: interviews.length > 0 ? 
          Math.round(interviews.reduce((sum, i) => sum + (i.interviewScore || 0), 0) / interviews.length) : 0,
        averageResumeScore: interviews.filter(i => i.resumeFileId).length > 0 ?
          Math.round(interviews.filter(i => i.resumeFileId).reduce((sum, i) => sum + (i.resumeScore || 0), 0) / interviews.filter(i => i.resumeFileId).length) : 0
      }
    });
  } catch (error) {
    console.error('Interviews fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch interviews', message: error.message });
  }
});




// Enhanced single interview details with ID validation
router.get('/:id', authenticate, async (req, res) => {
  try {
    const interviewId = parseInt(req.params.id);
    
    if (isNaN(interviewId)) {
      return res.status(400).json({ error: 'Invalid interview ID' });
    }

    const interview = await prisma.interview.findFirst({
      where: { 
        id: interviewId,
        createdBy: req.user.userId
      },
      include: {
        job: {
          include: {
            questions: {
              orderBy: { questionOrder: 'asc' }
            }
          }
        },
        recordings: {
          orderBy: { questionIndex: 'asc' }
        }
      }
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found or access denied' });
    }

    res.json({
      interview: {
        id: interview.id,
        candidateName: interview.candidateName,
        candidateEmail: interview.candidateEmail,
        token: interview.token,
        status: interview.status,
        interviewScore: interview.interviewScore,
        job: interview.job,
        recordings: interview.recordings,
        startedAt: interview.startedAt,
        completedAt: interview.completedAt,
        createdAt: interview.createdAt,
        expiresAt: interview.expiresAt,
        // Calculate duration and progress
        duration: interview.startedAt && interview.completedAt ?
          Math.round((new Date(interview.completedAt) - new Date(interview.startedAt)) / 1000) : null,
        progress: {
          questionsCount: interview.job.questions.length,
          recordingsCount: interview.recordings.length,
          completionPercentage: interview.job.questions.length > 0 ?
            Math.round((interview.recordings.length / interview.job.questions.length) * 100) : 0
        }
      }
    });
  } catch (error) {
    console.error('Interview detail fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch interview details', message: error.message });
  }
});

// Enhanced score update with better validation
router.patch('/:id/score', authenticate, async (req, res) => {
  try {
    const { score } = req.body;
    const interviewId = parseInt(req.params.id);

    if (isNaN(interviewId)) {
      return res.status(400).json({ error: 'Invalid interview ID' });
    }

    if (score === undefined || score < 0 || score > 5) {
      return res.status(400).json({ error: 'Score must be between 0 and 5' });
    }

    const interview = await prisma.interview.findFirst({
      where: { 
        id: interviewId,
        createdBy: req.user.userId
      }
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found or access denied' });
    }

    if (interview.status !== 'COMPLETED' && interview.status !== 'REJECTED') {
      return res.status(400).json({ error: 'Can only score completed interviews' });
    }

    let statusUpdate = {};
    if (parseInt(score) <= 2) {
      statusUpdate.status = 'REJECTED'; // or 'FAILED'
    }else {
      statusUpdate.status = 'COMPLETED';
    }

    // console.log("Updating interview score and status", interviewId, score, statusUpdate);

    const updatedInterview = await prisma.interview.update({
      where: { id: interview.id },
      data: { interviewScore: parseInt(score) ,
        ...statusUpdate
      }
    });

    // console.log("Updated interview:", updatedInterview);

    res.json({
      message: parseInt(score) < 2
      ? 'Interview rejected due to low score.'
      : 'Interview score updated successfully.',
      interview: {
        id: updatedInterview.id,
        interviewScore: updatedInterview.interviewScore,
        updatedAt: updatedInterview.updatedAt
      }
    });
  } catch (error) {
    console.error('Interview score update error:', error);
    res.status(500).json({ error: 'Failed to update interview score', message: error.message });
  }
});

// Bulk actions endpoint
// router.patch('/bulk', authenticate, async (req, res) => {
//   try {
//     const { action, interviewIds, data } = req.body;
    
//     if (!action || !interviewIds || !Array.isArray(interviewIds)) {
//       return res.status(400).json({ error: 'Action and interview IDs array are required' });
//     }

//     // Verify user owns all interviews
//     const interviews = await prisma.interview.findMany({
//       where: {
//         id: { in: interviewIds.map(id => parseInt(id)) },
//         createdBy: req.user.userId
//       }
//     });

//     if (interviews.length !== interviewIds.length) {
//       return res.status(403).json({ error: 'One or more interviews not found or access denied' });
//     }

//     let result;
//     switch (action) {
//       case 'delete':
//         result = await prisma.interview.deleteMany({
//           where: { 
//             id: { in: interviewIds.map(id => parseInt(id)) },
//             createdBy: req.user.userId
//           }
//         });
//         break;
      
//       case 'updateStatus':
//         if (!data.status) {
//           return res.status(400).json({ error: 'Status is required for update action' });
//         }
//         result = await prisma.interview.updateMany({
//           where: { 
//             id: { in: interviewIds.map(id => parseInt(id)) },
//             createdBy: req.user.userId
//           },
//           data: { status: data.status.toUpperCase() }
//         });
//         break;
        
//       default:
//         return res.status(400).json({ error: 'Invalid action' });
//     }

//     res.json({
//       message: `Bulk ${action} completed successfully`,
//       affectedCount: result.count
//     });
//   } catch (error) {
//     console.error('Bulk action error:', error);
//     res.status(500).json({ error: 'Failed to perform bulk action', message: error.message });
//   }
// });


router.patch('/bulk', authenticate, async (req, res) => {
  try {
    const { action, interviewIds, data } = req.body;
    const userId = req.user.userId;

    // --- NEW: Bulk Create and Send Action ---
    if (action === 'bulkCreateAndSend') {
      const { jobId, interviews } = data;

      // 1. --- Validate Input ---
      if (!jobId || !Array.isArray(interviews) || interviews.length === 0) {
        return res.status(400).json({ 
          error: 'For bulk creation, data must include a jobId and an array of interviews.' 
        });
      }
      const job = await prisma.job.findFirst({
        where: { id: parseInt(jobId), createdBy: userId },
        include: { questions: true }
      });
      if (!job) {
        return res.status(404).json({ error: 'Job not found or access denied.' });
      }
      if (job.questions.length === 0) {
        return res.status(400).json({ error: 'Cannot create interviews for a job without questions.' });
      }

      // 2. --- Prepare Interview Data ---
      const newInterviewsData = interviews.map(candidate => ({
        jobId: parseInt(jobId),
        candidateName: candidate.candidateName,
        candidateEmail: candidate.candidateEmail,
        // personalInfo: candidate.personalInfo || undefined,
        createdBy: userId,
        token: nanoid(32),
        status: 'PENDING',
      }));

      // 3. --- Create Interviews in Bulk  ---
      const creationResult = await prisma.interview.createMany({
        data: newInterviewsData,
        // skipDuplicates: true, // Uncomment if you want to skip duplicates based on unique constraints
      });

      if (creationResult.count === 0) {
        return res.status(200).json({ 
            message: 'Process completed. No new interviews were created (they may have been duplicates).',
            createdCount: 0
        });
      }
      
      // 4. --- Fetch Created Interviews ---
      const createdEmails = newInterviewsData.map(d => d.candidateEmail);
      const interviewsToSend = await prisma.interview.findMany({
          where: {
              jobId: parseInt(jobId),
              createdBy: userId,
              candidateEmail: { in: createdEmails }
          },
          include: { job: { include: { questions: true } } }
      });

      // 5. --- Send Emails in the Background ---
      sendBulkEmails(interviewsToSend, job);

      return res.status(201).json({
        message: `Bulk creation successful. ${creationResult.count} interviews created and invites are being sent.`,
        createdCount: creationResult.count,
      });
    }

    
    if (!action || !interviewIds || !Array.isArray(interviewIds)) {
      return res.status(400).json({ error: 'Action and interview IDs array are required' });
    }

    const interviews = await prisma.interview.findMany({
      where: { id: { in: interviewIds.map(id => parseInt(id)) }, createdBy: userId }
    });

    if (interviews.length !== interviewIds.length) {
      return res.status(403).json({ error: 'One or more interviews not found or access denied' });
    }

    let result;
    switch (action) {
      case 'delete':
        result = await prisma.interview.deleteMany({
          where: { id: { in: interviewIds.map(id => parseInt(id)) } }
        });
        break;
      
      case 'updateStatus':
        if (!data || !data.status) {
          return res.status(400).json({ error: 'Status is required for update action' });
        }
        result = await prisma.interview.updateMany({
          where: { id: { in: interviewIds.map(id => parseInt(id)) } },
          data: { status: data.status.toUpperCase() }
        });
        break;
        
      default:
        return res.status(400).json({ error: 'Invalid action specified' });
    }

    res.json({
      message: `Bulk ${action} completed successfully`,
      affectedCount: result.count
    });

  } catch (error) {
    console.error('Bulk action error:', error);
    res.status(500).json({ error: 'Failed to perform bulk action', message: error.message });
  }
});

/**
 * Helper function to send emails asynchronously.
 */
async function sendBulkEmails(interviews, job) {
    const emailPromises = interviews.map(interview => {
        const interviewLink = `${process.env.FRONTEND_URL || 'http://localhost:8080'}/candidate.html?token=${interview.token}`;
        
        // --- UPDATED SECTION ---
        // Use your new template function which returns only the HTML
        const emailHtml = generateEmailTemplate(
            interview.candidateName,
            interviewLink,
            job.role
        );
        // Define the subject separately
        const subject = `Interview Invitation: ${job.role} at Caprae Capital`;

        return transporter.sendMail({
            from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
            to: interview.candidateEmail,
            subject: subject,
            html: emailHtml,
        }).catch(err => {
            console.error(`Failed to send email to ${interview.candidateEmail}:`, err);
        });
    });

    Promise.allSettled(emailPromises);
}

export default router;
