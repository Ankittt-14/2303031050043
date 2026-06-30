import { useState } from "react";
import {
  Alert,
  Box,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
  Chip,
} from "@mui/material";
import StarIcon from "@mui/icons-material/Star";

import { RealNotificationCard } from "../components/RealNotificationCard";
import { usePriorityInbox } from "../hooks/usePriorityInbox";

const FILTER_OPTIONS = ["All", "Placement", "Result", "Event"];
const TOP_N_OPTIONS = [10, 15, 20];

const READ_KEY = "read_notification_ids";
function getReadSet() {
  try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]")); }
  catch { return new Set(); }
}
function saveReadSet(set) {
  localStorage.setItem(READ_KEY, JSON.stringify([...set]));
}

export function PriorityInboxPage() {
  const [topN, setTopN] = useState(10);
  const [filterType, setFilterType] = useState("All");
  const [readIds, setReadIds] = useState(getReadSet());

  const { notifications, loading, error } = usePriorityInbox(topN, filterType);

  const markRead = (id) => {
    const updated = new Set(readIds);
    updated.add(id);
    saveReadSet(updated);
    setReadIds(new Set(updated));
  };

  return (
    <Box sx={{ maxWidth: 780, mx: "auto", px: 2, py: 4 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1.5} mb={3}>
        <StarIcon sx={{ fontSize: 28, color: "warning.main" }} />
        <Typography variant="h5" fontWeight={700}>
          Priority Inbox
        </Typography>
        <Chip
          label={`Top ${topN}`}
          color="warning"
          size="small"
          variant="filled"
        />
      </Stack>

      <Typography variant="body2" color="text.secondary" mb={2}>
        Ranked by: <strong>Type weight</strong> (Placement &gt; Result &gt; Event) ×{" "}
        <strong>Recency</strong>
      </Typography>

      <Divider sx={{ mb: 3 }} />

      {/* Controls */}
      <Stack direction="row" spacing={2} mb={3} flexWrap="wrap">
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel id="topn-label">Show Top N</InputLabel>
          <Select
            labelId="topn-label"
            value={topN}
            label="Show Top N"
            onChange={(e) => setTopN(Number(e.target.value))}
          >
            {TOP_N_OPTIONS.map((n) => (
              <MenuItem key={n} value={n}>
                Top {n}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="type-label">Notification Type</InputLabel>
          <Select
            labelId="type-label"
            value={filterType}
            label="Notification Type"
            onChange={(e) => setFilterType(e.target.value)}
          >
            {FILTER_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {/* Loading */}
      {loading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress color="warning" />
        </Box>
      )}

      {/* Error */}
      {!loading && error && (
        <Alert severity="error">{error}</Alert>
      )}

      {/* Empty */}
      {!loading && !error && notifications.length === 0 && (
        <Alert severity="info">No notifications found.</Alert>
      )}

      {/* Priority List */}
      {!loading && !error && notifications.length > 0 && (
        <Stack spacing={1.5}>
          {notifications.map((n, i) => (
            <Box key={n.ID} position="relative">
              {/* Rank badge */}
              <Box
                sx={{
                  position: "absolute",
                  top: 12,
                  left: -32,
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  bgcolor: i < 3 ? "warning.main" : "grey.400",
                  color: "white",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  fontWeight: 700,
                  display: { xs: "none", sm: "flex" },
                }}
              >
                {i + 1}
              </Box>
              <RealNotificationCard
                notification={n}
                isRead={readIds.has(n.ID)}
                onMarkRead={markRead}
                showScore={true}
              />
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
