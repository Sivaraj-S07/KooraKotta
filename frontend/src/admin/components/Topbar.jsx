import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, LogOut, ChevronDown, UserCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ThemeToggle from "../../components/ThemeToggle";

export default function Topbar({ onMenuClick, title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const initials = (user?.name || "A")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-btn" onClick={onMenuClick} aria-label="Toggle menu">
          <Menu size={20} />
        </button>
        <h1 className="topbar-title">{title}</h1>
      </div>

      <div className="topbar-right">
        <ThemeToggle className="theme-toggle-desktop" />
        <div className="user-menu" ref={menuRef}>
          <button className="user-menu-trigger" onClick={() => setMenuOpen((o) => !o)}>
            <span className="avatar">{initials}</span>
            <span className="user-menu-name">{user?.name || "Admin"}</span>
            <ChevronDown size={16} />
          </button>

          {menuOpen && (
            <div className="user-menu-dropdown">
              <div className="user-menu-info">
                <div className="user-menu-info-name">{user?.name}</div>
                <div className="user-menu-info-email">{user?.email}</div>
              </div>
              <button
                className="user-menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/admin/profile");
                }}
              >
                <UserCircle size={16} /> Profile Settings
              </button>
              <button
                className="user-menu-item user-menu-item-danger"
                onClick={() => {
                  logout();
                  navigate("/admin");
                }}
              >
                <LogOut size={16} /> Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
