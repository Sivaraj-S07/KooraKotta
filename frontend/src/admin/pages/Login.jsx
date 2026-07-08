import React, { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ShieldCheck, ClipboardList, Radio, BarChart3 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../components/Spinner";
import logo from "../../assets/logo.png";
import { useSubmitGuard } from "../../hooks/useSubmitGuard";

const HERO_FEATURES = [
  { icon: ClipboardList, label: "Track every enquiry from first contact to check-out" },
  { icon: Radio, label: "See booking updates the moment they happen" },
  { icon: BarChart3, label: "Follow occupancy and revenue at a glance" },
];

export default function Login() {
  const { user, login, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, guardSubmit] = useSubmitGuard();

  if (!authLoading && user && user.role === "ADMIN") {
    return <Navigate to={location.state?.from?.pathname || "/admin/dashboard"} replace />;
  }

  const handleSubmit = guardSubmit(async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    try {
      await login(email.trim(), password);
      navigate(location.state?.from?.pathname || "/admin/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to sign in. Please check your credentials and try again."
      );
    }
  });

  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <div className="auth-hero-glow" aria-hidden="true" />
        <span className="auth-hero-orb" style={{ width: 160, height: 160, left: "8%", top: "62%" }} aria-hidden="true" />
        <span className="auth-hero-orb" style={{ width: 90, height: 90, right: "18%", top: "12%" }} aria-hidden="true" />
        <svg className="auth-hero-route" viewBox="0 0 500 700" preserveAspectRatio="none" aria-hidden="true">
          <path className="route-line" d="M -20 80 C 150 40, 220 260, 420 220 S 560 480, 480 620" />
          <circle className="auth-hero-waypoint" cx="-20" cy="80" r="4" />
          <circle className="auth-hero-waypoint" cx="420" cy="220" r="4" />
          <circle className="auth-hero-waypoint" cx="480" cy="620" r="4" />
        </svg>

        <div className="auth-hero-top">
          <img src={logo} alt="KooraKotta" className="auth-hero-logo" />
          <span className="auth-hero-brand">KooraKotta</span>
        </div>

        <div className="auth-hero-mid">
          <h2>Manage every stay, beautifully.</h2>
          <p>
            One dashboard for enquiries, bookings, and guests — built for the team keeping KooraKotta
            running smoothly.
          </p>
        </div>

        <div className="auth-hero-features">
          {HERO_FEATURES.map(({ icon: Icon, label }) => (
            <div className="auth-hero-feature" key={label}>
              <span className="auth-hero-feature-icon">
                <Icon size={16} />
              </span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </aside>

      <div className="auth-form-side">
        <div className="auth-panel">
          <div className="auth-brand">
            <img src={logo} alt="KooraKotta" className="auth-logo" />
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">
              <ShieldCheck size={14} /> Admin Panel
            </span>
            <h1>Welcome back</h1>
            <p>Sign in with your administrator credentials to continue.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {error && <div className="form-alert">{error}</div>}

            <label className="field">
              <span className="field-label">Email Address</span>
              <div className="field-input-wrap">
                <Mail size={17} className="field-icon" />
                <input
                  type="email"
                  autoComplete="username"
                  placeholder="admin@koorakotta.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <div className="field-input-wrap">
                <Lock size={17} className="field-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowPassword((s) => !s)}
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? <Spinner size={18} /> : "Sign In"}
            </button>
          </form>

          <p className="auth-footnote">
            This panel is restricted to authorized KooraKotta administrators only.
          </p>
        </div>
      </div>
    </div>
  );
}
