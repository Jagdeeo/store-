import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { userModel } from "../models/user_model.js";
import { generateOTP, hashOTP, getLockDuration } from "../utils/otp.js";
import { sendOTPEmail } from "../mail/all_mail_fromate.js";
import {valid_name,Valid_emil,Valid_pass} from "../validation/validation.js"
import { UploadImage } from "../img/allimagefoprmat.js";
import dotenv from "dotenv"
dotenv.config({quiet:true})


export const user_register = async (req, res) => {

try { const { first_name, last_name, gender, email, password } = req.body;

const errors = [];
if (!first_name) {errors.push({field: "first_name",message: "First name is required"});}
if (!last_name) {errors.push({field: "last_name",message: "Last name is required"});}
if (!gender) {errors.push({field: "gender",message: "Gender is required"});}
if (!email) {errors.push({field: "email",message: "Email is required"});}
if (!password) {errors.push({field: "password",message: "Password is required"});}
if (errors.length > 0){return res.status(400).json({success: false,message: "Validation failed",errors});}

if (!Valid_emil(email)) {errors.push("Enter a valid email");}
if (!Valid_pass(password)) {errors.push("Enter a valid password");}
if (!valid_name(first_name)) {errors.push("Enter a valid first name");}
if (!valid_name(last_name)) {errors.push("Enter a valid last name");}
if (errors.length > 0){return res.status(400).json({success: false,message: "Validation failed",errors});}
              

const normalizedEmail = email.trim().toLowerCase();

const existingUser = await userModel.findOne({ email: normalizedEmail });
if (existingUser) {return res.status(409).json({success: false,message: "Email already registered",});}

const hashedPassword = await bcrypt.hash(password, 10);
const otp = generateOTP();
const otpHash = hashOTP(otp);
const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes


const user = await userModel.create({
      first_name,
      last_name,
      gender,
      email: normalizedEmail,
      password: hashedPassword,
      is_active: true,
      is_deleted: false,
      verification: { 
         is_verified: false, 
        account: {
          otp_hash: otpHash,
          expires_at: expiresAt,
          failed_attempts: 0,
          lock_level: 0,
          locked_until: null,
          last_sent_at: new Date(),},},});

const emailSent = await sendOTPEmail({email: normalizedEmail, name: first_name,otp});

if (!emailSent) {await userModel.findByIdAndDelete(user._id);
return res.status(500).json({success: false,message: "Unable to send OTP",});}

return res.status(201).json({success: true,message: "Account created successfully. OTP sent to your email.",
user_id: user._id,});

} catch (error) {
  console.error(error);
  return res.status(500).json({success: false, message: "Server error",});}
};

export const verify_user_otp = async (req, res) => {
  
  try {      const { email, otp } = req.body;

if (!email || !otp) {return res.status(400).json({success: false,message: "Email and OTP are required",});}

const normalizedEmail = email.trim().toLowerCase();
const user = await userModel.findOne({ email: normalizedEmail });

if (!user) {return res.status(404).json({success: false,message: "User not found",});}
if (user.verification.is_verified){return res.status(400).json({success: false,message: "Account already verified",});}

    const accountOTP = user.verification.account;

    // Check if account is locked
    if (accountOTP.locked_until && accountOTP.locked_until > new Date()) {
      const remaining = accountOTP.locked_until.getTime() - Date.now();
      const remainingMinutes = Math.ceil(remaining / 60000);
      return res.status(429).json({
        success: false,
        message: `Too many wrong OTP attempts. Try again in ${remainingMinutes} minute(s).`,
      });
    }

    // Check if OTP expired
    if (!accountOTP.expires_at || accountOTP.expires_at < new Date()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new OTP.",
      });
    }

    const hashedIncomingOTP = hashOTP(otp);

    // Wrong OTP
    if (hashedIncomingOTP !== accountOTP.otp_hash) {
      accountOTP.failed_attempts += 1;

      // Lock after every 3 failed attempts
      if (accountOTP.failed_attempts % 3 === 0) {
        accountOTP.lock_level += 1;
        const lockDuration = getLockDuration(accountOTP.lock_level - 1);
        accountOTP.locked_until = new Date(Date.now() + lockDuration);
        await user.save();

        const lockMinutes = Math.ceil(lockDuration / 60000);
        return res.status(429).json({
          success: false,
          message: `3 wrong OTP attempts. Account locked for ${lockMinutes} minute(s).`,
          failed_attempts: accountOTP.failed_attempts,
        });
      }

      await user.save();
      const remainingAttempts = 3 - (accountOTP.failed_attempts % 3);
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
        remaining_attempts: remainingAttempts === 3 ? 0 : remainingAttempts,
      });
    }

    // Correct OTP - verify account
    user.verification.is_verified = true;
    user.verification.account.otp_hash = null;
    user.verification.account.expires_at = null;
    user.verification.account.failed_attempts = 0;
    user.verification.account.locked_until = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Account verified successfully",
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const resend_user_otp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await userModel.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.verification.is_verified) {
      return res.status(400).json({
        success: false,
        message: "Account already verified",
      });
    }

    const accountOTP = user.verification.account;

    // Don't allow resend if locked
    if (accountOTP.locked_until && accountOTP.locked_until > new Date()) {
      const remaining = accountOTP.locked_until.getTime() - Date.now();
      return res.status(429).json({
        success: false,
        message: `Account is locked. Try again in ${Math.ceil(remaining / 60000)} minute(s).`,
      });
    }

    // Prevent OTP spam (60 second cooldown)
    if (accountOTP.last_sent_at) {
      const timeSinceLastOTP = Date.now() - accountOTP.last_sent_at.getTime();
      if (timeSinceLastOTP < 60 * 1000) {
        return res.status(429).json({
          success: false,
          message: "Please wait 60 seconds before requesting another OTP.",
        });
      }
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpHash = hashOTP(otp);

    accountOTP.otp_hash = otpHash;
    accountOTP.expires_at = new Date(Date.now() + 5 * 60 * 1000);
    accountOTP.last_sent_at = new Date();
    await user.save();

    // Send new OTP
    const emailSent = await sendOTPEmail({
      email: normalizedEmail,
      name: user.first_name,
      otp,
      purpose: "account verification",
    });

    if (!emailSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to send OTP",
      });
    }

    return res.status(200).json({
      success: true,
      message: "New OTP sent successfully",
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const login_user = async (req, res) => {
  try {
    const { email, password } = req.body;
   
    if (!email || !password) {
      return res.status(400).json({
        success: false,message: "Email and password are required",});}
    
    const normalizedEmail = email.trim().toLowerCase();
    const user = await userModel.findOne({email: normalizedEmail,is_deleted: false,});
    
    if (!user) {
      return res.status(401).json({success: false,message: "Invalid email or password",});}
    
    if (!user.is_active) {
      return res.status(403).json({
        success: false,message: "Account is inactive",});}
    
    if (!user.verification.is_verified) {
      return res.status(403).json({
        success: false,message: "Please verify your email before login",});}
    
    
        const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({
        success: false,message: "Invalid email or password",});}
    
  
    const token = jwt.sign(
      { userId: user._id, role: user.role },process.env.JWT_SECRET,{ expiresIn: "7d" });

    return res.status(200).json({
      success: true,message: "Login successful",token,
      user: {
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role: user.role,
        profile_img: user.profile_img,},});

  } 
  
  catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const update_profile = async (req, res) => {
  try {
  
    const userId = req.user.userId;
    const file=req.file;
    const { first_name, last_name, gender} = req.body;
    console.log(profile_img)

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Update fields if provided
    if (first_name !== undefined) user.first_name = first_name;
    if (last_name !== undefined) user.last_name = last_name;
    if (profile_img !== undefined) user.profile_img = profile_img;

    // Validate gender
    if (gender !== undefined) {
      if (!["male", "female", "other"].includes(gender)) {
        return res.status(400).json({success: false,message: "Invalid gender",});} user.gender = gender;}
   
        await user.save();
    
    const imgurl=await UploadImage(file.path)
    

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        gender: user.gender,
        profile_img: user.profile_img,
        email: user.email,
      },
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const add_address = async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log(userId)
    const {
      full_name,
      phone,
      address_line,
      city,
      state,
      postal_code,
      country,
      is_default,
    } = req.body;

    // Check required fields
    if (!full_name || !phone || !address_line || !city || !state || !postal_code) {
      return res.status(400).json({
        success: false,
        message: "All address fields are required",
      });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // If setting as default, remove default from other addresses
    if (is_default) {
      user.addresses.forEach((address) => {
        address.is_default = false;
      });
    }

    // Add new address
    user.addresses.push({
      full_name,
      phone,
      address_line,
      city,
      state,
      postal_code,
      country: country || "India",
      is_default: Boolean(is_default),
    });

    await user.save();

    return res.status(201).json({ success: true,message: "Address added successfully",addresses: user.addresses,});

  } 
  
  catch (error) {
    console.error(error);
    return res.status(500).json({success: false,message: "Server error",});}
};

export const update_address = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { addressId } = req.params;


    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const address = user.addresses.id(addressId);
    if (!address) {
      return res.status(404).json({success: false,message: "Address not found",});}

    const {
      full_name,
      phone,
      address_line,
      city,
      state,
      postal_code,
      country,
      is_default,
    } = req.body;

    // If setting as default, remove default from others
    if (is_default === true) {
      user.addresses.forEach((item) => {
        item.is_default = false;
      });
      address.is_default = true;
    }

    // Update fields if provided
    if (full_name !== undefined) address.full_name = full_name;
    if (phone !== undefined) address.phone = phone;
    if (address_line !== undefined) address.address_line = address_line;
    if (city !== undefined) address.city = city;
    if (state !== undefined) address.state = state;
    if (postal_code !== undefined) address.postal_code = postal_code;
    if (country !== undefined) address.country = country;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address updated successfully",
      addresses: user.addresses,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};