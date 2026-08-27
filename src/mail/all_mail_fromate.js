import nodemailer from "nodemailer";
import dotenv from 'dotenv'
import { verify } from "crypto";
dotenv.config({quite:true})

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});



export const sendOTPEmail = async ({email,name,otp}) => {
  try {
    
    await transporter.sendMail({
      from: process.env.SMTP_USER,
  
      to: email,

      subject: `Your OTP for verification`,

      text: `Hello ${name},

Your OTP is: ${otp}

This OTP will expire in 5 minutes.

If you did not request this OTP, please ignore this email.

Regards,
${process.env.APP_NAME || "watch Shop"}`,

      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">

          <h2>Hello ${name}</h2>

          <p>Your OTP for verification is:</p>

          <div style="
            font-size: 32px;
            font-weight: bold;
            letter-spacing: 8px;
            padding: 20px;
            text-align: center;
            background: #f3f3f3;
            margin: 20px 0;
          ">
            ${otp}
          </div>

          <p>
            This OTP will expire in <strong>5 minutes</strong>.
          </p>

          <p>
            If you did not request this OTP, please ignore this email.
          </p>

        </div>
      `,
    });

    return true;
  } 
  catch (error) {
    console.error("Email error:", error.message);
    return false;
  }
};