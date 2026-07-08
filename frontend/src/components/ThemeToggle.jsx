import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      onClick={toggleTheme}
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
      title={isLight ? "Switch to dark theme" : "Switch to light theme"}
    >
      <span className="theme-toggle-track">
        <span className="theme-toggle-icon theme-toggle-icon-sun">
          <Sun size={12} strokeWidth={2.5} />
        </span>
        <span className="theme-toggle-icon theme-toggle-icon-moon">
          <Moon size={12} strokeWidth={2.5} />
        </span>
        <span className="theme-toggle-knob" />
      </span>
    </button>
  );
}
