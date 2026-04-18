import nodemailer from 'nodemailer';

const isEmailConfigured = Boolean(
  process.env.SMTP_HOST &&
  process.env.SMTP_PORT &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASSWORD,
);

const transporter = isEmailConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    })
  : null;

if (!isEmailConfigured) {
  console.log(
    '\n⚠️  SMTP not configured — OTP codes will be printed to this console.\n' +
      '   To enable real emails, add SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD to .env\n' +
      '   (Gmail: use an App Password from https://myaccount.google.com/apppasswords)\n',
  );
}

/* ─── Internal send helper ───────────────────────────── */
const sendMailSafely = async (options: nodemailer.SendMailOptions): Promise<void> => {
  if (!transporter) return; // OTP callers log manually; other emails silently dropped
  try {
    await transporter.sendMail(options);
  } catch (error) {
    console.error('Failed to send email:', error);
  }
};

/* ─── Highlight OTP in console (dev fallback) ────────── */
function logOtp(label: string, to: string, otp: string) {
  const bar = '═'.repeat(52);
  console.log(`\n${bar}`);
  console.log(`  📧  ${label}`);
  console.log(`  To : ${to}`);
  console.log(`  ┌──────────────┐`);
  console.log(`  │  OTP: ${otp}  │`);
  console.log(`  └──────────────┘`);
  console.log(`${bar}\n`);
}

/* ─── Public email methods ───────────────────────────── */
export const emailService = {
  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    await sendMailSafely({
      from: process.env.EMAIL_FROM || 'noreply@FitVerse.app',
      to: email,
      subject: 'Welcome to FitVerse!',
      html: `
        <h1>Welcome ${name}!</h1>
        <p>Your FitVerse account has been created successfully.</p>
        <p>Start tracking your fitness journey today!</p>
      `,
    });
  },

  async sendFeeReminderEmail(memberEmail: string, gymName: string, dueDate: Date): Promise<void> {
    await sendMailSafely({
      from: process.env.EMAIL_FROM || 'noreply@FitVerse.app',
      to: memberEmail,
      subject: `Gym Fee Reminder - ${gymName}`,
      html: `
        <h1>Fee Payment Reminder</h1>
        <p>Your membership fee for <strong>${gymName}</strong> is due on ${dueDate.toDateString()}.</p>
        <p>Please make your payment to continue your membership.</p>
      `,
    });
  },

  async sendSignupOtpEmail(email: string, name: string, otp: string): Promise<void> {
    if (!transporter) {
      logOtp('SIGNUP VERIFICATION CODE', email, otp);
      return;
    }
    await sendMailSafely({
      from: process.env.EMAIL_FROM || '"FitVerse" <noreply@FitVerse.app>',
      to: email,
      subject: `${otp} is your FitVerse verification code`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0A1F44;color:#fff;border-radius:16px;overflow:hidden">
          <div style="background:#FF6B00;padding:24px;text-align:center">
            <h1 style="margin:0;font-size:24px">FitVerse</h1>
            <p style="margin:4px 0 0;opacity:.85">Email Verification</p>
          </div>
          <div style="padding:32px">
            <p style="margin:0 0 8px">Hi <strong>${name}</strong>,</p>
            <p style="color:#B0B8D1;margin:0 0 28px">Use the code below to verify your email. It expires in <strong>5 minutes</strong>.</p>
            <div style="background:#0F2552;border:2px solid #1A3366;border-radius:12px;padding:24px;text-align:center;margin-bottom:28px">
              <p style="margin:0 0 4px;color:#B0B8D1;font-size:12px;text-transform:uppercase;letter-spacing:2px">Verification Code</p>
              <p style="margin:0;font-size:42px;font-weight:900;letter-spacing:10px;color:#FF6B00">${otp}</p>
            </div>
            <p style="color:#B0B8D1;font-size:12px;margin:0">If you didn't request this, you can safely ignore this email.</p>
          </div>
        </div>`,
    });
  },

  async sendPasswordResetOtpEmail(email: string, otp: string): Promise<void> {
    if (!transporter) {
      logOtp('PASSWORD RESET CODE', email, otp);
      return;
    }
    await sendMailSafely({
      from: process.env.EMAIL_FROM || '"FitVerse" <noreply@FitVerse.app>',
      to: email,
      subject: `${otp} is your FitVerse password reset code`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0A1F44;color:#fff;border-radius:16px;overflow:hidden">
          <div style="background:#EF4444;padding:24px;text-align:center">
            <h1 style="margin:0;font-size:24px">FitVerse</h1>
            <p style="margin:4px 0 0;opacity:.85">Password Reset</p>
          </div>
          <div style="padding:32px">
            <p style="color:#B0B8D1;margin:0 0 28px">Use the code below to reset your password. Expires in <strong>5 minutes</strong>. Do not share this code.</p>
            <div style="background:#0F2552;border:2px solid #3B0A0A;border-radius:12px;padding:24px;text-align:center;margin-bottom:28px">
              <p style="margin:0 0 4px;color:#B0B8D1;font-size:12px;text-transform:uppercase;letter-spacing:2px">Reset Code</p>
              <p style="margin:0;font-size:42px;font-weight:900;letter-spacing:10px;color:#EF4444">${otp}</p>
            </div>
            <p style="color:#B0B8D1;font-size:12px;margin:0">If you didn't request a password reset, please secure your account immediately.</p>
          </div>
        </div>`,
    });
  },

  async sendPasswordResetTokenEmail(email: string, name: string, token: string): Promise<void> {
    if (!transporter) {
      const bar = '═'.repeat(52);
      console.log(`\n${bar}`);
      console.log(`  🔑  PASSWORD RESET TOKEN`);
      console.log(`  To : ${email}`);
      console.log(`  Token: ${token}`);
      console.log(`  (expires in 1 hour)`);
      console.log(`${bar}\n`);
      return;
    }
    await sendMailSafely({
      from: process.env.EMAIL_FROM || '"FitVerse" <noreply@FitVerse.app>',
      to: email,
      subject: 'Reset your FitVerse password',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0A1F44;color:#fff;border-radius:16px;overflow:hidden">
          <div style="background:#EF4444;padding:24px;text-align:center">
            <h1 style="margin:0;font-size:24px">FitVerse</h1>
            <p style="margin:4px 0 0;opacity:.85">Password Reset</p>
          </div>
          <div style="padding:32px">
            <p style="margin:0 0 12px">Hi <strong>${name}</strong>,</p>
            <p style="color:#B0B8D1;margin:0 0 20px">Copy the token below and paste it into the app's Reset Password screen. It expires in 1 hour.</p>
            <div style="background:#0F2552;border:2px solid #3B0A0A;border-radius:12px;padding:16px;word-break:break-all;margin-bottom:20px">
              <p style="margin:0;color:#EF4444;font-size:13px;font-family:monospace">${token}</p>
            </div>
            <p style="color:#B0B8D1;font-size:12px;margin:0">If you didn't request this, ignore this email — your password won't change.</p>
          </div>
        </div>`,
    });
  },

  async sendTrainerAssignmentEmail(
    trainerEmail: string,
    memberName: string,
    gymName: string,
  ): Promise<void> {
    await sendMailSafely({
      from: process.env.EMAIL_FROM || 'noreply@FitVerse.app',
      to: trainerEmail,
      subject: 'New Member Assignment',
      html: `
        <h1>New Member Assignment</h1>
        <p>You have been assigned as trainer for <strong>${memberName}</strong> at ${gymName}.</p>
        <p>Log in to FitVerse to view their profile and provide feedback.</p>
      `,
    });
  },
};
