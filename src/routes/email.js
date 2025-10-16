import express from 'express';
import nodemailer from 'nodemailer';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// CORRECT - Email transporter configuration
const createTransporter = () => {
  
  if (process.env.EMAIL_SERVICE === 'gmail' || !process.env.EMAIL_SERVICE) {
    return nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false, // Use `false` for STARTTLS on port 587
      requireTLS: true, // Force TLS upgrade
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS, // IMPORTANT: Must be a Gmail App Password
      },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
    });
  }


  if (process.env.EMAIL_SERVICE === 'sendgrid') {
    return nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      secure: false,
      auth: {
        user: 'apikey',
        pass: process.env.SENDGRID_API_KEY
      }
    });
  }

  // Default fallback
  return nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587, // submission port
  secure: false,                // false for 587
  requireTLS: true,             // upgrade to TLS
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  connectionTimeout: 15000,     // default ~10s; bump a bit
  greetingTimeout: 10000
});

};

 export const transporter = createTransporter();

// after you build `transporter`
(async () => {
  try {
    await transporter.verify();               // awaits socket + TLS + auth checks
    console.log("✅ SMTP server reachable. Ready to send.");
  } catch (err) {
    console.error("❌ SMTP connection failed:", err.message);
    // decide if startup should fail or continue
    // process.exit(1); // optional, if you want the platform to restart
  }
})();





// Role-specific email templates with logo
// const getEmailTemplate = (candidateName, role, type, interviewLink, questionsCount) => {
//   const positionType = type === 'intern' ? 'Internship' : 'Position';
//   const subject = `Interview invitation for ${role} ${positionType} at Caprae Capital`;
//   const duration = questionsCount * 2; // Assuming 2 minutes per question
  
//   // --- LOGO URL ADDED HERE ---
//   const logoUrl = 'https://i.postimg.cc/yNJDsbkX/Screenshot-2025-09-12-172843.png';

//   const emailHtml = `
//   <!DOCTYPE html>
//   <html>
//   <head>
//     <meta charset="utf-8">
//     <meta name="viewport" content="width=device-width, initial-scale=1.0">
//     <title>${subject}</title>
//   </head>
//   <body style="font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 20px; background-color: #f5f5f5;">
//     <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
      
//       <!-- Header with logo/branding -->
//       <div style="background: #2c5aa0; color: #fff; padding: 20px; text-align: center;">
        
//         <!-- MODIFICATION: Added logo image and company name -->
//         <div style="display: flex; align-items: center; justify-content: center; gap: 12px;">
//           <img src="${logoUrl}" alt="Caprae Capital Logo" style="height: 40px; border-radius: 4px;">
//           <span style="font-size: 24px; font-weight: bold;">Caprae Capital</span>
//         </div>

//       </div>
      
//       <!-- Content -->
//       <div style="padding: 40px 30px;">
//         <h1 style="color: #2c5aa0; font-size: 28px; margin: 0 0 30px 0; text-align: center;">Interview Invitation</h1>
//         <h2 style="color: #333; font-size: 24px; margin: 0 0 20px 0;">Hello, ${candidateName}!</h2>
//         <p style="font-size: 16px; color: #333; margin-bottom: 15px;">Kevin Hong from Caprae Capital has invited you to take an on-demand interview for the <strong>${role} ${positionType}</strong>. You have <strong>2 days</strong> to take this interview.</p>
//         <p style="font-size: 16px; color: #333; margin-bottom: 20px;">The duration of the interview will be approximately <strong>${duration} minutes</strong> from the time you start.</p>
//         <div style="background: #f8f9fa; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
//           <p style="margin: 0; color: #856404;"><strong>⚠️ Once you start the interview, it cannot be paused.</strong><br>Please ensure you have sufficient time to answer all questions as there is only <strong>one attempt</strong>.</p>
//         </div>
//         <div style="text-align: center; margin: 40px 0;">
//           <a href="${interviewLink}" style="display: inline-block; background: #28a745; color: #fff; padding: 15px 40px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">TAKE INTERVIEW</a>
//         </div>
//       </div>
      
//       <!-- Footer -->
//       <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #eee;">
//         <p style="margin: 0;">This is an automated email from Caprae Capital</p>
//       </div>
//     </div>
//   </body>
//   </html>`;
  
//   return { subject, emailHtml };
// };



// Role-specific email templates - SIMPLIFIED VERSION
const getEmailTemplate = (candidateName, role, type, interviewLink, questionsCount) => {
  const positionType = type === 'intern' ? 'Internship' : 'Position';
  const subject = `Interview invitation for ${role} ${positionType} at Caprae Capital`;
  const duration = questionsCount * 2; // Assuming 2 minutes per question

  const emailHtml = `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
  </head>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 20px; background-color: #f5f5f5;">
    <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
      <div style="background: #2c5aa0; color: #fff; padding: 20px; text-align: center;">
          <span style="font-size: 24px; font-weight: bold;">Caprae Capital</span>
      </div>
      <div style="padding: 40px 30px;">
        <h1 style="color: #2c5aa0; font-size: 28px; margin: 0 0 30px 0; text-align: center;">Interview Invitation</h1>
        <h2 style="color: #333; font-size: 24px; margin: 0 0 20px 0;">Hello, ${candidateName}!</h2>
        <p style="font-size: 16px; color: #333; margin-bottom: 15px;">Kevin Hong from Caprae Capital has invited you to take an on-demand interview for the <strong>${role} ${positionType}</strong>. You have <strong>2 days</strong> to take this interview.</p>
        <p style="font-size: 16px; color: #333; margin-bottom: 20px;">The duration of the interview will be approximately <strong>${duration} minutes</strong> from the time you start.</p>
        <div style="background: #f8f9fa; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #856404;"><strong>⚠️ Once you start the interview, it cannot be paused.</strong><br>Please ensure you have sufficient time to answer all questions as there is only <strong>one attempt</strong>.</p>
        </div>
        <div style="text-align: center; margin: 40px 0;">
          <a href="${interviewLink}" style="display: inline-block; background: #28a745; color: #fff; padding: 15px 40px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">TAKE INTERVIEW</a>
        </div>
      </div>
      <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #eee;">
        <p style="margin: 0;">This is an automated email from Caprae Capital</p>
      </div>
    </div>
  </body>
  </html>`;
  
  return { subject, emailHtml };
};

// Validation middleware (No changes needed here)
const validateEmail = [
  body('to').isEmail().withMessage('Invalid email address'),
  body('subject').notEmpty().withMessage('Subject is required'),
  body('html').notEmpty().withMessage('Email content is required')
];

// ✅ FIXED VALIDATION - Allows localhost URLs
const validateEmailTemplate = [
  body('candidateName').notEmpty().withMessage('Candidate name is required'),
  body('role').notEmpty().withMessage('Role is required'),
  body('type').isIn(['intern', 'job']).withMessage('Type must be intern or job'),
  body('interviewLink').custom((value) => {
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('URL must use http:// or https:// protocol');
      }
      return true;
    } catch (error) {
      throw new Error('Invalid URL format');
    }
  }),
  body('questionsCount').isInt({ min: 1 }).withMessage('Questions count must be a positive integer')
];

// --- Routes ---

// Send email (protected route)
router.post('/send-email', authenticate, validateEmail, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    const { to, subject, html } = req.body;    
    await transporter.sendMail({
      from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    });
    res.json({ success: true, message: 'Email sent successfully' });
  } catch (error) {
    console.error('Email send error:', error);
    res.status(500).json({ error: 'Failed to send email', details: error.message });
  }
});

// Generate email template (protected route)
router.post('/generate-template', authenticate, validateEmailTemplate, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    const { candidateName, role, type, interviewLink, questionsCount } = req.body;
    const template = getEmailTemplate(candidateName, role, type, interviewLink, questionsCount);
    res.json({ success: true, template });
  } catch (error) {
    console.error('Template generation error:', error);
    res.status(500).json({ error: 'Failed to generate email template', details: error.message });
  }
});


router.post('/send-email-open',  validateEmail, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { to, subject, html } = req.body;
    const info = await transporter.sendMail({
      from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    });

    res.json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error('Open email send error:', error);
    res.status(502).json({ error: 'Failed to send email', details: error.message });
  }
});

export default router;


