import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  hits: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 }
}, { versionKey: false });

export const AuthWindow = mongoose.model("AuthWindow", schema);
