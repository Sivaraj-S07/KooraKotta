import React from "react";
import { Routes, Route } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Bookings from "./pages/Bookings";
import BookingDetail from "./pages/BookingDetail";
import RoomTypes from "./pages/RoomTypes";
import Amenities from "./pages/Amenities";
import Rooms from "./pages/Rooms";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import "../styles/admin.css";

// Mounted at "/admin/*" by the top-level App router. Every selector in
// admin.css is scoped under ".admin-scope" so this design system can never
// leak into (or be overridden by) the public site's own styles.
export default function AdminApp() {
  return (
    <div className="admin-scope">
      <ToastProvider>
        <Routes>
          {/* Exactly "/admin" — shows the Admin Login screen, or redirects
              straight to the dashboard if already signed in as ADMIN. */}
          <Route index element={<Login />} />

          <Route
            path="dashboard"
            element={
              <AdminProtectedRoute>
                <Dashboard />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="bookings"
            element={
              <AdminProtectedRoute>
                <Bookings />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="bookings/:id"
            element={
              <AdminProtectedRoute>
                <BookingDetail />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="room-types"
            element={
              <AdminProtectedRoute>
                <RoomTypes />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="amenities"
            element={
              <AdminProtectedRoute>
                <Amenities />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="rooms"
            element={
              <AdminProtectedRoute>
                <Rooms />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="profile"
            element={
              <AdminProtectedRoute>
                <Profile />
              </AdminProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ToastProvider>
    </div>
  );
}
