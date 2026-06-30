import { useEffect, useState } from "react";
import { fetchRealNotifications } from "../api/notifications";
import { logEvent } from "../utils/logger";

const TYPE_WEIGHTS = { Placement: 3, Result: 2, Event: 1 };

function computeScore(notification, minTs, maxTs) {
  const weight = TYPE_WEIGHTS[notification.Type] ?? 1;
  const normalizedWeight = weight / 3;
  const ts = new Date(notification.Timestamp).getTime();
  const recency = maxTs === minTs ? 1 : (ts - minTs) / (maxTs - minTs);
  return normalizedWeight * 0.6 + recency * 0.4;
}

export function usePriorityInbox(topN = 10, filterType = "All") {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        await logEvent("frontend", "info", "handler", `Priority inbox: fetching topN=${topN} type=${filterType}`);
        let raw = [];
        const limit = 10;
        const pagesNeeded = Math.ceil(topN / limit);

        for (let p = 1; p <= pagesNeeded; p++) {
          const data = await fetchRealNotifications({
            notification_type: filterType,
            limit: limit,
            page: p,
          });
          const pageItems = data.notifications ?? [];
          raw = raw.concat(pageItems);
          if (pageItems.length < limit) {
            break;
          }
        }

        const timestamps = raw.map((n) => new Date(n.Timestamp).getTime()).filter(Boolean);
        const minTs = Math.min(...timestamps);
        const maxTs = Math.max(...timestamps);

        const ranked = raw
          .map((n) => ({ ...n, _score: computeScore(n, minTs, maxTs) }))
          .sort((a, b) => b._score - a._score)
          .slice(0, topN);

        setNotifications(ranked);
        setError("");
        await logEvent("frontend", "info", "controller", `Priority inbox: ${ranked.length} notifications ranked`);
      } catch (err) {
        setError(err.message || "Unexpected error");
        setNotifications([]);
        await logEvent("frontend", "error", "handler", err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [topN, filterType]);

  return { notifications, loading, error };
}
