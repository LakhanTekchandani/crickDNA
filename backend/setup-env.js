import { constants, copyFileSync } from "node:fs";

if (process.env.NODE_ENV !== "production") {
  try {
    copyFileSync(".env.example", ".env", constants.COPYFILE_EXCL);
    console.log("Created backend/.env. Set MONGODB_URI before starting.");
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
}
