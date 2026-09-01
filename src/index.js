import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { router } from "./routers/routers.js";
import { startServer } from "./config/db.js"


const app = express();
const port = process.env.PORT || 5000;
startServer();
app.listen(port,()=>console.log(port))

app.use(helmet());
   
app.use(cors());

app.use(express.json({ limit: "10kb" }));

app.use(express.urlencoded({ extended: true, limit: "10kb" }));
// n=11100
const limiter = rateLimit({
  windowMs: 60 * 1000, // 15 minutes
  limit: 100, // Maximum 100 requests per IP
  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use(limiter);
app.use("/", router);

