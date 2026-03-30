const nodemailer = require('nodemailer');

// Create a transporter object using Gmail SMTP
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD, // Use App Password for better security
  },
});

// Function to send OTP email
const sendOTPEmail = async (email, otp) => {
  const mailOptions = {
    from: `"ZenSwap" <${process.env.GMAIL_USER}>`,
    to: email,
    subject: 'Your ZenSwap Verification Code',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4a90e2;">Verify Your Email</h2>
        <p>Hello,</p>
        <p>Your verification code for ZenSwap is:</p>
        <div style="
          background: #f5f5f5;
          padding: 15px;
          font-size: 24px;
          letter-spacing: 5px;
          text-align: center;
          margin: 20px 0;
          font-weight: bold;
          color: #333;
        ">
          ${otp}
        </div>
        <p>This code will expire in 6 minutes.</p>
        <p>If you didn't request this code, you can safely ignore this email.</p>
        <p>Best regards,<br/>The ZenSwap Team</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: 'Failed to send verification email' };
  }
};

module.exports = { sendOTPEmail };
