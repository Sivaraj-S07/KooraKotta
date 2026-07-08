import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Spinner from "./Spinner";

export default function AdminProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="full-page-loader">
        <Spinner size={32} />
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return <Navigate to="/admin" replace state={{ from: location }} />;
  }

  return children;
}
