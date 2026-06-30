const BACKEND = "http://localhost:5000";

// ─── Mock notifications (Stage 7 — existing data) ──────────────────────────
export async function fetchNotifications({ filter = "All", page = 1 } = {}) {
  const params = new URLSearchParams({ filter, page: String(page) });
  const response = await fetch(`${BACKEND}/api/notifications?${params.toString()}`);
  if (!response.ok) throw new Error("Failed to load notifications");
  return response.json();
}

// ─── Real Affordmed notifications API (proxy through backend) ───────────────
export async function fetchRealNotifications({
  notification_type = "All",
  page = 1,
  limit = 10,
} = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (notification_type && notification_type !== "All") {
    params.set("notification_type", notification_type);
  }
  const response = await fetch(
    `${BACKEND}/api/notifications-real?${params.toString()}`
  );
  if (!response.ok) throw new Error("Failed to load notifications from API");
  return response.json();
}
