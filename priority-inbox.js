/**
 * Stage 6 — Priority Inbox
 *
 * Fetches notifications from the Affordmed Evaluation API and returns
 * the top N most important unread notifications based on a composite
 * priority score combining type weight and recency.
 *
 * Priority Score = (typeWeight * 0.6) + (recencyScore * 0.4)
 *   - Placement → weight 3
 *   - Result    → weight 2
 *   - Event     → weight 1
 *
 * Usage:
 *   EVAL_ACCESS_TOKEN=<your-token> node priority-inbox.js
 *
 * Optional env:
 *   TOP_N=10          (default: 10)
 *   NOTIFICATION_TYPE (filter: Placement | Result | Event)
 */

import process from "node:process";

const BASE_URL =
  process.env.EVAL_BASE_URL || "http://4.224.186.213/evaluation-service";
const TOKEN = process.env.EVAL_ACCESS_TOKEN;
const TOP_N = Number(process.env.TOP_N || 10);
const FILTER_TYPE = process.env.NOTIFICATION_TYPE || null;

const TYPE_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

// ─── Logger ────────────────────────────────────────────────────────────────

async function logEvent(stack, level, packageName, message) {
  const payload = { stack, level, package: packageName, message: String(message) };
  if (!TOKEN) {
    console.log("[logger]", JSON.stringify(payload));
    return;
  }
  try {
    await fetch(`${BASE_URL}/logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error("[logger] failed:", err.message);
  }
}

// ─── Fetch Notifications ────────────────────────────────────────────────────

async function fetchAllNotifications() {
  await logEvent("backend", "info", "service", "Priority inbox: fetching notifications");

  const headers = { "Content-Type": "application/json" };
  if (TOKEN) headers["Authorization"] = `Bearer ${TOKEN}`;

  let allNotifications = [];
  const limit = 10;
  const pagesNeeded = Math.ceil(TOP_N / limit);

  for (let p = 1; p <= pagesNeeded; p++) {
    const params = new URLSearchParams({ limit: String(limit), page: String(p) });
    if (FILTER_TYPE) params.set("notification_type", FILTER_TYPE);

    const url = `${BASE_URL}/notifications?${params.toString()}`;

    const res = await fetch(url, { headers });
    if (!res.ok) {
      const msg = `Failed to fetch notifications on page ${p}: ${res.status} ${res.statusText}`;
      await logEvent("backend", "error", "service", msg);
      throw new Error(msg);
    }

    const data = await res.json();
    const pageItems = data.notifications || [];
    allNotifications = allNotifications.concat(pageItems);

    // If page returned fewer than limit items, we've reached the end
    if (pageItems.length < limit) {
      break;
    }
  }

  return allNotifications;
}

// ─── Priority Scoring ───────────────────────────────────────────────────────

function computePriorityScore(notification, minTs, maxTs) {
  const typeWeight = TYPE_WEIGHTS[notification.Type] ?? 1;

  // Normalize weight to 0-1 range (max weight is 3)
  const normalizedWeight = typeWeight / 3;

  // Recency score: more recent = closer to 1
  const ts = new Date(notification.Timestamp).getTime();
  const recencyScore =
    maxTs === minTs ? 1 : (ts - minTs) / (maxTs - minTs);

  return normalizedWeight * 0.6 + recencyScore * 0.4;
}

function getPriorityInbox(notifications, topN) {
  if (notifications.length === 0) return [];

  const timestamps = notifications.map((n) =>
    new Date(n.Timestamp).getTime()
  );
  const minTs = Math.min(...timestamps);
  const maxTs = Math.max(...timestamps);

  return notifications
    .map((n) => ({
      ...n,
      _score: computePriorityScore(n, minTs, maxTs),
    }))
    .sort((a, b) => b._score - a._score)
    .slice(0, topN);
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`  Priority Inbox — Top ${TOP_N} Notifications`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  if (!TOKEN) {
    console.warn(
      "[warn] EVAL_ACCESS_TOKEN not set — API calls may fail (protected route).\n"
    );
  }

  try {
    const notifications = await fetchAllNotifications();

    await logEvent(
      "backend",
      "info",
      "service",
      `Fetched ${notifications.length} notifications`
    );

    if (notifications.length === 0) {
      console.log("No notifications found.");
      return;
    }

    const topN = getPriorityInbox(notifications, TOP_N);

    await logEvent(
      "backend",
      "info",
      "service",
      `Priority inbox computed: returning top ${topN.length}`
    );

    console.log(
      `Rank  Score   Type        Timestamp              Message`
    );
    console.log("─".repeat(75));

    topN.forEach((n, i) => {
      const rank = String(i + 1).padStart(4);
      const score = n._score.toFixed(3).padStart(7);
      const type = (n.Type || "Unknown").padEnd(11);
      const ts = (n.Timestamp || "").padEnd(22);
      const msg = (n.Message || "").slice(0, 30);
      console.log(`${rank}  ${score}  ${type}  ${ts}  ${msg}`);
    });

    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Full JSON output:");
    console.log(
      JSON.stringify(
        topN.map(({ _score, ...rest }) => ({ ...rest, priority_score: +_score.toFixed(4) })),
        null,
        2
      )
    );
  } catch (err) {
    await logEvent("backend", "error", "service", err.message);
    console.error("\n[error]", err.message);
    process.exit(1);
  }
}

main();
