import { connectDatabase } from "./database.js";
import { assessments } from "./assessments.js";
import { contact } from "./contact.js";
import { profile } from "./profile.js";
import { programRoutes } from "./programs.js";
import { authRouter } from "./auth.js";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";

export function createApp(origin: string) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    const start = Date.now();
    res.once("finish", () => console.info(req.method, res.statusCode, Date.now() - start, "ms"));
    next();
  });
  app.use(cors({ origin, credentials: true }));
  app.use(rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests" }
  }));
  app.use(express.json({ limit: "100kb" }));
  app.use(["/api/auth", "/api/profile", "/api/assessments", "/api/contact"], (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.headers.origin && req.headers.origin !== origin) {
      res.status(403).json({ error: "Origin not allowed" });
      return;
    }
    next();
  });
  app.get("/", (_req, res) => {
    res.json({ service: "CrickDNA API", health: "/api/health" });
  });
  app.use(["/api/health", "/api/auth", "/api/profile", "/api/contact", "/api/assessments"], async (_req, res, next) => {
    try {
      await connectDatabase();
      next();
    } catch (error) {
      console.error("Database startup failed", error instanceof Error && /^(Set MONGODB_URI|Invalid DNS_SERVERS|MongoDB )/.test(error.message) ? error.message : "Check database indexes");
      res.status(503).json({ status: "unavailable", database: "disconnected" });
    }
  });
  app.use("/api/auth", authRouter());
  app.use("/api/profile", profile);
  app.use("/api/programs", programRoutes);
  app.use("/api/assessments", assessments);
  app.use("/api/contact", contact);
  app.get("/api/health", (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
      status: connected ? "ok" : "unavailable",
      database: connected ? "connected" : "disconnected"
    });
  });
  app.use((_req, res) => {
    res.status(404).json({ error: "Route not found" });
  });
  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = Number(error.status);
    if (Number.isInteger(status) && status >= 400 && status < 500) {
      res.status(status).json({ error: "Invalid request body" });
      return;
    }
    console.error("Request failed");
    res.status(500).json({ error: "Internal server error" });
  };
  app.use(handleError);
  return app;
}

const origin = process.env.FRONTEND_ORIGIN?.trim().replace(/\/$/, "") ||
  (process.env.VERCEL ? "https://crick-dna.vercel.app" : "http://localhost:3000");
if (!/^https?:\/\//.test(origin) || URL.parse(origin)?.origin !== origin) {
  throw new Error("Invalid FRONTEND_ORIGIN");
}
export default createApp(origin);
