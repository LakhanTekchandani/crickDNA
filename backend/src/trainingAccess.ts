import { Router } from "express";
import { requireUser } from "./auth.js";
import { User } from "./user.js";

export const trainingAccess = Router();

trainingAccess.get("/", requireUser, async (_req, res) => {
  const active = Boolean(await User.exists({
    _id: res.locals.user.id,
    trainingAccessUntil: { $gt: new Date() },
  }));
  res.json({ active });
});
