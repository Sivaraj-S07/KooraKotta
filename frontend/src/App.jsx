import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import PublicApp from "./PublicApp";

// Code-split the Admin Portal: the vast majority of visitors are guests who
// never touch "/admin", so its JS/CSS shouldn't bloat the public site's
// initial page load. This is the only change needed to lazy-load it — Vite
// automatically emits a separate chunk for AdminApp (and the admin.css it
// imports) that's fetched only when someone actually visits "/admin".
const AdminApp = lazy(() => import("./admin/AdminApp"));

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<div className="admin-portal-loading" />}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route path="/*" element={<PublicApp />} />
    </Routes>
  );
}
