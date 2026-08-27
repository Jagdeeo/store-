import express from "express";
import { user_register, verify_user_otp, resend_user_otp, login_user, update_profile, add_address, update_address } from "../controller/user_controller.js";
import { auth } from "../middleware/auth.js";
import multer from 'multer';

export const router = express.Router();
const upload = multer({storage:multer.diskStorage({})});

// AUTH ROUTES
router.post("/register", user_register);
router.post("/verify-otp", verify_user_otp);
router.post("/resend-otp", resend_user_otp);
router.post("/login", login_user);

// PROFILE ROUTES
router.patch("/profile", auth, update_profile);

// ADDRESS ROUTES
router.post("/address", auth, add_address);
router.patch("/address/:addressId", auth, update_address);