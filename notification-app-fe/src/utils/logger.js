/**
 * Shared logger for frontend — calls the backend logging endpoint.
 * Uses the same logEvent signature as the backend logger.
 */

const BACKEND_URL = "http://localhost:5000";

export async function logEvent(stack, level, packageName, message) {
  const payload = {
    stack: stack || "frontend",
    level: level || "info",
    package: packageName || "utils",
    message: String(message || ""),
  };

  try {
    await fetch(`${BACKEND_URL}/api/log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Silently fail — logging should not break the UI
    console.log("[fe-logger]", JSON.stringify(payload));
  }
}
