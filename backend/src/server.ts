import { Assessment } from "./assessments.js";
import { Inquiry } from "./contact.js";
import { Profile } from "./profile.js";
import { User } from "./user.js";
import { setServers } from "node:dns";
import { existsSync } from "node:fs";
import { once } from "node:events";
import mongoose from "mongoose";
import { createApp } from "./app.js";

if (existsSync(".env")) process.loadEnvFile(".env");

async function start() {
  const uri = process.env.MONGODB_URI?.trim();
  const port = Number(process.env.PORT ?? 5000);
  const origin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";
  if (!uri || !/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error("Set MONGODB_URI in backend/.env");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid PORT");
  }
  if (!/^https?:\/\//.test(origin) || URL.parse(origin)?.origin !== origin) {
    throw new Error("Set FRONTEND_ORIGIN to an HTTP(S) origin without a trailing slash");
  }

  const dnsServers = process.env.DNS_SERVERS?.trim();
  if (uri.startsWith("mongodb+srv://") && dnsServers) {
    try {
      setServers(dnsServers.split(",").map(server => server.trim()));
    } catch {
      throw new Error("Invalid DNS_SERVERS. Use comma-separated DNS server addresses.");
    }
  }

  mongoose.connection.on("error", () => console.error("MongoDB connection error"));
  mongoose.connection.on("disconnected", () => console.info("MongoDB disconnected"));
  mongoose.connection.on("connected", () => console.info("MongoDB connected"));
  try {
    await mongoose.connect(uri, { dbName: "crickdna", serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    if (error instanceof Error && "syscall" in error && error.syscall === "querySrv") {
      throw new Error("MongoDB SRV lookup failed. Check DNS_SERVERS in backend/.env.");
    }
    throw new Error("MongoDB connection failed. Check URI and Atlas network access.");
  }

  await Promise.all([User.init(), Profile.init(), Assessment.init(), Inquiry.init()]);
  const server = createApp(origin).listen(port);
  try {
    await once(server, "listening");
  } catch {
    throw new Error("Cannot listen on port " + port);
  }
  console.info("CrickDNA API listening on port", port);
  function shutdown() {
    server.close(() => void mongoose.disconnect());
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

start().catch(async error => {
  console.error(error.message);
  process.exitCode = 1;
  await mongoose.disconnect();
});
