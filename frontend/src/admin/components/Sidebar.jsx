import React from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, ClipboardList, UserCircle, X, Tags, BedDouble, Sparkles } from "lucide-react";
import logo from "../../assets/logo.png";

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  { to: "/admin/room-types", label: "Room Types", icon: Tags },
  { to: "/admin/amenities", label: "Amenities", icon: Sparkles },
  { to: "/admin/rooms", label: "Rooms", icon: BedDouble },
  { to: "/admin/profile", label: "Profile", icon: UserCircle },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <div className={`sidebar-backdrop ${open ? "is-visible" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "is-open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <img src={logo} alt="KooraKotta" className="sidebar-logo" />
            <div>
              <div className="sidebar-brand-name">KooraKotta</div>
              <div className="sidebar-brand-sub">Admin Panel</div>
            </div>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `sidebar-link ${isActive ? "is-active" : ""}`}
              onClick={onClose}
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <p>KooraKotta Admin Panel v1.0</p>
          <p className="sidebar-footer-muted">Secure &middot; Encrypted &middot; Private</p>
        </div>
      </aside>
    </>
  );
}
