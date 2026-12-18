import { model, Schema } from "mongoose";

const userSchema = new Schema({
  fullName: { type: String, trim: true, maxlength: 100 },
  role: { type: String, enum: ["player"] },
  accountVersion: Number,
  emailVerifiedAt: Date,
  termsAcceptance: { version: String, acceptedAt: Date },
  privacyAcknowledgement: { version: String, acceptedAt: Date },
  verifyHash: { type: String, select: false },
  verifyExpiresAt: Date,
  verifySentAt: Date,
  resetHash: { type: String, select: false },
  resetExpiresAt: Date,
  resetSentAt: Date,
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  sessionHash: { type: String, select: false },
  sessionExpiresAt: { type: Date, select: false },
  trainingAccessUntil: { type: Date, select: false }
}, { timestamps: true });

userSchema.index({ sessionHash: 1 }, { unique: true, sparse: true });

userSchema.index({ verifyHash: 1 }, { unique: true, sparse: true });
userSchema.index({ resetHash: 1 }, { unique: true, sparse: true });

export const User = model("User", userSchema);
