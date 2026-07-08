import React, { useState, useEffect } from "react";
import { User, Mail, Lock, Save, Eye, EyeOff, Phone } from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import Spinner from "../components/Spinner";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useSubmitGuard } from "../../hooks/useSubmitGuard";

export default function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [profileForm, setProfileForm] = useState({ name: "", phone: "" });
  const [savingProfile, guardProfileSave] = useSubmitGuard();

  const [emailForm, setEmailForm] = useState({ newEmail: "", currentPassword: "" });
  const [savingEmail, guardEmailSave] = useSubmitGuard();
  const [showEmailPassword, setShowEmailPassword] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [savingPassword, guardPasswordSave] = useSubmitGuard();
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || "", phone: user.phone || "" });
    }
  }, [user]);

  const handleProfileSave = guardProfileSave(async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put("/admin/profile", profileForm);
      updateUser(data.user);
      toast.success("Profile information updated.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update profile.");
    }
  });

  const handleEmailSave = guardEmailSave(async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put("/admin/profile/email", emailForm);
      updateUser(data.user);
      setEmailForm({ newEmail: "", currentPassword: "" });
      toast.success("Email address updated successfully.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update email.");
    }
  });

  const handlePasswordSave = guardPasswordSave(async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    try {
      await api.put("/admin/profile/password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password changed successfully.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to change password.");
    }
  });

  if (!user) {
    return (
      <AdminLayout title="Profile Settings">
        <div className="page-loader">
          <Spinner size={30} />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Profile Settings">
      <div className="profile-grid">
        <form className="card" onSubmit={handleProfileSave}>
          <div className="card-header">
            <h3>
              <User size={17} /> Profile Information
            </h3>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Full Name</span>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                required
                minLength={2}
              />
            </label>
            <label className="field">
              <span className="field-label">Phone Number</span>
              <div className="field-input-wrap">
                <Phone size={17} className="field-icon" />
                <input
                  type="text"
                  placeholder="Optional"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? <Spinner size={16} /> : <Save size={16} />} Save Profile
          </button>
        </form>

        <form className="card" onSubmit={handleEmailSave}>
          <div className="card-header">
            <h3>
              <Mail size={17} /> Change Email Address
            </h3>
          </div>
          <p className="card-subtext">Current email: <strong>{user.email}</strong></p>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">New Email Address</span>
              <input
                type="email"
                value={emailForm.newEmail}
                onChange={(e) => setEmailForm((f) => ({ ...f, newEmail: e.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span className="field-label">Current Password</span>
              <div className="field-input-wrap">
                <Lock size={17} className="field-icon" />
                <input
                  type={showEmailPassword ? "text" : "password"}
                  value={emailForm.currentPassword}
                  onChange={(e) => setEmailForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowEmailPassword((s) => !s)}
                  tabIndex={-1}
                >
                  {showEmailPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingEmail}>
            {savingEmail ? <Spinner size={16} /> : <Save size={16} />} Update Email
          </button>
        </form>

        <form className="card" onSubmit={handlePasswordSave}>
          <div className="card-header">
            <h3>
              <Lock size={17} /> Change Password
            </h3>
          </div>
          <div className="form-grid">
            <label className="field field-span-2">
              <span className="field-label">Current Password</span>
              <div className="field-input-wrap">
                <input
                  type={showPw.current ? "text" : "password"}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowPw((s) => ({ ...s, current: !s.current }))}
                  tabIndex={-1}
                >
                  {showPw.current ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <label className="field">
              <span className="field-label">New Password</span>
              <div className="field-input-wrap">
                <input
                  type={showPw.next ? "text" : "password"}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowPw((s) => ({ ...s, next: !s.next }))}
                  tabIndex={-1}
                >
                  {showPw.next ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <label className="field">
              <span className="field-label">Confirm New Password</span>
              <div className="field-input-wrap">
                <input
                  type={showPw.confirm ? "text" : "password"}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowPw((s) => ({ ...s, confirm: !s.confirm }))}
                  tabIndex={-1}
                >
                  {showPw.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <p className="field-hint field-span-2">
              Must be at least 8 characters and include a letter and a number.
            </p>
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingPassword}>
            {savingPassword ? <Spinner size={16} /> : <Save size={16} />} Change Password
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
