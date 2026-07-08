import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Home as HomeIcon,
  BookOpen,
  BedDouble,
  Sparkles,
  Images,
  Mail,
  Search,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import logo from "../assets/logo.png";

const LINKS = [
  { to: "/", label: "Home", icon: HomeIcon },
  { to: "/our-story", label: "Story", icon: BookOpen },
  { to: "/rooms", label: "Rooms", icon: BedDouble },
  { to: "/facilities", label: "Facilities", icon: Sparkles },
  { to: "/gallery", label: "Gallery", icon: Images },
  { to: "/contact", label: "Contact", icon: Mail },
  { to: "/track-booking", label: "Track", icon: Search },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Lock body scroll while the drawer is open, and allow closing with Escape.
  useEffect(() => {
    if (menuOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const onKeyDown = (e) => {
        if (e.key === "Escape") setMenuOpen(false);
      };
      window.addEventListener("keydown", onKeyDown);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener("keydown", onKeyDown);
      };
    }
  }, [menuOpen]);

  const isActive = (to) => (to === "/" ? location.pathname === "/" : location.pathname.startsWith(to));

  const handleLogout = () => {
    logout();
    navigate("/");
    setMenuOpen(false);
  };

  return (
    <header className={`navbar${scrolled ? " navbar-scrolled" : ""}`}>
      <div className="navbar-top">
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <img src={logo} alt="KooraKotta logo" onError={(e) => (e.target.style.display = "none")} />
          Koora<span className="nest">Kotta</span>
        </Link>

        {/* Desktop navigation — unchanged, horizontal, hidden on mobile via CSS */}
        <nav className="navbar-desktop-nav">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === "/"}>
              {link.label}
            </NavLink>
          ))}
          {user && user.role === "ADMIN" && (
            <>
              <Link to="/admin">Admin Dashboard</Link>
              <button onClick={handleLogout}>Logout</button>
            </>
          )}
          <Link to="/rooms" className="btn btn-gold nav-cta">
            Book Now
          </Link>
          <ThemeToggle className="theme-toggle-desktop" />
        </nav>

        {/* Mobile controls — theme toggle sits just to the left of the menu icon,
            hidden on tablet/desktop via CSS alongside the hamburger. */}
        <div className="navbar-mobile-controls">
          <ThemeToggle className="theme-toggle-mobile" />
          <button
            type="button"
            className="navbar-mobile-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-drawer-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={24} strokeWidth={2.25} /> : <Menu size={24} strokeWidth={2.25} />}
          </button>
        </div>
      </div>

      {/* Backdrop — closes the drawer when tapped outside */}
      <div
        className={`mobile-drawer-backdrop${menuOpen ? " open" : ""}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Mobile navigation drawer — collapsed by default, triggered by the hamburger icon */}
      <nav
        id="mobile-drawer-nav"
        className={`mobile-drawer${menuOpen ? " open" : ""}`}
        aria-label="Primary mobile navigation"
      >
        {LINKS.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.to}
              to={link.to}
              className={`mobile-drawer-link${isActive(link.to) ? " active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <span className="mobile-drawer-icon">
                <Icon size={19} strokeWidth={2} />
              </span>
              <span className="mobile-drawer-label">{link.label}</span>
            </Link>
          );
        })}

        {user && user.role === "ADMIN" && (
          <>
            <Link
              to="/admin"
              className={`mobile-drawer-link${isActive("/admin") ? " active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <span className="mobile-drawer-icon">
                <LayoutDashboard size={19} strokeWidth={2} />
              </span>
              <span className="mobile-drawer-label">Admin Dashboard</span>
            </Link>
            <button className="mobile-drawer-link mobile-drawer-link-btn" onClick={handleLogout}>
              <span className="mobile-drawer-icon">
                <LogOut size={19} strokeWidth={2} />
              </span>
              <span className="mobile-drawer-label">Logout</span>
            </button>
          </>
        )}

        <Link to="/rooms" className="mobile-drawer-cta" onClick={() => setMenuOpen(false)}>
          <BedDouble size={18} strokeWidth={2.25} />
          <span>Book Now</span>
        </Link>
      </nav>
    </header>
  );
}
