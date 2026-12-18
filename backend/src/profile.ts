import { Router } from "express";
import { model, Schema } from "mongoose";
import { requireUser } from "./auth.js";

const roles = ["Batter", "Bowler", "Wicketkeeper", "All-rounder"];
const levels = ["Beginner", "Club", "District", "State or higher"];
export const battingOrders = ["Top Order", "Middle Order", "Lower Order"];

export const Profile = model("Profile", new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  details: Schema.Types.Mixed,
  completedAt: Date,
  confirmedAgeAt: Date,
  role: { type: String, required: true, enum: roles },
  level: { type: String, required: true, enum: levels },
  battingOrder: { type: String, enum: battingOrders }
}, { timestamps: true, versionKey: false }));

export const profile = Router();
profile.use(requireUser);
profile.get("/", async (_req, res) => {
  const record = await Profile.findOne({ userId: res.locals.user.id });
  if (!record) {
    res.status(404).json({ error: "Profile not created yet" });
    return;
  }
  res.json({ profile: record });
});

profile.put("/", async (req, res) => {
  const { role, level, battingOrder } = req.body ?? {};
  if (!roles.includes(role) || !levels.includes(level) ||
      (battingOrder !== undefined && !battingOrders.includes(battingOrder))) {
    res.status(400).json({ error: "Invalid role, level or batting order", roles, levels, battingOrders });
    return;
  }
  const update = battingOrder
    ? { $set: { role, level, battingOrder } }
    : { $set: { role, level }, $unset: { battingOrder: 1 } };
  const record = await Profile.findOneAndUpdate({ userId: res.locals.user.id }, update, {
    upsert: true, runValidators: true, returnDocument: "after"
  });
  res.json({ profile: record });
});
