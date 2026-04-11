const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const smtpUser = () => process.env.SMTP_USER || process.env.EMAIL_USER;
const smtpPass = () => process.env.SMTP_PASS || process.env.EMAIL_PASS;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
  auth: {
    user: smtpUser(),
    pass: smtpPass()
  }
});

function smtpErrDetail(err) {
  if (!err) return 'unknown';
  return (
    err.message ||
    [err.code, err.responseCode, err.command].filter(Boolean).join(' ') ||
    String(err)
  );
}

if (smtpUser() && smtpPass()) {
  transporter.verify((err) => {
    if (err) logger.error(`SMTP verify failed: ${smtpErrDetail(err)}`);
    else logger.info('SMTP ready');
  });
} else {
  logger.warn('SMTP not configured: set SMTP_USER/SMTP_PASS or EMAIL_USER/EMAIL_PASS (Gmail app password)');
}

const sendEmail = async (to, subject, html) => {
  const fromAddr = process.env.FROM_EMAIL || smtpUser();
  const fromName = process.env.FROM_NAME || 'Zip2Extract AI';
  if (!fromAddr) {
    logger.error(`Email skipped (no FROM_EMAIL / SMTP user): ${subject}`);
    throw new Error('Email not configured');
  }
  try {
    logger.info(`Sending email: subject="${subject}" to=${to}`);
    await transporter.sendMail({
      from: `${fromName} <${fromAddr}>`,
      to, subject, html
    });
    logger.info(`Email sent successfully to ${to}`);
  } catch (err) {
    logger.error(`Email failed to ${to}: ${smtpErrDetail(err)}`);
    throw err;
  }
};

exports.sendOTPEmail = async (email, otp) => {
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0a0a0a;color:#fff;padding:40px;border-radius:12px;">
      <h2 style="color:#00ff88;margin-bottom:8px;">Zip2Extract AI</h2>
      <h3>Your Login OTP</h3>
      <div style="background:#1a1a2e;border:1px solid #00ff88;border-radius:8px;padding:24px;text-align:center;margin:24px 0;">
        <span style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#00ff88;">${otp}</span>
      </div>
      <p style="color:#aaa;">This OTP expires in <strong style="color:#fff;">5 minutes</strong>. Do not share it with anyone.</p>
      <hr style="border-color:#333;margin:24px 0;">
      <p style="color:#666;font-size:12px;">If you didn't request this, please ignore this email.</p>
    </div>
  `;
  return sendEmail(email, 'Your Zip2Extract OTP Code', html);
};

exports.sendWelcomeEmail = async (email, name) => {
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0a0a0a;color:#fff;padding:40px;border-radius:12px;">
      <h2 style="color:#00ff88;">Welcome to Zip2Extract AI!</h2>
      <p>Hi ${name || 'there'},</p>
      <p>Your account is ready. Start uploading ZIP files and explore your code like never before.</p>
      <a href="${process.env.FRONTEND_URL}/dashboard" style="display:inline-block;background:#00ff88;color:#000;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin-top:16px;">Go to Dashboard</a>
    </div>
  `;
  return sendEmail(email, 'Welcome to Zip2Extract AI!', html);
};

exports.sendPasswordResetEmail = async (email, resetUrl) => {
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0a0a0a;color:#fff;padding:40px;border-radius:12px;">
      <h2 style="color:#00ff88;">Reset Your Password</h2>
      <p>Click the button below to reset your password. This link expires in 10 minutes.</p>
      <a href="${resetUrl}" style="display:inline-block;background:#00ff88;color:#000;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin-top:16px;">Reset Password</a>
    </div>
  `;
  return sendEmail(email, 'Password Reset - Zip2Extract', html);
};

exports.sendPaymentSuccessEmail = async (email, name, plan, amount) => {
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0a0a0a;color:#fff;padding:40px;border-radius:12px;">
      <h2 style="color:#00ff88;">Payment Successful!</h2>
      <p>Hi ${name || 'there'}, your <strong>${plan}</strong> subscription is now active.</p>
      <p>Amount paid: <strong style="color:#00ff88;">₹${amount}</strong></p>
    </div>
  `;
  return sendEmail(email, 'Payment Confirmed - Zip2Extract', html);
};

exports.sendSubscriptionReminder = async (email, name, expiryDate) => {
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0a0a0a;color:#fff;padding:40px;border-radius:12px;">
      <h2 style="color:#ff6b35;">Subscription Expiring Soon</h2>
      <p>Hi ${name || 'there'}, your subscription expires on ${new Date(expiryDate).toLocaleDateString()}.</p>
      <a href="${process.env.FRONTEND_URL}/premium" style="display:inline-block;background:#ff6b35;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;margin-top:16px;">Renew Now</a>
    </div>
  `;
  return sendEmail(email, 'Your Zip2Extract Subscription is Expiring', html);
};
