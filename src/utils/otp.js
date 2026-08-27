import crypto from "crypto";

export const generateOTP = () => {
  return crypto.randomInt(100000, 1000000).toString();
};


export const hashOTP = (otp) => {
  return crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");
};


export const getLockDuration = (lockLevel) => {
  const lockTimes = [
    1 * 60 * 1000,        // 1 minute
    5 * 60 * 1000,        // 5 minutes
    10 * 60 * 1000,       // 10 minutes
    30 * 60 * 1000,       // 30 minutes
    60 * 60 * 1000,       // 1 hour
  ];

  return lockTimes[Math.min(lockLevel, lockTimes.length - 1)];
};