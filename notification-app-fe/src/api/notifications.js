export async function fetchNotifications({ filter = "All", page = 1 } = {}) {
  const params = new URLSearchParams({ filter, page: String(page) });
  const response = await fetch(`http://localhost:5000/api/notifications?${params.toString()}`);

  if (!response.ok) {
    throw new Error("Failed to load notifications");
  }

  return response.json();
}
