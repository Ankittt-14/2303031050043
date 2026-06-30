import express from "express";
import cors from "cors";
import { logEvent } from "./logger.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logEvent("backend", "info", "middleware", `${req.method} ${req.path}`);
  next();
});

app.get("/api/health", (req, res) => {
  logEvent("backend", "info", "controller", "Health check passed");
  res.json({ status: "ok" });
});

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

app.use((err, req, res, next) => {
  logEvent("backend", "error", "middleware", err.message || "Unexpected server error");
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
