import express from 'express';
import nodemailer from 'nodemailer';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Email transporter configuration
const createTransporter = () => {
  if (process.env.EMAIL_SERVICE === 'gmail') {
    return nodemailer.createTransporter({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  
  if (process.env.EMAIL_SERVICE === 'sendgrid') {
    return nodemailer.createTransporter({
      host: 'smtp.sendgrid.net',
      port: 587,
      secure: false,
      auth: {
        user: 'apikey',
        pass: process.env.SENDGRID_API_KEY
      }
    });
  }
  
  return nodemailer.createTransporter({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Role-specific email templates
const getEmailTemplate = (candidateName, role, type, interviewLink, questionsCount) => {
  const positionType = type === 'intern' ? 'Internship' : 'Position';
  const subject = `Interview invitation for ${role} ${positionType} at Caprae Capital`;

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 20px; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        
        <!-- Header with logo/branding -->
        <div style="background: #2c5aa0; color: #fff; padding: 20px; text-align: center;">
          <div style="display: inline-flex; align-items: center; justify-content: center;">
            <div style="width: 40px; height: 40px; background: #fff; border-radius: 50%; margin-right: 12px; display: flex; align-items: center; justify-content: center;">
              <span style="color: #2c5aa0; font-weight: bold; font-size: 18px;">C</span>
            </div>
            <span style="font-size: 24px; font-weight: bold;">Caprae Capital</span>
          </div>
        </div>
        
        <!-- Content -->
        <div style="padding: 40px 30px;">
          
          <!-- Title -->
          <h1 style="color: #2c5aa0; font-size: 28px; margin: 0 0 30px 0; text-align: center;">
            Interview invitation
          </h1>
          
          <!-- Greeting -->
          <h2 style="color: #333; font-size: 24px; margin: 0 0 20px 0;">
            Hello, ${candidateName}!
          </h2>
          
          <!-- Main content -->
          <p style="font-size: 16px; color: #333; margin-bottom: 15px;">
            Kevin Hong from Caprae Capital has invited you to take an on-demand interview for <strong>${role} ${positionType}</strong> position. You have <strong>2 days</strong> to take this interview.
          </p>
          
          <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
            The duration of the interview will be <strong>${questionsCount * 2} minutes</strong> from the time you start.
          </p>
          
          <!-- Warning box -->
          <div style="background: #f8f9fa; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #856404;">
              <strong>⚠️ Once you start the interview, it can not be paused.</strong><br>
              Please ensure you have sufficient time to answer all questions as there is only <strong>a single attempt</strong>.
            </p>
          </div>
          
          <!-- CTA Button -->
          <div style="text-align: center; margin: 40px 0;">
            <a href="${interviewLink}" style="display: inline-block; background: #28a745; color: #fff; padding: 15px 40px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px; letter-spacing: 1px;">
              TAKE INTERVIEW
            </a>
          </div>
          
          <!-- Instructions -->
          <div style="margin-top: 40px;">
            <h3 style="color: #333; font-size: 18px; margin-bottom: 20px;">
              How do I do the interview?
            </h3>
            
            <div style="margin-bottom: 15px;">
              <div style="display: flex; align-items: flex-start; margin-bottom: 12px;">
                <div style="background: #28a745; color: #fff; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; margin-right: 12px; flex-shrink: 0;">1</div>
                <span style="font-size: 14px; color: #666;">Click on Take Interview button</span>
              </div>
              
              <div style="display: flex; align-items: flex-start; margin-bottom: 12px;">
                <div style="background: #28a745; color: #fff; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; margin-right: 12px; flex-shrink: 0;">2</div>
                <span style="font-size: 14px; color: #666;">Check your camera and microphone with our connectivity test</span>
              </div>
              
              <div style="display: flex; align-items: flex-start; margin-bottom: 12px;">
                <div style="background: #28a745; color: #fff; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; margin-right: 12px; flex-shrink: 0;">3</div>
                <span style="font-size: 14px; color: #666;">Answer ${questionsCount} questions by recording video responses</span>
              </div>
            </div>
          </div>
          
          <!-- Alternative link -->
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
            <p style="font-size: 12px; color: #666; margin-bottom: 8px;">
              If the button doesn't work, copy and paste this link in your browser:
            </p>
            <div style="background: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace; font-size: 11px; word-break: break-all; color: #666;">
              ${interviewLink}
            </div>
          </div>
          
        </div>
        
        <!-- Footer -->
        <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #eee;">
          <p style="margin: 0;">This is an automated email from Caprae Capital</p>
        </div>
        
      </div>
    </body>
    </html>
  `;

  return { subject, emailHtml };
};


// Validation middleware
const validateEmail = [
  body('to').isEmail().withMessage('Invalid email address'),
  body('subject').notEmpty().withMessage('Subject is required'),
  body('html').notEmpty().withMessage('Email content is required')
];

const validateEmailTemplate = [
  body('candidateName').notEmpty().withMessage('Candidate name is required'),
  body('role').notEmpty().withMessage('Role is required'),
  body('type').isIn(['intern', 'job']).withMessage('Type must be intern or job'),
  body('interviewLink').isURL().withMessage('Invalid interview link'),
  body('questionsCount').isInt({ min: 1 }).withMessage('Questions count must be a positive integer')
];

// Routes

// Send email (protected route)
router.post('/send-email', authenticate, validateEmail, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { to, subject, html } = req.body;

    const transporter = createTransporter();

    const mailOptions = {
      from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      html: html,
      text: html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log('Email sent successfully:', {
      messageId: info.messageId,
      to: to,
      subject: subject,
      timestamp: new Date().toISOString()
    });

    res.json({ 
      success: true, 
      messageId: info.messageId,
      message: 'Email sent successfully' 
    });

  } catch (error) {
    console.error('Email send error:', error);
    
    if (error.code === 'EAUTH') {
      return res.status(401).json({ 
        error: 'Email authentication failed. Check your email credentials.' 
      });
    }
    
    if (error.code === 'ECONNECTION') {
      return res.status(503).json({ 
        error: 'Could not connect to email service. Please try again later.' 
      });
    }

    res.status(500).json({ 
      error: 'Failed to send email', 
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Generate email template
router.post('/generate-template', authenticate, validateEmailTemplate, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { candidateName, role, type, interviewLink, questionsCount } = req.body;

    const template = getEmailTemplate(
      candidateName, 
      role, 
      type, 
      interviewLink, 
      questionsCount || 3
    );

    res.json({
      success: true,
      template: template
    });

  } catch (error) {
    console.error('Template generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate email template',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Test email configuration
router.get('/test-config', authenticate, (req, res) => {
  const config = {
    emailService: process.env.EMAIL_SERVICE || 'not configured',
    emailUser: process.env.EMAIL_USER ? 'configured' : 'not configured',
    emailPass: process.env.EMAIL_PASS ? 'configured' : 'not configured'
  };

  res.json({
    status: 'ok',
    emailConfiguration: config,
    message: 'Check your email configuration'
  });
});

export default router;
