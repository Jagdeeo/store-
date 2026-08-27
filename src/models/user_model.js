import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  profile_img: { type: String, default: null, trim: true },
  first_name: { type: String, required: [true, "First name is required"], trim: true, minlength: [2, "Min 2 chars"], maxlength: [50, "Max 50 chars"] },
  last_name: { type: String, required: [true, "Last name is required"], trim: true, maxlength: [50, "Max 50 chars"] },
  gender: { type: String, enum: ["male", "female", "other"], required: true },
  role: { type: String, enum: ["admin", "user"], default: "user" },
  email: { type: String, required: [true, "Email is required"], unique: true, lowercase: true, trim: true, index: true },
  password: { type: String, required: [true, "Password is required"], minlength: [8, "Min 8 chars"] },
  is_active: { type: Boolean, default: true },
  is_deleted: { type: Boolean, default: false },
  
  addresses: [{
    full_name: { type: String, required: [true, "Full name is required"], trim: true },
    phone: { type: String, required: [true, "Phone is required"], trim: true },
    address_line: { type: String, required: [true, "Address is required"], trim: true },
    city: { type: String, required: [true, "City is required"], trim: true },
    state: { type: String, required: [true, "State is required"], trim: true },
    postal_code: { type: String, required: [true, "Postal code is required"], trim: true },
    country: { type: String, default: "India", trim: true },
    is_default: { type: Boolean, default: false }
  }],
  
  verification: {
    is_verified: { type: Boolean, default: false },
    account: {
      otp_hash: { type: String, default: null },
      expires_at: { type: Date, default: null },
      failed_attempts: { type: Number, default: 0 },
      lock_level: { type: Number, default: 0 },
      locked_until: { type: Date, default: null },
      last_sent_at: { type: Date, default: null }
    },
    password_change: {
      otp_hash: { type: String, default: null },
      expires_at: { type: Date, default: null },
      failed_attempts: { type: Number, default: 0 },
      lock_level: { type: Number, default: 0 },
      locked_until: { type: Date, default: null },
      last_sent_at: { type: Date, default: null }
    },
    email_change: {
      otp_hash: { type: String, default: null },
      expires_at: { type: Date, default: null },
      failed_attempts: { type: Number, default: 0 },
      lock_level: { type: Number, default: 0 },
      locked_until: { type: Date, default: null },
      last_sent_at: { type: Date, default: null }
    }
  },
  
  order_list: [{ type: mongoose.Schema.Types.ObjectId, ref: "order" }],
  cart_list: [{ type: mongoose.Schema.Types.ObjectId, ref: "cart" }]
}, { timestamps: true });

export const userModel = mongoose.model("user", userSchema);