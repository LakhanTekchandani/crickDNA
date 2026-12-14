import { Router } from "express";
import { requireUser } from "./auth.js";
import { User } from "./user.js";

export async function hasTrainingAccess(userId: string) {
  const complimentaryId = process.env.CRICKDNA_COMPLIMENTARY_MEMBER_ID?.trim().toLowerCase();
  if (complimentaryId && /^[a-f0-9]{24}$/.test(complimentaryId) && complimentaryId === userId) {
    return true;
  }

  return Boolean(await User.exists({
    _id: userId,
    trainingAccessUntil: { $gt: new Date() },
  }));
}

export const trainingAccess = Router();

trainingAccess.get("/", requireUser, async (_req, res) => {
  res.json({ active: await hasTrainingAccess(res.locals.user.id) });
});
