const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const dotenv = require("dotenv");

const backendRoot = path.resolve(__dirname, "..");
const envFiles = [".env.local", ".env"];

for (const envFile of envFiles) {
  const envPath = path.join(backendRoot, envFile);
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const [, , command, ...args] = process.argv;

if (!command) {
  console.error("Missing command. Usage: node scripts/runWithEnv.js <command> [...args]");
  process.exit(1);
}

const result = spawnSync(command, args, {
  cwd: backendRoot,
  env: process.env,
  stdio: "inherit",
  shell: true,
});

if (result.error) {
  console.error(result.error);
}

process.exit(result.status ?? 1);
