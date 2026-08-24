const nodemailer = require('nodemailer');
const prisma = require('../lib/prisma');

// Create reusable transporter
function createTransporter() {
  // Use Resend's SMTP if API key is set
  if (process.env.RESEND_API_KEY) {
    return nodemailer.createTransport({
      host: 'smtp.resend.com',
      port: 465,
      secure: true,
      auth: {
        user: 'resend',
        pass: process.env.RESEND_API_KEY,
      },
    });
  }

  // Fallback: ethereal (test account for local dev)
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
      user: process.env.SMTP_USER || 'ethereal_user',
      pass: process.env.SMTP_PASS || 'ethereal_pass',
    },
  });
}

/**
 * Log notification result to DB (non-blocking)
 */
async function logNotification({ userId, type, referenceId, status, error = null }) {
  try {
    await prisma.notificationLog.create({
      data: {
        userId,
        type,
        referenceId: String(referenceId),
        status,
        sentAt: status === 'SENT' ? new Date() : null,
        error,
      },
    });
  } catch (err) {
    console.error('[NotificationLog] Failed to log notification:', err.message);
  }
}

/**
 * Send complaint status update email to resident
 */
async function sendComplaintStatusUpdate({ complaint, resident, newStatus, note, adminName }) {
  const statusLabels = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
  };

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const complaintUrl = `${frontendUrl}/complaints/${complaint.id}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'DM Sans', Arial, sans-serif; color: #1a1714; background: #f5f1eb; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 40px auto; background: #ede9e1; border: 1px solid #d8d2c8; }
    .header { padding: 28px 32px; border-bottom: 1px solid #d8d2c8; }
    .header-brand { font-size: 13px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #b5503a; }
    .body { padding: 32px; }
    .title { font-size: 20px; font-weight: 600; margin: 0 0 8px; }
    .complaint-id { font-size: 13px; color: #8c867e; margin: 0 0 28px; }
    .field { margin-bottom: 20px; }
    .field-label { font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #8c867e; margin-bottom: 4px; }
    .field-value { font-size: 15px; color: #1a1714; }
    .status-badge { display: inline-block; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; padding: 3px 10px; background: #dae6f0; color: #3d6b8f; border-radius: 2px; }
    .note-box { background: #f5f1eb; border: 1px solid #d8d2c8; padding: 16px; margin-top: 20px; border-radius: 4px; }
    .note-label { font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #8c867e; margin-bottom: 8px; }
    .note-text { font-size: 14px; color: #1a1714; line-height: 1.5; }
    .cta { margin-top: 32px; }
    .cta a { display: inline-block; padding: 10px 20px; background: #b5503a; color: #f5f1eb; font-size: 13px; font-weight: 600; text-decoration: none; border-radius: 4px; }
    .footer { padding: 20px 32px; border-top: 1px solid #d8d2c8; font-size: 12px; color: #8c867e; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="header-brand">The Common Room</div>
    </div>
    <div class="body">
      <h2 class="title">Your complaint has been updated</h2>
      <p class="complaint-id">${complaint.id}</p>

      <div class="field">
        <div class="field-label">Category</div>
        <div class="field-value">${complaint.category}</div>
      </div>

      <div class="field">
        <div class="field-label">Updated status</div>
        <span class="status-badge">${statusLabels[newStatus] || newStatus}</span>
      </div>

      ${note ? `
      <div class="note-box">
        <div class="note-label">Note from ${adminName || 'Administration'}</div>
        <div class="note-text">${note}</div>
      </div>
      ` : ''}

      <div class="cta">
        <a href="${complaintUrl}">View complaint</a>
      </div>
    </div>
    <div class="footer">
      The Common Room &mdash; Society Maintenance Platform<br>
      Life around home, handled.
    </div>
  </div>
</body>
</html>
  `;

  const transporter = createTransporter();

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'The Common Room <noreply@thecommonroom.in>',
      to: resident.email,
      subject: `Your complaint ${complaint.id} has been updated`,
      html,
    });

    await logNotification({
      userId: resident.id,
      type: 'STATUS_CHANGE',
      referenceId: complaint.id,
      status: 'SENT',
    });
  } catch (err) {
    console.error('[Email] Failed to send status update:', err.message);
    await logNotification({
      userId: resident.id,
      type: 'STATUS_CHANGE',
      referenceId: complaint.id,
      status: 'FAILED',
      error: err.message,
    });
    // Do not rethrow — email failure must not fail the main operation
  }
}

/**
 * Send important notice email to a resident
 */
async function sendImportantNotice({ notice, resident }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const noticeUrl = `${frontendUrl}/notices`;

  const postedDate = new Date(notice.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'DM Sans', Arial, sans-serif; color: #1a1714; background: #f5f1eb; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 40px auto; background: #ede9e1; border: 1px solid #d8d2c8; }
    .header { padding: 28px 32px; border-bottom: 3px solid #b5503a; }
    .header-brand { font-size: 13px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #b5503a; }
    .important-tag { font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #a83828; margin-bottom: 8px; }
    .body { padding: 32px; }
    .title { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
    .date { font-size: 13px; color: #8c867e; margin: 0 0 24px; }
    .content { font-size: 15px; line-height: 1.6; color: #1a1714; }
    .cta { margin-top: 32px; }
    .cta a { display: inline-block; padding: 10px 20px; background: #b5503a; color: #f5f1eb; font-size: 13px; font-weight: 600; text-decoration: none; border-radius: 4px; }
    .footer { padding: 20px 32px; border-top: 1px solid #d8d2c8; font-size: 12px; color: #8c867e; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="header-brand">The Common Room</div>
    </div>
    <div class="body">
      <div class="important-tag">Important Notice</div>
      <h2 class="title">${notice.title}</h2>
      <p class="date">${postedDate}</p>
      <div class="content">${notice.content.replace(/\n/g, '<br>')}</div>
      <div class="cta">
        <a href="${noticeUrl}">View notice board</a>
      </div>
    </div>
    <div class="footer">
      The Common Room &mdash; Society Maintenance Platform<br>
      Posted by Society Administration
    </div>
  </div>
</body>
</html>
  `;

  const transporter = createTransporter();

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'The Common Room <noreply@thecommonroom.in>',
      to: resident.email,
      subject: `[Important] ${notice.title} — The Common Room`,
      html,
    });

    await logNotification({
      userId: resident.id,
      type: 'IMPORTANT_NOTICE',
      referenceId: String(notice.id),
      status: 'SENT',
    });
  } catch (err) {
    console.error('[Email] Failed to send important notice:', err.message);
    await logNotification({
      userId: resident.id,
      type: 'IMPORTANT_NOTICE',
      referenceId: String(notice.id),
      status: 'FAILED',
      error: err.message,
    });
    // Non-blocking
  }
}

module.exports = { sendComplaintStatusUpdate, sendImportantNotice };
