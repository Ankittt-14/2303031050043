import process from "node:process";

const allowedStacks = ["backend", "frontend"];
const allowedLevels = ["debug", "info", "warn", "error", "fatal"];
const allowedPackages = [
  "cache",
  "controller",
  "cron_job",
  "db",
  "domain",
  "handler",
  "repository",
  "routes",
  "service",
  "auth",
  "config",
  "middleware",
  "utils",
];

function normalizePackage(pkg) {
  const value = (pkg || "middleware").toLowerCase();
  return allowedPackages.includes(value) ? value : "middleware";
}

function normalizeLevel(level) {
  const value = (level || "info").toLowerCase();
  return allowedLevels.includes(value) ? value : "info";
}

function normalizeStack(stack) {
  const value = (stack || "backend").toLowerCase();
  return allowedStacks.includes(value) ? value : "backend";
}

export async function logEvent(stack, level, packageName, message) {
  const payload = {
    stack: normalizeStack(stack),
    level: normalizeLevel(level),
    package: normalizePackage(packageName),
    message: String(message || ""),
  };

  const token = process.env.EVAL_ACCESS_TOKEN;
  const baseUrl = process.env.EVAL_BASE_URL || "http://4.224.186.213/evaluation-service";

  if (!token) {
    console.log("[logger]", JSON.stringify(payload));
    return;
  }

  try {
    await fetch(`${baseUrl}/logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    console.error("[logger] failed:", error.message);
  }
}
