import { createHash } from "node:crypto";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { model, Schema } from "mongoose";

export const Inquiry = model("Inquiry", new Schema({
  fullName: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true, maxlength: 254 },
  message: { type: String, required: true, maxlength: 4000 },
  fingerprint: { type: String, required: true, unique: true }
}, { timestamps: true, versionKey: false }));

export const contact = Router();
contact.post("/", rateLimit({
  limit: 5, windowMs: 15 * 60_000,
  message: { error: "Too many inquiries. Please try again later." }
}), async (req, res) => {
  const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";
  const fullName = clean(req.body?.fullName);
  const email = clean(req.body?.email).toLowerCase();
  const message = clean(req.body?.message);
  if (!fullName || fullName.length > 100 || /[\r\n]/.test(fullName) ||
      email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email) ||
      !message || message.length > 4000) {
    res.status(400).json({ error: "Enter your full name, valid email and a message up to 4000 characters." });
    return;
  }
  // Collapse retries within the same 15-minute window.
  const window = Math.floor(Date.now() / 900000);
  const fingerprint = createHash("sha256").update(JSON.stringify([fullName, email, message, window])).digest("hex");
  const now = new Date();
  const inquiry = await Inquiry.findOneAndUpdate({ fingerprint }, {
    $setOnInsert: { fullName, email, message, createdAt: now, updatedAt: now }
  }, { upsert: true, returnDocument: "after", timestamps: false, runValidators: true });
  res.status(200).json({ status: "received", reference: inquiry.id });
});
