const nodemailer = require('nodemailer');
const logger = require('../config/logger');

// Email transporter
const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendOTPEmail = async (email, otp) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'yourvakeel - Your OTP Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h1 style="color: #1a1a2e; font-size: 28px; margin: 0;">
              <span style="color: #fff; background: #1a1a2e; padding: 4px 8px; border-radius: 4px;">AI</span>
              <span style="color: #c9a96e;">Vakeel</span>
            </h1>
          </div>
          <div style="background: #f8f7f4; border-radius: 12px; padding: 24px; text-align: center;">
            <p style="color: #666; margin-bottom: 16px;">Your One-Time Password is:</p>
            <div style="background: #1a1a2e; color: #c9a96e; font-size: 36px; font-weight: bold; 
                        letter-spacing: 12px; padding: 16px 24px; border-radius: 8px; display: inline-block;">
              ${otp}
            </div>
            <p style="color: #999; margin-top: 16px; font-size: 14px;">
              This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.
            </p>
          </div>
          <p style="color: #999; font-size: 12px; text-align: center; margin-top: 24px;">
yourvakeel - Your Legal Partner | India's Premier Legal Marketplace
          </p>
        </div>
      `,
    });
    logger.info(`OTP email sent to ${email}`);
  } catch (err) {
    logger.error('Failed to send OTP email:', err);
    // Don't throw - allow fallback
  }
};

const sendOTPSMS = async (phone, otp) => {
  try {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      logger.info(`[DEV] OTP for ${phone}: ${otp}`);
      return;
    }

    const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    await twilio.messages.create({
      body: `Your yourvakeel OTP is: ${otp}. Valid for 10 minutes. Do not share.`,
      from: process.env.TWILIO_PHONE,
      to: phone,
    });
    logger.info(`OTP SMS sent to ${phone}`);
  } catch (err) {
    logger.error('Failed to send OTP SMS:', err);
  }
};

const sendBookingConfirmation = async (email, bookingDetails) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'yourvakeel - Consultation Booked!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
          <h2 style="color: #1a1a2e;">Consultation Confirmed ✅</h2>
          <p>Your consultation has been booked successfully.</p>
          <div style="background: #f8f7f4; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p><strong>Advocate:</strong> ${bookingDetails.advocate_name}</p>
            <p><strong>Date:</strong> ${bookingDetails.date}</p>
            <p><strong>Time:</strong> ${bookingDetails.time}</p>
            <p><strong>Type:</strong> ${bookingDetails.type}</p>
            <p><strong>Amount:</strong> ₹${bookingDetails.amount}</p>
          </div>
          <a href="${process.env.FRONTEND_URL}/consultations" 
             style="background: #c9a96e; color: #1a1a2e; padding: 12px 24px; 
                    border-radius: 8px; text-decoration: none; display: inline-block;">
            View Consultation
          </a>
        </div>
      `,
    });
  } catch (err) {
    logger.error('Failed to send booking confirmation:', err);
  }
};

module.exports = { sendOTPEmail, sendOTPSMS, sendBookingConfirmation };
