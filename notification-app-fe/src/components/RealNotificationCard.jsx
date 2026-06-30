import {
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
  Box,
  Tooltip,
  IconButton,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";

const TYPE_COLORS = {
  Placement: "success",
  Result: "warning",
  Event: "info",
};

export function RealNotificationCard({ notification, isRead, onMarkRead, showScore = false }) {
  const color = TYPE_COLORS[notification.Type] || "default";

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 2,
        borderLeft: isRead ? undefined : "4px solid",
        borderLeftColor: isRead ? undefined : "primary.main",
        bgcolor: isRead ? "background.paper" : "primary.50",
        opacity: isRead ? 0.8 : 1,
        transition: "all 0.2s ease",
        "&:hover": { boxShadow: 2 },
      }}
    >
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Box flex={1}>
            <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
              {!isRead && (
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: "primary.main",
                    flexShrink: 0,
                  }}
                />
              )}
              <Typography variant="subtitle1" fontWeight={isRead ? 500 : 700}>
                {notification.Message}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Chip label={notification.Type} size="small" color={color} variant="outlined" />
              <Typography variant="caption" color="text.secondary">
                {notification.Timestamp}
              </Typography>
              {showScore && notification._score != null && (
                <Chip
                  label={`Score: ${notification._score.toFixed(3)}`}
                  size="small"
                  variant="filled"
                  color="secondary"
                />
              )}
            </Stack>
          </Box>

          <Tooltip title={isRead ? "Already read" : "Mark as read"}>
            <span>
              <IconButton
                size="small"
                color={isRead ? "default" : "primary"}
                onClick={() => !isRead && onMarkRead(notification.ID)}
                disabled={isRead}
              >
                {isRead ? (
                  <CheckCircleIcon fontSize="small" />
                ) : (
                  <RadioButtonUncheckedIcon fontSize="small" />
                )}
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </CardContent>
    </Card>
  );
}
