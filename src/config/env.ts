import fs from "fs";
import path from "path";
import dotenv from "dotenv";

const backendRoot = path.resolve(__dirname, "..", "..");
const envFiles = [".env.local", ".env"];

for (const envFile of envFiles) {
  const envPath = path.join(backendRoot, envFile);
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}
