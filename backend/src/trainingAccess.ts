import { Router } from "express";
import { requireUser } from "./auth.js";
import { User } from "./user.js";

export async function hasTrainingAccess(userId: string) {
  return Boolean(await User.exists({
    _id: userId,
    $or: [
      { complimentaryTrainingAccess: true },
      { trainingAccessUntil: { $gt: new Date() } },
    ],
  }));
}

export const trainingAccess = Router();

trainingAccess.get("/", requireUser, async (_req, res) => {
  res.json({ active: await hasTrainingAccess(res.locals.user.id) });
});
