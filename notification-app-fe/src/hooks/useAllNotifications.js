import { useEffect, useState } from "react";
import { fetchRealNotifications } from "../api/notifications";
import { logEvent } from "../utils/logger";

const READ_KEY = "read_notification_ids";

function getReadSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function saveReadSet(set) {
  localStorage.setItem(READ_KEY, JSON.stringify([...set]));
}

export function useAllNotifications(filterType = "All", page = 1, limit = 10) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [readIds, setReadIds] = useState(getReadSet());

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        await logEvent("frontend", "info", "handler", `All notifications: type=${filterType} page=${page}`);
        const data = await fetchRealNotifications({ notification_type: filterType, page, limit });
        setNotifications(data.notifications ?? []);
        setError("");
        await logEvent("frontend", "info", "controller", `Loaded ${(data.notifications ?? []).length} notifications`);
      } catch (err) {
        setError(err.message || "Unexpected error");
        setNotifications([]);
        await logEvent("frontend", "error", "handler", err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filterType, page, limit]);

  const markRead = (id) => {
    const updated = new Set(readIds);
    updated.add(id);
    saveReadSet(updated);
    setReadIds(new Set(updated));
    logEvent("frontend", "info", "handler", `Marked notification ${id} as read`);
  };

  const markAllRead = (ids) => {
    const updated = new Set(readIds);
    ids.forEach((id) => updated.add(id));
    saveReadSet(updated);
    setReadIds(new Set(updated));
    logEvent("frontend", "info", "handler", `Marked ${ids.length} notifications as read`);
  };

  return { notifications, loading, error, readIds, markRead, markAllRead };
}
