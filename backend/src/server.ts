import { once } from "node:events";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDatabase } from "./database.js";

export default app;

async function start() {
  const port = Number(process.env.PORT ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid PORT");
  }
  await connectDatabase();
  const server = app.listen(port);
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

if (!process.env.VERCEL) {
  start().catch(async error => {
    console.error(error.message);
    process.exitCode = 1;
    await mongoose.disconnect();
  });
}
