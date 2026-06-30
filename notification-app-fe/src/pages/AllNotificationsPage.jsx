import { useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import DoneAllIcon from "@mui/icons-material/DoneAll";

import { RealNotificationCard } from "../components/RealNotificationCard";
import { useAllNotifications } from "../hooks/useAllNotifications";

const FILTER_OPTIONS = ["All", "Placement", "Result", "Event"];
const LIMIT = 10;

export function AllNotificationsPage() {
  const [filterType, setFilterType] = useState("All");
  const [page, setPage] = useState(1);

  const { notifications, loading, error, readIds, markRead, markAllRead } =
    useAllNotifications(filterType, page, LIMIT);

  const unreadCount = notifications.filter((n) => !readIds.has(n.ID)).length;

  const handleFilterChange = (e) => {
    setFilterType(e.target.value);
    setPage(1);
  };

  return (
    <Box sx={{ maxWidth: 780, mx: "auto", px: 2, py: 4 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Badge badgeContent={unreadCount} color="primary" max={99}>
            <NotificationsIcon sx={{ fontSize: 28 }} />
          </Badge>
          <Typography variant="h5" fontWeight={700}>
            All Notifications
          </Typography>
        </Stack>

        {unreadCount > 0 && (
          <Button
            variant="outlined"
            size="small"
            startIcon={<DoneAllIcon />}
            onClick={() => markAllRead(notifications.map((n) => n.ID))}
          >
            Mark all read
          </Button>
        )}
      </Stack>

      <Divider sx={{ mb: 3 }} />

      {/* Filter */}
      <Stack direction="row" alignItems="center" spacing={2} mb={3}>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="type-filter-label">Notification Type</InputLabel>
          <Select
            labelId="type-filter-label"
            value={filterType}
            label="Notification Type"
            onChange={handleFilterChange}
          >
            {FILTER_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {filterType !== "All" && (
          <Typography variant="body2" color="text.secondary">
            Showing: <strong>{filterType}</strong>
          </Typography>
        )}
      </Stack>

      {/* Loading */}
      {loading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {/* Error */}
      {!loading && error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Empty */}
      {!loading && !error && notifications.length === 0 && (
        <Alert severity="info">No notifications found.</Alert>
      )}

      {/* Notification list */}
      {!loading && !error && notifications.length > 0 && (
        <Stack spacing={1.5}>
          {notifications.map((n) => (
            <RealNotificationCard
              key={n.ID}
              notification={n}
              isRead={readIds.has(n.ID)}
              onMarkRead={markRead}
            />
          ))}
        </Stack>
      )}

      {/* Pagination */}
      {!loading && notifications.length > 0 && (
        <Box display="flex" justifyContent="center" mt={4}>
          <Pagination
            count={10}
            page={page}
            onChange={(_, p) => setPage(p)}
            color="primary"
            shape="rounded"
          />
        </Box>
      )}
    </Box>
  );
}
