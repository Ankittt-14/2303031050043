import "dotenv/config";
import express from "express";
import cors from "cors";
import { logEvent } from "./logger.js";


const app = express();
const port = process.env.PORT || 5000;

const EVAL_BASE_URL =
  process.env.EVAL_BASE_URL || "http://4.224.186.213/evaluation-service";
const EVAL_ACCESS_TOKEN = process.env.EVAL_ACCESS_TOKEN;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logEvent("backend", "info", "middleware", `${req.method} ${req.path}`);
  next();
});

// ─── Health Check ────────────────────────────────────────────────────────────

app.get("/api/health", (req, res) => {
  logEvent("backend", "info", "controller", "Health check passed");
  res.json({ status: "ok" });
});

// ─── Frontend Log Relay ───────────────────────────────────────────────────────

app.post("/api/log", async (req, res) => {
  const { stack, level, package: pkg, message } = req.body;
  await logEvent(stack || "frontend", level || "info", pkg || "utils", message || "");
  res.json({ ok: true });
});

// ─── Static Mock Notifications ────────────────────────────────────────────────

app.get("/api/notifications", (req, res) => {
  const filter = (req.query.filter || "All").toString();
  const page = Number(req.query.page || 1);

  const allNotifications = [
    {
      id: 1,
      title: "Placement Update",
      message: "Campus placement drive is scheduled for Friday.",
      type: "Placement",
      unread: true,
    },
    {
      id: 2,
      title: "Result Published",
      message: "Your midterm result is now available.",
      type: "Result",
      unread: false,
    },
    {
      id: 3,
      title: "Coding Event",
      message: "Join the hackathon workshop tomorrow at 5 PM.",
      type: "Event",
      unread: true,
    },
  ];

  const filtered =
    filter === "All"
      ? allNotifications
      : allNotifications.filter((item) => item.type === filter);

  const pageSize = 2;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  logEvent("backend", "info", "controller", `Returned ${pageItems.length} notifications for ${filter}`);

  res.json({
    notifications: pageItems,
    totalPages,
    currentPage: safePage,
  });
});

// ─── Real Affordmed API Proxy ─────────────────────────────────────────────────

app.get("/api/notifications-real", async (req, res) => {
  const { limit = "10", page = "1", notification_type } = req.query;

  const params = new URLSearchParams({ limit, page });
  if (notification_type && notification_type !== "All") {
    params.set("notification_type", notification_type);
  }

  const url = `${EVAL_BASE_URL}/notifications?${params.toString()}`;

  const headers = { "Content-Type": "application/json" };
  if (EVAL_ACCESS_TOKEN) {
    headers["Authorization"] = `Bearer ${EVAL_ACCESS_TOKEN}`;
  }

  try {
    logEvent("backend", "info", "service", `Proxying to: ${url}`);
    const upstream = await fetch(url, { headers });
    const data = await upstream.json();
    logEvent(
      "backend",
      "info",
      "controller",
      `Proxy returned ${Array.isArray(data.notifications) ? data.notifications.length : 0} notifications`
    );
    res.status(upstream.status).json(data);
  } catch (err) {
    logEvent("backend", "error", "service", `Proxy error: ${err.message}`);
    res.status(502).json({ error: "Failed to reach upstream API", details: err.message });
  }
});

// ─── Error Handler ────────────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  logEvent("backend", "error", "middleware", err.message || "Unexpected server error");
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});

