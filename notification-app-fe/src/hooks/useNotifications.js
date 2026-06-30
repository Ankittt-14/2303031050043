import { useEffect, useState } from "react";
import { fetchNotifications } from "../api/notifications";

export function useNotifications(filter = "All", page = 1) {
  const [notifications, setNotifications] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchNotifications({ filter, page });
        setNotifications(data.notifications ?? []);
        setTotalPages(data.totalPages ?? 1);
        setError("");
      } catch (err) {
        setError(err.message || "Unexpected error");
        setNotifications([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [filter, page]);

  return { notifications, totalPages, loading, error };
}
