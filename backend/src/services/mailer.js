const nodemailer = require('nodemailer');

const smtpHost = process.env.SMTP_HOST;
const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;

let transporter;

function getTransporter() {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465, // true for 465, false for other ports
            auth: smtpUser && smtpPass ? { user: smtpUser, pass: smtpPass } : undefined,
        });
    }
    return transporter;
}

async function sendEmail({ to, subject, html, text, from }) {
    const mailFrom = from || `CRM <${smtpUser || 'no-reply@crm.local'}>`;
    const transporter = getTransporter();

    const info = await transporter.sendMail({
        from: mailFrom,
        to,
        subject,
        text,
        html,
    });

    return info;
}

function buildVerificationEmail({ firstName, verificationUrl, tenantName }) {
    const subject = `Verify your email for ${tenantName || 'CRM'}`;
    const text = `Hi ${firstName},\n\nPlease verify your email by visiting: ${verificationUrl}\n\nIf you didn't sign up, ignore this email.`;
    const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111">
      <h2>Verify your email</h2>
      <p>Hi ${firstName},</p>
      <p>Please verify your email by clicking the button below:</p>
      <p>
        <a href="${verificationUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Verify Email</a>
      </p>
      <p>Or copy this link: <br/><a href="${verificationUrl}">${verificationUrl}</a></p>
      <hr/>
      <p>If you didn't sign up, you can safely ignore this email.</p>
    </div>
  `;
    return { subject, text, html };
}

function buildResetPasswordEmail({ firstName, resetUrl }) {
    const subject = 'Reset your CRM password';
    const text = `Hi ${firstName},\n\nYou requested a password reset. Visit: ${resetUrl}\n\nIf you didn't request this, ignore this email.`;
    const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111">
      <h2>Reset your password</h2>
      <p>Hi ${firstName},</p>
      <p>Click the button below to reset your password:</p>
      <p>
        <a href="${resetUrl}" style="display:inline-block;background:#16a34a;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Reset Password</a>
      </p>
      <p>Or copy this link: <br/><a href="${resetUrl}">${resetUrl}</a></p>
      <hr/>
      <p>If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;
    return { subject, text, html };
}

module.exports = {
    sendEmail,
    buildVerificationEmail,
    buildResetPasswordEmail,
};
