import { AuthWindow } from "./authWindow.js";
import { Assessment } from "./assessments.js";
import { Inquiry } from "./contact.js";
import { Profile } from "./profile.js";
import { Enrollment, HealthScreening, OnboardingDraft, ReadinessCheck, WorkoutSession } from "./playerRecords.js";
import { User } from "./user.js";
import { setServers } from "node:dns";
import { existsSync } from "node:fs";
import mongoose from "mongoose";

if (existsSync(".env")) process.loadEnvFile(".env");

mongoose.connection.on("error", () => console.error("MongoDB connection error"));
mongoose.connection.on("disconnected", () => console.info("MongoDB disconnected"));
mongoose.connection.on("connected", () => console.info("MongoDB connected"));

let pending: Promise<void> | undefined;

export function connectDatabase() {
  if (!pending) {
    pending = initialize().catch(error => {
      pending = undefined;
      throw error;
    });
  }
  return pending;
}

async function initialize() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || !/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error("Set MONGODB_URI in backend/.env");
  }
  const dnsServers = process.env.DNS_SERVERS?.trim();
  if (uri.startsWith("mongodb+srv://") && dnsServers) {
    try {
      setServers(dnsServers.split(",").map(server => server.trim()));
    } catch {
      throw new Error("Invalid DNS_SERVERS. Use comma-separated DNS server addresses.");
    }
  }

  try {
    await mongoose.connect(uri, { dbName: "crickdna", serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    if (error instanceof Error && "syscall" in error && error.syscall === "querySrv") {
      throw new Error("MongoDB SRV lookup failed. Check DNS_SERVERS in backend/.env.");
    }
    throw new Error("MongoDB connection failed. Check URI and Atlas network access.");
  }

  await Promise.all([AuthWindow.init(), User.init(), Profile.init(), Assessment.init(), Inquiry.init(), Enrollment.init(), HealthScreening.init(), OnboardingDraft.init(), ReadinessCheck.init(), WorkoutSession.init()]);
  mongoose.connection.once("disconnected", () => { pending = undefined; });
}
