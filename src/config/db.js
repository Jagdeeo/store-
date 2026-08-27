import mongoose from 'mongoose'
import dotenv from 'dotenv';
dotenv.config({quiet:true})

export const startServer = async () => {
  try {
    await mongoose.connect(process.env.URI);

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};
