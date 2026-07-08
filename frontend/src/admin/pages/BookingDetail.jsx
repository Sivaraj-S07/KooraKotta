import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Trash2, Mail, Phone, Users, Wallet, CalendarDays, MapPin } from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import StatusBadge from "../components/StatusBadge";
import ConfirmDialog from "../components/ConfirmDialog";
import Spinner from "../components/Spinner";
import api from "../../api";
import { useToast } from "../context/ToastContext";
import { useSubmitGuard } from "../../hooks/useSubmitGuard";

const STATUS_OPTIONS = ["LOCKED", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "EXPIRED"];

function toDateInputValue(d) {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

export default function BookingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, guardSave] = useSubmitGuard();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, guardDelete] = useSubmitGuard();
  const [form, setForm] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/enquiries/${id}`);
      setBooking(data.enquiry);
      setForm({
        fullName: data.enquiry.fullName || "",
        mobile: data.enquiry.mobile || "",
        numberOfPeople: data.enquiry.numberOfPeople || 1,
        specialRequests: data.enquiry.specialRequests || "",
        status: data.enquiry.status,
        checkIn: toDateInputValue(data.enquiry.checkIn),
        checkOut: toDateInputValue(data.enquiry.checkOut),
      });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to load booking.");
      navigate("/admin/bookings");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  const handleSave = guardSave(async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/admin/enquiries/${id}`, form);
      setBooking(data.enquiry);
      toast.success("Booking updated successfully.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update booking.");
    }
  });

  const [actioning, guardAction] = useSubmitGuard();

  // Quick Check-In / Check-Out — calls the dedicated lifecycle endpoints
  // directly (rather than the generic status dropdown+save) so the room
  // number's color updates the instant the admin clicks, without needing to
  // touch any other field first.
  const handleQuickAction = (action) =>
    guardAction(async () => {
      const nextStatus = action === "check-in" ? "CHECKED_IN" : "CHECKED_OUT";
      setBooking((b) => (b ? { ...b, status: nextStatus } : b));
      setForm((f) => (f ? { ...f, status: nextStatus } : f));
      try {
        await api.post(`/admin/bookings/${id}/${action}`);
        toast.success(action === "check-in" ? "Guest checked in." : "Guest checked out.");
        load();
      } catch (err) {
        toast.error(err.response?.data?.error || "Failed to update booking.");
        load();
      }
    });

  const handleDelete = guardDelete(async () => {
    try {
      await api.delete(`/admin/enquiries/${id}`);
      toast.success("Booking deleted successfully.");
      navigate("/admin/bookings");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete booking.");
    }
  });

  return (
    <AdminLayout title="Booking Details">
      <button className="btn btn-ghost btn-sm back-btn" onClick={() => navigate("/admin/bookings")}>
        <ArrowLeft size={16} /> Back to Bookings
      </button>

      {loading || !booking || !form ? (
        <div className="page-loader">
          <Spinner size={30} />
        </div>
      ) : (
        <div className="detail-grid">
          <div className="card detail-summary">
            <div className="detail-summary-header">
              <div className="avatar avatar-lg">
                {booking.fullName
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
              <div>
                <h2>{booking.fullName}</h2>
                <p style={{ margin: "2px 0 8px", fontFamily: "monospace", fontSize: "0.85rem", color: "var(--muted, #B8BDB9)" }}>
                  Booking ID: {booking.bookingCode || "—"}
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <StatusBadge status={booking.status} />
                  {booking.roomNumber && (
                    <span
                      className={`room-pill ${
                        booking.status === "CHECKED_IN"
                          ? "room-pill-checked-in"
                          : booking.status === "CHECKED_OUT"
                          ? "room-pill-checked-out"
                          : ""
                      }`}
                      title={`Room ${booking.roomNumber}`}
                    >
                      Room {booking.roomNumber}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="row-actions" style={{ marginBottom: 16, flexWrap: "wrap" }}>
              {booking.status === "CONFIRMED" && (
                <button className="btn btn-primary btn-sm" disabled={actioning} onClick={handleQuickAction("check-in")}>
                  {actioning ? "..." : "Check In"}
                </button>
              )}
              {booking.status === "CHECKED_IN" && (
                <button className="btn btn-primary btn-sm" disabled={actioning} onClick={handleQuickAction("check-out")}>
                  {actioning ? "..." : "Check Out"}
                </button>
              )}
            </div>

            <ul className="detail-info-list">
              <li>
                <Phone size={15} /> <span>{booking.mobile || "Not provided"}</span>
              </li>
              <li>
                <Mail size={15} /> <span>{booking.email || "Not provided"}</span>
              </li>
              <li>
                <MapPin size={15} /> <span>{booking.destination}</span>
              </li>
              <li>
                <CalendarDays size={15} />{" "}
                <span>
                  {new Date(booking.checkIn).toLocaleDateString()} → {new Date(booking.checkOut).toLocaleDateString()}
                </span>
              </li>
              <li>
                <Users size={15} /> <span>{booking.numberOfPeople ?? "—"} people</span>
              </li>
              <li>
                <Wallet size={15} /> <span>{booking.budget != null ? `₹${booking.budget.toLocaleString("en-IN")}` : "—"}</span>
              </li>
            </ul>

            <div className="detail-meta">
              <div>
                <span>Submitted</span>
                <strong>{new Date(booking.submittedAt).toLocaleString()}</strong>
              </div>
              <div>
                <span>Last Updated</span>
                <strong>{new Date(booking.updatedAt).toLocaleString()}</strong>
              </div>
              <div>
                <span>Trip Details</span>
                <strong>{booking.tripDetails}</strong>
              </div>
            </div>

            <button className="btn btn-danger btn-block" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={16} /> Delete Booking
            </button>
          </div>

          <form className="card detail-edit-form" onSubmit={handleSave}>
            <div className="card-header">
              <h3>Edit Booking</h3>
            </div>

            <div className="form-grid">
              <label className="field">
                <span className="field-label">Full Name</span>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => update("fullName", e.target.value)}
                  required
                  minLength={2}
                />
              </label>

              <label className="field">
                <span className="field-label">Mobile Number</span>
                <input type="text" value={form.mobile} onChange={(e) => update("mobile", e.target.value)} />
              </label>

              <label className="field">
                <span className="field-label">Number of People</span>
                <input
                  type="number"
                  min={1}
                  value={form.numberOfPeople}
                  onChange={(e) => update("numberOfPeople", e.target.value)}
                />
              </label>

              <label className="field">
                <span className="field-label">Status</span>
                <select value={form.status} onChange={(e) => update("status", e.target.value)}>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field-label">Travel Date (Check-In)</span>
                <input type="date" value={form.checkIn} onChange={(e) => update("checkIn", e.target.value)} />
              </label>

              <label className="field">
                <span className="field-label">Check-Out</span>
                <input type="date" value={form.checkOut} onChange={(e) => update("checkOut", e.target.value)} />
              </label>

              <label className="field field-span-2">
                <span className="field-label">Special Requests</span>
                <textarea
                  rows={4}
                  maxLength={500}
                  value={form.specialRequests}
                  onChange={(e) => update("specialRequests", e.target.value)}
                  placeholder="Any special requests noted by the guest…"
                />
              </label>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Spinner size={16} /> : <Save size={16} />} Save Changes
            </button>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this booking?"
        message="This will permanently remove this booking from the database. This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </AdminLayout>
  );
}
