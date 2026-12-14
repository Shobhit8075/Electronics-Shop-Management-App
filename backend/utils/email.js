const nodemailer = require('nodemailer');

const sendOtpEmail = async (email, code, purpose) => {
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) {
    const error = new Error('Email delivery is not configured. Set SMTP_USER and SMTP_PASS.');
    error.status = 503;
    throw error;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: (Number(process.env.SMTP_PORT) || 465) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const action = purpose === 'register' ? 'verify your email address' : 'reset your password';

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || SMTP_USER,
      to: email,
      subject: `Your Chaurasia Electronics code: ${code}`,
      text: `Use ${code} to ${action}. This code expires in 10 minutes. If you did not request it, you can ignore this email.`,
    });
  } catch {
    const error = new Error('Could not send the verification email. Check the Gmail SMTP settings and try again.');
    error.status = 503;
    throw error;
  }
};

module.exports = { sendOtpEmail };