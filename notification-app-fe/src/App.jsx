import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import {
  AppBar,
  Box,
  CssBaseline,
  Tab,
  Tabs,
  Toolbar,
  Typography,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import StarIcon from "@mui/icons-material/Star";
import { useLocation } from "react-router-dom";

import { AllNotificationsPage } from "./pages/AllNotificationsPage";
import { PriorityInboxPage } from "./pages/PriorityInboxPage";

function NavBar() {
  const location = useLocation();
  const current = location.pathname === "/priority" ? "/priority" : "/";

  return (
    <AppBar position="sticky" elevation={1} sx={{ bgcolor: "white", color: "text.primary" }}>
      <Toolbar>
        <NotificationsIcon sx={{ mr: 1, color: "primary.main" }} />
        <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1 }}>
          Notification Platform
        </Typography>
        <Tabs value={current} textColor="primary" indicatorColor="primary">
          <Tab
            icon={<NotificationsIcon fontSize="small" />}
            iconPosition="start"
            label="All Notifications"
            value="/"
            component={NavLink}
            to="/"
            sx={{ textTransform: "none", fontWeight: 600, minHeight: 48 }}
          />
          <Tab
            icon={<StarIcon fontSize="small" />}
            iconPosition="start"
            label="Priority Inbox"
            value="/priority"
            component={NavLink}
            to="/priority"
            sx={{ textTransform: "none", fontWeight: 600, minHeight: 48 }}
          />
        </Tabs>
      </Toolbar>
    </AppBar>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CssBaseline />
      <NavBar />
      <Box sx={{ minHeight: "calc(100vh - 64px)", bgcolor: "#f7f9fc" }}>
        <Routes>
          <Route path="/" element={<AllNotificationsPage />} />
          <Route path="/priority" element={<PriorityInboxPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </BrowserRouter>
  );
}