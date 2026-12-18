import { model, Schema } from "mongoose";

const userSchema = new Schema({
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  sessionHash: { type: String, select: false },
  sessionExpiresAt: { type: Date, select: false },
  emailVerifiedAt: Date,
  trainingAccessUntil: { type: Date, select: false }
}, { timestamps: true });

userSchema.index({ sessionHash: 1 }, { unique: true, sparse: true });

export const User = model("User", userSchema);
