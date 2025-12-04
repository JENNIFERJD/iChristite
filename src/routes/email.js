import express from 'express';
import nodemailer from 'nodemailer';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import net from 'net';

const router = express.Router();
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// CORRECT - Email transporter configuration
const createTransporter = () => {
  
  if (process.env.EMAIL_SERVICE === 'gmail' || !process.env.EMAIL_SERVICE) {
    return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false, // `false` for STARTTLS on port 587
    requireTLS: true, // Enforce TLS connection
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // MUST be a 16-character Gmail App Password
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











// Role-specific email templates - SIMPLIFIED VERSION
// const getEmailTemplate = (candidateName, role, type, interviewLink, questionsCount) => {
//   const positionType = type === 'intern' ? 'Internship' : 'Position';
//   const subject = `Interview invitation for ${role} ${positionType} at Caprae Capital`;
//   const duration = questionsCount * 2; // Assuming 2 minutes per question

//   const emailHtml = `<!DOCTYPE html>
//   <html>
//   <head>
//     <meta charset="utf-8">
//     <meta name="viewport" content="width=device-width, initial-scale=1.0">
//     <title>${subject}</title>
//   </head>
//   <body style="font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 20px; background-color: #f5f5f5;">
//     <div style="max-width: 600px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
//       <div style="background: #2c5aa0; color: #fff; padding: 20px; text-align: center;">
//           <span style="font-size: 24px; font-weight: bold;">Caprae Capital</span>
//       </div>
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
//       <div style="background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #eee;">
//         <p style="margin: 0;">This is an automated email from Caprae Capital</p>
//       </div>
//     </div>
//   </body>
//   </html>`;
  
//   return { subject, emailHtml };
// };


// In your email.js or a similar utility file

/**
 * A security function to prevent HTML injection from user-provided names or roles.
 * @param {string} text - The text to sanitize.
 * @returns {string} - The sanitized text.
 */
function escapeHtml(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Generates the complete HTML for the interview invitation email.
 * @param {string} name - The candidate's name.
 * @param {string} link - The unique interview link.
 * @param {string} jobRole - The role they are being interviewed for.
 * @returns {string} - The full HTML content of the email.
 */
export function generateEmailTemplate(name, link, jobRole) {
  return `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
      <div style="background: #000000; padding: 48px 32px; text-align: center;">
        <img src='https://i.postimg.cc/yNJDsbkX/Screenshot-2025-09-12-172843.png' alt="Caprae Capital" style="max-width: 250px; height: auto; margin: 0 auto;">
        <p style="color: #fbbf24; margin: 16px 0 0 0; font-size: 16px; font-weight: 600; letter-spacing: 0.5px;">iChristite</p>
      </div>
      <div style="padding: 48px 40px; background: #ffffff;">
        <h2 style="color: #000000; margin: 0 0 24px 0; font-size: 28px; font-weight: 700;">Hello ${escapeHtml(name)},</h2>
        
        <!-- === MODIFIED LINE === -->
        <p style="color: #374151; font-size: 16px; line-height: 1.8; margin: 0 0 20px 0;">
          We're excited to invite you to complete your interview for the <strong>${escapeHtml(jobRole)}</strong> position you applied for at Caprae Capital.
        </p>
        
        <p style="color: #374151; font-size: 16px; line-height: 1.8; margin: 0 0 32px 0;">
          This is an important step in our selection process, and we look forward to learning more about you.
        </p>
        <div style="text-align: center; margin: 40px 0;">
          <a href="${link}" style="background: #fbbf24; color: #000000; padding: 18px 48px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 700; font-size: 16px; box-shadow: 0 4px 12px rgba(251,191,36,0.4); transition: all 0.3s;">Start Your Interview</a>
        </div>
        <div style="background: #f8fafc; border-left: 4px solid #fbbf24; padding: 20px; margin: 32px 0; border-radius: 4px;">
          <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 0;">
            <strong style="color: #000000;">Note:</strong> If the button doesn't work, copy and paste this link into your browser:
          </p>
          <p style="color: #000000; font-size: 13px; word-break: break-all; margin: 8px 0 0 0; font-family: monospace;">${link}</p>
        </div>
        <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 24px 0 0 0;">
          Best regards,<br>
          <strong style="color: #000000;">The Caprae Capital Team</strong>
        </p>
      </div>
      <div style="background: #000000; padding: 32px 40px; text-align: center;">
        <p style="color: rgba(255,255,255,0.7); font-size: 13px; margin: 0;">
          © ${new Date().getFullYear()} Caprae Capital. All rights reserved.
        </p>
        <p style="color: rgba(255,255,255,0.5); font-size: 12px; margin: 12px 0 0 0;">
          This is an automated message. Please do not reply to this email.
        </p>
      </div>
    </div>
  `;
}



// Status-aware email generator
export function generateStatusEmail({
  name,
  link,
  role,
  employmentType,
  companyName = "Caprae Capital",
  productName = "INTERVIEWPRO",
  status,                 // "PENDING" | "IN_PROGRESS" | "COMPLETED" | "EXPIRED" | "REJECTED"
  followUpType,           // optional override: "invite" | "reminder_48h" | "reminder_24h" | "reminder_dayof" | "nudge_inprogress" | "thankyou" | "expired" | "rejected"
  expiresAt,
  startedAt,
  completedAt,
  contactEmail,
  buttonLabelOverride,
  logoUrl = "https://static.wixstatic.com/media/52c648_733d5bfa02f442768d97cea6dff4809a~mv2.png/v1/fill/w_60,h_61,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Screenshot_2024-07-06_at_3_50_edited.png",
  notes = null,                // string: note to embed in body
  includeNoteInBody = true     // boolean: whether to include notes in outgoing email body (HTML + text)
}) {
  const escapeHtml = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const chips = (vals = []) =>
    vals.filter(Boolean).map(t =>
      `<span style="display:inline-block;padding:6px 10px;border:1px solid #e5e7eb;border-radius:999px;background:#f9fafb;color:#111827;font-size:12px;font-weight:600;margin-right:8px;">${escapeHtml(t)}</span>`
    ).join("");

  const fmtDate = (d) => {
    try {
      const dd = new Date(d);
      if (isNaN(dd)) return null;
      return dd.toLocaleString(undefined, {
        year: "numeric", month: "short", day: "2-digit",
        hour: "2-digit", minute: "2-digit"
      });
    } catch { return null; }
  };

  const humanStatus = (s) => {
    if (!s) return "PENDING";
    const map = {
      PENDING: "Pending",
      IN_PROGRESS: "In progress",
      COMPLETED: "Completed",
      EXPIRED: "Expired",
      REJECTED: "Rejected",
      SELECTED: "Selected"
    };
    return map[s] || s;
  };

  // Derive followUpType from status when not provided
  const derivedFollowUp = (() => {
    if (followUpType) return followUpType;
    switch (status) {
      case "IN_PROGRESS": return "nudge_inprogress";
      case "COMPLETED": return "thankyou";
      case "EXPIRED": return "expired";
      case "REJECTED": return "rejected";
      case "PENDING": default: return "invite";
      case "SELECTED": return "congrats_selected";

    }
  })();

  const deadline = expiresAt ? fmtDate(expiresAt) : null;
  const started = startedAt ? fmtDate(startedAt) : null;
  const completed = completedAt ? fmtDate(completedAt) : null;

  const base = {
    name: escapeHtml(name || "Candidate"),
    link: link,
    role: escapeHtml(role || "Candidate"),
    type: escapeHtml(employmentType || "Full-time"),
    company: escapeHtml(companyName),
    product: escapeHtml(productName),
    deadline
  };

  const variants = {
    invite: {
      subject: `${base.name}, your ${base.role} interview (${base.type}) at ${base.company}`,
      lead: `You’re invited to complete your interview for the ${base.role} position at ${base.company} (${base.type}).`,
      cta: buttonLabelOverride || "Start Your Interview",
      note: deadline ? `Complete by ${deadline}` : null
    },
    reminder_48h: {
      subject: `Reminder: ${base.role} interview closes soon at ${base.company}`,
      lead: `Friendly reminder to complete your ${base.role} interview within the next 48 hours.`,
      cta: buttonLabelOverride || "Resume Interview",
      note: deadline ? `Deadline: ${deadline}` : null
    },
    reminder_24h: {
      subject: `24-hour reminder: ${base.role} interview at ${base.company}`,
      lead: `There’s about 24 hours left to complete your ${base.role} interview.`,
      cta: buttonLabelOverride || "Resume Interview",
      note: deadline ? `Closes by ${deadline}` : null
    },
    reminder_dayof: {
      subject: `Last call today: ${base.role} interview at ${base.company}`,
      lead: `This is a quick reminder that your interview window is ending today.`,
      cta: buttonLabelOverride || "Resume Now",
      note: deadline ? `Final window until ${deadline}` : null
    },
    nudge_inprogress: {
      subject: `Pick up where you left off: ${base.role} interview`,
      lead: `Your interview is in progress—resume anytime to finish and submit.`,
      cta: buttonLabelOverride || "Resume Interview",
      note: deadline ? `Submission deadline: ${deadline}` : null
    },
    thankyou: {
      subject: `Thanks for completing your ${base.role} interview`,
      lead: `Thanks for completing your interview for ${base.role} at ${base.company}.`,
      cta: null,
      note: `We’ll review your responses and get back to you shortly.`
    },
    expired: {
      subject: `Interview window expired: ${base.role} at ${base.company}`,
      lead: `Your interview window has expired.`,
      cta: null,
      note: `If you need a new link, reply to this email or contact support.`
    },
    rejected: {
      subject: `Update on your ${base.role} application`,
      lead: `Thank you for your interest in ${base.company}. After review, we won’t be moving forward at this time.`,
      cta: null,
      note: `We appreciate the time you invested and wish you the best in your search.`
    },
   congrats_selected: {
  subject: `Congratulations — you've been selected for the ${base.role} role at ${base.company}`,
  lead: `Great news! After reviewing your interview, you've been shortlisted for the ${base.role} role at ${base.company}.`,
  cta: null, // no button/link
  note: `Please hold tight — our team will contact you soon with the next steps and scheduling details. Thank you for your patience and interest in joining ${base.company}!`
},


  };

  const chosen = variants[derivedFollowUp] || variants.invite;

  const internalNoteEscaped = notes ? escapeHtml(notes) : null;

  // small preheader (hidden text shown in inbox preview)
  const preheader = escapeHtml(chosen.lead + (chosen.note ? " — " + chosen.note : ""));
  const statusBadge = `<span style="display:inline-block;padding:6px 10px;border-radius:999px;background:#eef2ff;color:#3730a3;font-size:12px;font-weight:700;margin-right:8px;">${escapeHtml(humanStatus(status))}</span>`;

  const infoNote = chosen.note
    ? `<div style="margin-top:12px;color:#b45309;background:#fffbeb;border-left:4px solid #f59e0b;padding:10px 12px;border-radius:4px;font-size:13px;">${escapeHtml(chosen.note)}</div>`
    : "";


  // if includeNoteInBody is true, render note block
  const noteBlockHtml = (includeNoteInBody && internalNoteEscaped)
    ? `<div style="margin-top:16px;padding:14px;border-radius:8px;background:#fff8e1;border-left:4px solid #f59e0b;color:#92400e;font-size:14px;line-height:1.5;">
         <strong style="display:block;margin-bottom:6px;">Note:</strong>
         ${internalNoteEscaped}
       </div>`
    : "";

  const chipsRow = chips([base.role, base.type]);

  // optional timeline rows
  const timelineRows = [
    started ? `<div style="margin-top:8px;color:#6b7280;font-size:13px;">Started: <strong style="color:#111">${escapeHtml(started)}</strong></div>` : "",
    completed ? `<div style="margin-top:4px;color:#6b7280;font-size:13px;">Completed: <strong style="color:#111">${escapeHtml(completed)}</strong></div>` : "",
    deadline ? `<div style="margin-top:4px;color:#6b7280;font-size:13px;">Expires: <strong style="color:#111">${escapeHtml(deadline)}</strong></div>` : ""
  ].filter(Boolean).join("");

  const safeLink = link ? escapeHtml(link) : "";

  const html = `
  <div style="font-family: Inter, Arial, sans-serif; max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,0.08);">
    <!-- Preheader : hidden but shown in email previews -->
    <span style="display:none;max-height:0;overflow:hidden;mso-hide:all;color:transparent">${preheader}</span>

    <div style="background:#000;padding:20px 20px;display:flex;align-items:center;gap:12px;">
      <a href="${escapeHtml(companyName ? ('https://' + (companyName.replace(/\s+/g,'').toLowerCase()) + '.com') : '#')}" style="display:inline-block;line-height:0;text-decoration:none;" aria-label="${escapeHtml(companyName)} homepage">
        <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(companyName)} logo" width="48" height="48" style="display:block;border-radius:6px;object-fit:cover;" />
      </a>
      <div style="color:#fff;">
        <p style="margin:0;font-size:15px;font-weight:800;letter-spacing:0.4px;color:#fbbf24;">${base.product}</p>
        <p style="margin:0;color:rgba(255,255,255,0.72);font-size:12px;">${escapeHtml(base.company)}</p>
      </div>
      <div style="margin-left:auto;">${statusBadge}</div>
    </div>

    <div style="padding:28px 32px;">
      <h2 style="color:#000;margin:0 0 12px 0;font-size:22px;font-weight:800;">Hello ${base.name},</h2>

      <div style="margin:8px 0 12px;">${chipsRow}</div>

      <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 12px 0;">${escapeHtml(chosen.lead)}</p>

      ${infoNote}
      ${noteBlockHtml}

      ${timelineRows ? `<div style="margin-top:12px;">${timelineRows}</div>` : ""}

      ${
        chosen.cta && safeLink
          ? `<div style="text-align:center;margin:28px 0 12px 0;">
               <a href="${safeLink}" target="_blank" rel="noopener noreferrer" role="button" aria-label="${escapeHtml(chosen.cta || 'Open link')}" style="background:#fbbf24;color:#000;padding:14px 36px;text-decoration:none;border-radius:8px;display:inline-block;font-weight:800;font-size:15px;box-shadow:0 8px 24px rgba(251,191,36,0.18);">
                 ${escapeHtml(chosen.cta)}
               </a>
             </div>
             <div style="background:#f8fafc;border-left:4px solid #fbbf24;padding:12px;border-radius:4px;">
               <p style="color:#374151;font-size:13px;line-height:1.6;margin:0;">
                 <strong style="color:#000;">Note:</strong> If the button doesn’t work, copy and paste this link:
               </p>
               <p style="color:#000;font-size:12px;word-break:break-all;margin:6px 0 0 0;font-family:ui-monospace, Menlo, Consolas, 'Courier New', monospace;">${safeLink}</p>
             </div>`
          : ``
      }

      <p style="color:#6b7280;font-size:14px;line-height:1.6;margin:20px 0 0 0;">
        Best regards,<br/>
        <strong style="color:#000;">The ${base.company} Team</strong>
      </p>

      ${
        contactEmail
          ? `<p style="color:#6b7280;font-size:12px;line-height:1.6;margin:8px 0 0 0;">Need help? Contact <a href="mailto:${escapeHtml(contactEmail)}" style="color:#374151;text-decoration:underline;">${escapeHtml(contactEmail)}</a></p>`
          : ``
      }
    </div>

    <div style="background:#000;padding:16px 20px;text-align:center;">
      <p style="color:rgba(255,255,255,0.6);font-size:12px;margin:0;">Automated message • Please do not reply</p>
    </div>
  </div>`.trim();

  // plain text fallback (improved)
  const textParts = [
    `Hello ${name || "Candidate"},`,
    ``,
    chosen.lead,
    includeNoteInBody && notes ? `NOTE: ${notes}` : null,
    started ? `Started: ${started}` : null,
    completed ? `Completed: ${completed}` : null,
    deadline ? `Expires: ${deadline}` : null,
    chosen.cta && link ? `Link: ${link}` : null,
    ``,
    `Best regards,`,
    `The ${companyName} Team`,
    contactEmail ? `Support: ${contactEmail}` : null
  ].filter(Boolean);

  const text = textParts.join("\n");

  // subject: include status hint if appropriate
  const subject = (chosen.subject ? chosen.subject : `${base.name}, update from ${base.company}`).trim();

    return {
    subject,
    html,
    text,
    internalNote: notes || null,                           // raw note for UI editing
    internalNoteEscaped: internalNoteEscaped || null,      // escaped HTML-safe note
    noteEmbeddedInHtml: Boolean(includeNoteInBody && notes)
  };

}




// safer sendStatusEmail
export async function sendStatusEmail({
  to,
  name,
  link,
  role,
  employmentType,
  companyName = 'Caprae Capital',
  productName = 'INTERVIEWPRO',
  status,
  followUpType,
  expiresAt,
  startedAt,
  completedAt,
  contactEmail,
  buttonLabelOverride,
  notes = null,                 // <-- NEW
  includeNoteInBody = true,     // <-- NEW
  headers = {}
}) {
  if (!to) throw new Error('Recipient email is required');

  const { subject, html, text, category } = generateStatusEmail({
    name,
    link,
    role,
    employmentType,
    companyName,
    productName,
    status,
    followUpType,
    expiresAt,
    startedAt,
    completedAt,
    contactEmail,
    buttonLabelOverride,
    notes,                       // <-- FORWARD
    includeNoteInBody            // <-- FORWARD
  });

  // send mail — fixed headers spread
  const info = await transporter.sendMail({
    from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
    text,
    headers: {
      'X-Template-Category': String(category || followUpType || 'invite'),
      ...(headers || {})
    }
  });

  return { messageId: info?.messageId || null };
}


// POST /send-status - single follow-up (auto-find interview if needed)
router.post('/send-status', authenticate, async (req, res) => {
  try {
    const {
      to,
      name,
      link: providedLink,
      role,
      employmentType,
      companyName,
      productName,
      status: providedStatus,
      followUpType: providedFup,
      expiresAt: providedExpiresAt,
      startedAt: providedStartedAt,
      completedAt: providedCompletedAt,
      contactEmail,
      buttonLabelOverride,
      notes,                    // <-- NEW: optional note text from client
      includeNoteInBody,        // <-- NEW: optional boolean from client
      customSubject,            // <-- NEW: custom subject override
      customHtml,               // <-- NEW: custom HTML override
      headers: extraHeaders
    } = req.body;

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to))) {
      return res.status(400).json({ error: 'Valid recipient email (to) is required' });
    }

    let finalLink = providedLink;
    let finalStatus = providedStatus;
    let finalExpires = providedExpiresAt;
    let finalStarted = providedStartedAt;
    let finalCompleted = providedCompletedAt;
    let computedFup = providedFup;

    // statuses we want to consider when auto-finding an interview
    const statusCandidates = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'EXPIRED', 'REJECTED','SELECTED'];

    // only try DB lookup if we still lack link/status/followUpType
    let matchedInterview = null;
    const emailKey = String(to).toLowerCase().trim();

    if (!finalLink || !finalStatus || !computedFup) {
      // If caller provided a status, try to find interview with that exact status first
      if (providedStatus) {
        matchedInterview = await prisma.interview.findFirst({
          where: {
            candidateEmail: emailKey,
            status: providedStatus
          },
          orderBy: { createdAt: 'desc' }
        });

        // fallback to recent interview across common statuses
        if (!matchedInterview) {
          matchedInterview = await prisma.interview.findFirst({
            where: {
              candidateEmail: emailKey,
              status: { in: statusCandidates }
            },
            orderBy: { createdAt: 'desc' }
          });
        }
      } else {
        // no status provided — find most recent interview across statusCandidates
        matchedInterview = await prisma.interview.findFirst({
          where: {
            candidateEmail: emailKey,
            status: { in: statusCandidates }
          },
          orderBy: { createdAt: 'desc' }
        });
      }

      console.debug('[send-status] lookup for', emailKey, 'found interview:', !!matchedInterview, matchedInterview ? { id: matchedInterview.id, status: matchedInterview.status } : null);

      // Final fallback: if still not found, try any interview for the candidate (no status filter)
      if (!matchedInterview) {
        matchedInterview = await prisma.interview.findFirst({
          where: { candidateEmail: emailKey },
          orderBy: { createdAt: 'desc' }
        });
        if (matchedInterview) {
          console.debug('[send-status] fallback - found interview with any status:', { id: matchedInterview.id, status: matchedInterview.status });
        }
      }

      if (!matchedInterview) {
        return res.status(404).json({
          error: 'No interview found for this email in the expected statuses',
          triedStatuses: statusCandidates
        });
      }

      // ensure token exists to build link
      if (!matchedInterview.token) {
        return res.status(400).json({ error: 'Found interview but it has no token to build candidate link' });
      }

      // populate missing values from DB
      finalLink = finalLink || `${process.env.FRONTEND_URL || 'http://localhost:8080'}/candidate.html?token=${encodeURIComponent(matchedInterview.token)}`;
      finalStatus = finalStatus || matchedInterview.status;
      finalExpires = finalExpires || matchedInterview.expiresAt;
      finalStarted = finalStarted || matchedInterview.startedAt;
      finalCompleted = finalCompleted || matchedInterview.completedAt;

      if (!computedFup) {
        try {
          // computeFollowUpType might accept the whole interview object or specific fields;
          // if your implementation expects (status, expiresAt, startedAt...), adjust accordingly.
          computedFup = (typeof computeFollowUpType === 'function')
            ? computeFollowUpType(matchedInterview) || 'invite'
            : 'invite';
        } catch (e) {
          console.warn('[send-status] computeFollowUpType failed, defaulting to "invite":', e);
          computedFup = 'invite';
        }
      }
    }
    const normalizedNotes = typeof notes === 'string' ? notes.trim() : null;

    if (normalizedNotes && normalizedNotes.length > 3000) {
      // 400 = client sent an unacceptable payload
      return res.status(400).json({ error: 'Notes too long (max 3000 characters)' });
    }

    // send the email with optional custom overrides
    let result;
    if (customSubject && customHtml) {
      // Use custom subject and HTML directly without regenerating
      result = await transporter.sendMail({
        from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
        to,
        subject: customSubject,
        html: customHtml,
        text: customHtml.replace(/<[^>]*>/g, ''), // Simple HTML to text conversion
        headers: extraHeaders || {}
      });
    } else {
      // Generate email using template
      result = await sendStatusEmail({
        to,
        name,
        link: finalLink,
        role,
        employmentType,
        companyName,
        productName,
        status: finalStatus,
        followUpType: computedFup,
        expiresAt: finalExpires,
        startedAt: finalStarted,
        completedAt: finalCompleted,
        contactEmail: contactEmail || process.env.SUPPORT_EMAIL,
        buttonLabelOverride,
        notes: normalizedNotes,             // safe default
        includeNoteInBody: includeNoteInBody === undefined ? true : Boolean(includeNoteInBody),
        headers: extraHeaders
      });
    }

    // success response includes interview id (if found) and email send result
    return res.json({
      message: 'Email sent',
      result,
      interviewId: matchedInterview ? matchedInterview.id : null,
      usedStatus: finalStatus,
      usedFollowUpType: computedFup
    });
  } catch (err) {
    console.error('Failed to send status email:', err);
    const payload = {
      error: 'Failed to send email',
      details: String(err?.message || err)
    };
    if (process.env.NODE_ENV !== 'production' && err?.stack) payload.stack = err.stack;
    return res.status(500).json(payload);
  }
});


// Preview status email without sending
router.post('/preview-status', authenticate, async (req, res) => {
  try {
    const {
      to,
      name,
      link: providedLink,
      role,
      employmentType,
      companyName,
      productName,
      status: providedStatus,
      followUpType: providedFup,
      expiresAt: providedExpiresAt,
      startedAt: providedStartedAt,
      completedAt: providedCompletedAt,
      contactEmail,
      buttonLabelOverride,
      notes,
      includeNoteInBody
    } = req.body;

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to))) {
      return res.status(400).json({ error: 'Valid recipient email (to) is required' });
    }

    let finalLink = providedLink;
    let finalStatus = providedStatus;
    let finalExpires = providedExpiresAt;
    let finalStarted = providedStartedAt;
    let finalCompleted = providedCompletedAt;
    let computedFup = providedFup;

    const statusCandidates = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'EXPIRED', 'REJECTED', 'SELECTED'];

    let matchedInterview = null;
    const emailKey = String(to).toLowerCase().trim();

    if (!finalLink || !finalStatus || !computedFup) {
      if (providedStatus) {
        matchedInterview = await prisma.interview.findFirst({
          where: {
            candidateEmail: emailKey,
            status: providedStatus
          },
          orderBy: { createdAt: 'desc' }
        });

        if (!matchedInterview) {
          matchedInterview = await prisma.interview.findFirst({
            where: {
              candidateEmail: emailKey,
              status: { in: statusCandidates }
            },
            orderBy: { createdAt: 'desc' }
          });
        }
      } else {
        matchedInterview = await prisma.interview.findFirst({
          where: {
            candidateEmail: emailKey,
            status: { in: statusCandidates }
          },
          orderBy: { createdAt: 'desc' }
        });
      }

      if (!matchedInterview) {
        matchedInterview = await prisma.interview.findFirst({
          where: { candidateEmail: emailKey },
          orderBy: { createdAt: 'desc' }
        });
      }

      if (!matchedInterview) {
        return res.status(404).json({
          error: 'No interview found for this email',
          triedStatuses: statusCandidates
        });
      }

      if (!matchedInterview.token) {
        return res.status(400).json({ error: 'Found interview but it has no token' });
      }

      finalLink = finalLink || `${process.env.FRONTEND_URL || 'http://localhost:8080'}/candidate.html?token=${encodeURIComponent(matchedInterview.token)}`;
      finalStatus = finalStatus || matchedInterview.status;
      finalExpires = finalExpires || matchedInterview.expiresAt;
      finalStarted = finalStarted || matchedInterview.startedAt;
      finalCompleted = finalCompleted || matchedInterview.completedAt;

      if (!computedFup) {
        try {
          computedFup = (typeof computeFollowUpType === 'function')
            ? computeFollowUpType(matchedInterview) || 'invite'
            : 'invite';
        } catch (e) {
          console.warn('[preview-status] computeFollowUpType failed, defaulting to "invite":', e);
          computedFup = 'invite';
        }
      }
    }

    const normalizedNotes = typeof notes === 'string' ? notes.trim() : null;

    if (normalizedNotes && normalizedNotes.length > 3000) {
      return res.status(400).json({ error: 'Notes too long (max 3000 characters)' });
    }

    // Generate the email preview without sending
    const emailData = generateStatusEmail({
      name,
      link: finalLink,
      role,
      employmentType,
      companyName,
      productName,
      status: finalStatus,
      followUpType: computedFup,
      expiresAt: finalExpires,
      startedAt: finalStarted,
      completedAt: finalCompleted,
      contactEmail: contactEmail || process.env.SUPPORT_EMAIL,
      buttonLabelOverride,
      notes: normalizedNotes,
      includeNoteInBody: includeNoteInBody === undefined ? true : Boolean(includeNoteInBody)
    });

    return res.json({
      success: true,
      preview: {
        subject: emailData.subject,
        html: emailData.html,
        text: emailData.text,
        to,
        name,
        role,
        status: finalStatus,
        followUpType: computedFup,
        notes: normalizedNotes,
        includeNoteInBody: emailData.noteEmbeddedInHtml
      },
      interviewId: matchedInterview ? matchedInterview.id : null
    });
  } catch (err) {
    console.error('Failed to preview status email:', err);
    const payload = {
      error: 'Failed to generate preview',
      details: String(err?.message || err)
    };
    if (process.env.NODE_ENV !== 'production' && err?.stack) payload.stack = err.stack;
    return res.status(500).json(payload);
  }
});


/**
 * Generate a complete interview email (subject, HTML, text) with role and employment type.
 *
 * @param {Object} opts
 * @param {string} opts.name - Candidate full name (will be HTML-escaped).
 * @param {string} opts.link - Interview link (will be normalized to https).
 * @param {string} opts.role - Role title, e.g., "ML Engineer", "Mobile App Developer".
 * @param {string} opts.employmentType - One of: "full-time" | "part-time" | "internship" (case-insensitive; synonyms allowed).
 * @param {string} [opts.companyName="Caprae Capital"] - Company name to display.
 * @param {string} [opts.productName="INTERVIEWPRO"] - Product or program name badge.
 * @param {string} [opts.logoUrl] - Company logo URL (set your CDN/asset URL).
 * @param {Date|string} [opts.expiresAt] - Optional deadline (Date or ISO string) to display.
 * @param {string} [opts.location] - Optional location badge (e.g., "Remote", "Hybrid", "On-site").
 * @param {string} [opts.contactEmail] - Optional support/contact email.
 * @param {string} [opts.notes] - Optional additional note to show above the footer.
 * @param {string} [opts.buttonLabel="Start Your Interview"] - CTA button label.
 * @param {boolean} [opts.includeYear=true] - Whether to include © year in footer.
 * @returns {{ subject: string, html: string, text: string }}
 */
export function generateInterviewEmail(opts) {
  const {
    name,
    link,
    role,
    employmentType,
    companyName = "Caprae Capital",
    productName = "INTERVIEWPRO",
    logoUrl = "https://static.wixstatic.com/media/52c648_733d5bfa02f442768d97cea6dff4809a~mv2.png/v1/fill/w_60,h_61,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Screenshot_2024-07-06_at_3_50_edited.png",
    expiresAt,
    location,
    contactEmail,
    notes,
    buttonLabel = "Start Your Interview",
    includeYear = true
  } = opts || {};

  // --- Validation ---
  if (!name || !link || !role || !employmentType) {
    throw new Error("Missing required fields: name, link, role, employmentType");
  }

  // --- Helpers ---
  const escapeHtml = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const ensureHttps = (url) => {
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" && u.protocol !== "http:") {
        u.protocol = "https:";
      }
      return u.toString();
    } catch {
      // If invalid URL, return as-is for visibility in the fallback text
      return url;
    }
  };

  const titleCase = (s) =>
    String(s)
      .toLowerCase()
      .replace(/\b\w/g, (m) => m.toUpperCase());

  const normalizeEmploymentType = (t) => {
    const map = {
      "full time": "Full-time",
      "full-time": "Full-time",
      fulltime: "Full-time",
      "part time": "Part-time",
      "part-time": "Part-time",
      parttime: "Part-time",
      intern: "Internship",
      internship: "Internship",
      trainee: "Internship"
    };
    const key = String(t).trim().toLowerCase();
    return map[key] || titleCase(key);
  };

  const safeName = escapeHtml(name);
  const safeRole = escapeHtml(titleCase(role));
  const safeType = escapeHtml(normalizeEmploymentType(employmentType));
  const safeCompany = escapeHtml(companyName);
  const safeProduct = escapeHtml(productName);
  const safeLink = ensureHttps(link);
  const safeNotes = notes ? escapeHtml(notes) : "";
  const safeLocation = location ? escapeHtml(location) : "";

  const year = includeYear ? new Date().getFullYear() : "";

  // Deadline formatting
  let deadlineText = "";
  if (expiresAt) {
    try {
      const d = new Date(expiresAt);
      if (!isNaN(d.getTime())) {
        const fmt = d.toLocaleString(undefined, {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        });
        deadlineText = `Complete by ${fmt}`;
      }
    } catch {}
  }

  // Subject (personalized and concise)
  const subject = `${safeName}, your ${safeRole} interview (${safeType}) at ${safeCompany}`;

  // Small chips/badges for role, type, location
  const chip = (text) =>
    `<span style="display:inline-block;padding:6px 10px;border:1px solid #e5e7eb;border-radius:999px;background:#f9fafb;color:#111827;font-size:12px;font-weight:600;margin-right:8px;">${text}</span>`;

  const roleChip = chip(safeRole);
  const typeChip = chip(safeType);
  const locationChip = safeLocation ? chip(safeLocation) : "";

  const deadlineBadge = deadlineText
    ? `<div style="margin-top:12px;color:#b45309;background:#fffbeb;border-left:4px solid #f59e0b;padding:10px 12px;border-radius:4px;font-size:13px;">${escapeHtml(
        deadlineText
      )}</div>`
    : "";

  // Optional support line
  const supportLine = contactEmail
    ? `<p style="color:#6b7280;font-size:13px;line-height:1.6;margin:16px 0 0 0;">Need help? Contact ${escapeHtml(
        contactEmail
      )}</p>`
    : "";

  // Optional notes block
  const notesBlock = safeNotes
    ? `<div style="background:#f3f4f6;border-left:4px solid #9ca3af;padding:14px;margin:28px 0;border-radius:4px;">
         <p style="color:#374151;font-size:14px;line-height:1.6;margin:0;">${safeNotes}</p>
       </div>`
    : "";

  // HTML template (inline CSS for compatibility)
  const html = `
  <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
    <div style="background: #000000; padding: 48px 32px; text-align: center;">
      ${
        logoUrl
          ? `<img src="${escapeHtml(
              logoUrl
            )}" alt="${safeCompany}" style="max-width: 250px; height: auto; margin: 0 auto;">`
          : ""
      }
      <p style="color: #fbbf24; margin: 16px 0 0 0; font-size: 16px; font-weight: 700; letter-spacing: 0.5px;">${safeProduct}</p>
    </div>

    <div style="padding: 48px 40px; background: #ffffff;">
      <h2 style="color: #000000; margin: 0 0 12px 0; font-size: 26px; font-weight: 800;">Hello ${safeName},</h2>

      <div style="margin: 8px 0 24px 0;">
        ${roleChip}${typeChip}${locationChip}
      </div>

      ${deadlineBadge}

      <p style="color: #374151; font-size: 16px; line-height: 1.8; margin: 20px 0;">
        You’re invited to complete your interview for the ${safeRole} position at ${safeCompany} (${safeType}).</p>
      <p style="color: #374151; font-size: 16px; line-height: 1.8; margin: 0 0 28px 0;">
        This step helps us understand your experience, problem-solving approach, and communication style.</p>

      <div style="text-align: center; margin: 36px 0;">
        <a href="${safeLink}" style="background: #fbbf24; color: #000000; padding: 16px 44px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 800; font-size: 16px; box-shadow: 0 4px 12px rgba(251,191,36,0.4);">
          ${escapeHtml(buttonLabel)}
        </a>
      </div>

      <div style="background: #f8fafc; border-left: 4px solid #fbbf24; padding: 16px; margin: 28px 0; border-radius: 4px;">
        <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 0;">
          <strong style="color: #000000;">Note:</strong> If the button doesn’t work, copy and paste this link into your browser:
        </p>
        <p style="color: #000000; font-size: 13px; word-break: break-all; margin: 8px 0 0 0; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;">${escapeHtml(
          safeLink
        )}</p>
      </div>

      ${notesBlock}

      <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
        Best regards,<br>
        <strong style="color: #000000;">The ${safeCompany} Team</strong>
      </p>

      ${supportLine}
    </div>

    <div style="background: #000000; padding: 28px 40px; text-align: center;">
      <p style="color: rgba(255,255,255,0.7); font-size: 13px; margin: 0;">
        ${includeYear ? `© ${year} ${safeCompany}. All rights reserved.` : ""}
      </p>
      <p style="color: rgba(255,255,255,0.5); font-size: 12px; margin: 12px 0 0 0;">
        This is an automated message. Please do not reply to this email.
      </p>
    </div>
  </div>
  `.trim();

  // Plain-text fallback
  const textLines = [
    `Hello ${name},`,
    ``,
    `You’re invited to complete your interview for the ${role} position at ${companyName} (${normalizeEmploymentType(employmentType)}).`,
    deadlineText ? `Deadline: ${deadlineText}` : ``,
    ``,
    `Start your interview: ${safeLink}`,
    ``,
    notes ? `Note: ${notes}` : ``,
    ``,
    `Best regards,`,
    `The ${companyName} Team`,
    contactEmail ? `Support: ${contactEmail}` : ``,
    includeYear ? `© ${year} ${companyName}. All rights reserved.` : ``
  ].filter(Boolean);

  const text = textLines.join("\n");

  return { subject, html, text };
}

// Example usage
/*
const { subject, html, text } = generateInterviewEmail({
  name: "Aarav Sharma",
  link: "https://example.com/interview/abc123",
  role: "ML Engineer",
  employmentType: "full-time",
  companyName: "Caprae Capital",
  productName: "INTERVIEWPRO",
  location: "Remote",
  expiresAt: "2025-11-05T17:30:00Z",
  contactEmail: "careers@caprae.example",
  notes: "Please complete the interview in one sitting (approx. 20–25 minutes).",
  buttonLabel: "Begin Interview"
});
console.log(subject);
console.log(html);
console.log(text);
*/





// Determine which follow-up to send based on status and timing
function computeFollowUpType(interview) {
  const now = new Date();
  const status = String(interview.status || "").toUpperCase();
  const expiresAt = interview.expiresAt ? new Date(interview.expiresAt) : null;
  const startedAt = interview.startedAt ? new Date(interview.startedAt) : null;
  const completedAt = interview.completedAt ? new Date(interview.completedAt) : null;

  if (status === "COMPLETED") return "thankyou";
  if (status === "REJECTED") return "rejected";

  if (status === "EXPIRED") return "expired";
  if (status === "SELECTED") return "congrats_selected";

  if (status === "IN_PROGRESS") {
    if (startedAt && !completedAt) {
      const hours = (now - startedAt) / 36e5;
      if (hours >= 2) return "nudge_inprogress";
      return null;
    }
    return null;
  }

  if (status === "PENDING") {
    if (!expiresAt) return "reminder_48h";
    const ms = expiresAt - now;
    const hoursLeft = ms / 36e5;
    if (hoursLeft <= 0) return "expired";
    if (hoursLeft <= 8) return "reminder_dayof";
    if (hoursLeft <= 24) return "reminder_24h";
    if (hoursLeft <= 48) return "reminder_48h";
    return "invite";
  }

  return null;
}

// Bulk follow-up sender
async function sendFollowUpEmails(interviews, job,notes=null,includeNoteInBody=true) {
  if (!Array.isArray(interviews) || interviews.length === 0) {
    return { sent: 0, failed: 0, results: [] };
  }

  const FE_URL = process.env.FRONTEND_URL || "http://localhost:8080";

  const mapJobType = (t) => {
    switch (String(t || "").toUpperCase()) {
      case "FULL_TIME": return "Full-time";
      case "PART_TIME": return "Part-time";
      case "INTERNSHIP": return "Internship";
      case "CONTRACT": return "Contract";
      case "FREELANCE": return "Freelance";
      default: return "Full-time";
    }
  };

  const employmentType = mapJobType(job?.type);
  const roleForSubject = job?.role || "Candidate";

  const tasks = interviews.map((iv) => {
    const fup = computeFollowUpType(iv);
    if (!fup) {
      return Promise.resolve({ skipped: true, reason: "No follow-up applicable" });
    }

    const token = iv.token || "";
    const link = `${FE_URL}/candidate.html?token=${encodeURIComponent(token)}`;

    const { subject, html, text } = generateStatusEmail({
      name: iv.candidateName || "Candidate",
      link,
      role: roleForSubject,
      employmentType,
      status: iv.status,
      followUpType: fup,
      expiresAt: iv.expiresAt,
      startedAt: iv.startedAt,
      completedAt: iv.completedAt,
      contactEmail: process.env.SUPPORT_EMAIL,
      notes,                     // <-- pass notes into generator
      includeNoteInBody          // <-- control embedding
    });

    return transporter.sendMail({
      from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
      to: iv.candidateEmail,
      subject,
      html,
      text, // plain-text alternative
      headers: {
        "X-Job-Role": String(roleForSubject),
        "X-Employment-Type": String(employmentType),
        "X-Interview-Token": String(token),
        "X-Followup-Type": String(fup)
      },
      messageId: `${token}.${fup}@caprae.interviewpro`
    });
  });

  const settled = await Promise.allSettled(tasks);

  let sent = 0, failed = 0;
  const results = settled.map((r, i) => {
    const email = interviews[i]?.candidateEmail;
    if (r.status === "fulfilled" && r.value?.skipped) {
      return { email, status: "skipped", reason: r.value.reason };
    }
    if (r.status === "fulfilled") {
      sent += 1;
      return { email, status: "sent", info: r.value };
    }
    failed += 1;
    return { email, status: "failed", error: String(r.reason) };
  });

  return { sent, failed, results };
}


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
// routes/email.js
router.post("/send-email", authenticate, validateEmail, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: "Validation failed", details: errors.array() });
  }

  const { to, subject, html, text, interviewToken } = req.body;

  const headers = interviewToken ? { "X-Interview-Token": String(interviewToken) } : undefined;
  const msgId = interviewToken
    ? `${interviewToken}@caprae.interviewpro`
    : `<${Date.now()}.${Math.random().toString(36).slice(2)}@caprae.interviewpro>`;

  const info = await transporter.sendMail({
    from: `"InterviewPro" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
    text,
    headers,
    messageId: msgId
  });

  return res.json({ success: true, messageId: info.messageId });
});


// Generate email template (protected route)
router.post('/generate-template', authenticate, validateEmailTemplate, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }
    const { candidateName, role, interviewLink} = req.body;
    const template = getEmailTemplate(candidateName, role, interviewLink);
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


// quick TCP check endpoint
router.get('/debug/smtp-check', async (req, res) => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const timeoutMs = 8000;

  const socket = new net.Socket();
  let finished = false;

  socket.setTimeout(timeoutMs);

  socket.on('connect', () => {
    if (finished) return;
    finished = true;
    socket.destroy();
    return res.json({ ok: true, host, port, message: 'TCP CONNECT OK' });
  });

  socket.on('timeout', () => {
    if (finished) return;
    finished = true;
    socket.destroy();
    return res.status(504).json({ ok: false, host, port, error: 'timeout' });
  });

  socket.on('error', (err) => {
    if (finished) return;
    finished = true;
    socket.destroy();
    return res.status(502).json({ ok: false, host, port, error: err.message, code: err.code });
  });

  socket.connect(port, host);
});


export default router;


