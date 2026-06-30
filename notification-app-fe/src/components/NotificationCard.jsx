import { Card, CardContent, Chip, Stack, Typography } from "@mui/material";

export function NotificationCard({ notification }) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
          <Typography variant="subtitle1" fontWeight={700}>
            {notification.title}
          </Typography>
          <Chip label={notification.type} size="small" color="primary" variant="outlined" />
        </Stack>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {notification.message}
        </Typography>
      </CardContent>
    </Card>
  );
}
