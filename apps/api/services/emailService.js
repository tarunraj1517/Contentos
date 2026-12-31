const { Resend } = require("resend");

async function sendOtpEmail({ to, name, otpCode }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(`[emailService] RESEND_API_KEY not set. OTP for ${to} was generated but not emailed.`);
    return { sent: false, reason: "RESEND_API_KEY_MISSING" };
  }

  const resend = new Resend(apiKey);
  const from = process.env.EMAIL_FROM || "ContentOS <onboarding@resend.dev>";

  await resend.emails.send({
    from,
    to: [to],
    subject: `${otpCode} is your ContentOS verification code`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #111318;">
        <h2 style="margin: 0 0 12px;">Verify your ContentOS account</h2>
        <p style="color: #525866; line-height: 1.5;">Hi ${String(name || "Creator").replace(/</g, "&lt;")},</p>
        <p style="color: #525866; line-height: 1.5;">Use the 6-digit code below to verify your email address. This code expires in 10 minutes.</p>
        <div style="font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; padding: 16px; background: #F9F8F6; border: 1px solid #E4E2DC; border-radius: 8px; text-align: center; margin: 20px 0;">
          ${otpCode}
        </div>
        <p style="font-size: 12px; color: #8F98AD;">If you did not request this code, you can ignore this email.</p>
      </div>
    `,
  });

  return { sent: true };
}

module.exports = { sendOtpEmail };
