import React, { useState } from "react";
import api from "../api";
import StatusBadge from "../components/StatusBadge";
import { formatINR } from "../utils/currency";
import { useSubmitGuard } from "../hooks/useSubmitGuard";
import { sanitizeMobileInput, validateMobile } from "../utils/validation";

export default function TrackBooking() {
  const [mobile, setMobile] = useState("");
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [loading, guardSubmit] = useSubmitGuard();

  const handleSubmit = guardSubmit(async (e) => {
    e.preventDefault();
    setError("");
    setBookings(null);

    const trimmed = mobile.trim();
    const mobileError = validateMobile(trimmed);
    if (mobileError) {
      setError(mobileError);
      return;
    }

    try {
      const { data } = await api.get("/bookings/track-by-mobile", {
        params: { mobile: trimmed },
      });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.error || "Could not find any booking for that mobile number.");
    }
  });

  return (
    <div className="container" style={{ padding: "50px 0", maxWidth: 620 }}>
      <h2>Track Your Booking</h2>
      <p style={{ color: "var(--muted)" }}>
        Enter the mobile number you booked with to view every booking linked to it and re-download
        your invoices anytime.
      </p>

      <form className="card" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label>Mobile Number</label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={mobile}
            onChange={(e) => setMobile(sanitizeMobileInput(e.target.value))}
            placeholder="10-digit mobile number"
            autoFocus
          />
        </div>
        {error && <p className="error-text">{error}</p>}
        <button className="btn btn-gold" style={{ width: "100%" }} disabled={loading}>
          {loading ? "Searching..." : "Find My Booking"}
        </button>
      </form>

      {bookings && bookings.length > 0 && (
        <div className="track-results">
          <p className="track-results-count">
            {bookings.length} booking{bookings.length > 1 ? "s" : ""} found
          </p>
          {bookings.map((booking) => (
            <div className="card confirmation-card" style={{ marginTop: 16 }} key={booking.id}>
              <div className="booking-id-pill">
                Booking ID: <strong>{booking.bookingCode}</strong>
              </div>
              <div className="confirmation-details">
                <div><span>Room</span><strong>{booking.room.roomType} — #{booking.room.roomNumber}</strong></div>
                <div><span>Check-in</span><strong>{new Date(booking.checkIn).toLocaleDateString()}</strong></div>
                <div><span>Check-out</span><strong>{new Date(booking.checkOut).toLocaleDateString()}</strong></div>
                <div><span>Guests</span><strong>{booking.guestCount ?? "—"}</strong></div>
                <div><span>Total</span><strong>{formatINR(booking.totalPrice, { decimals: 2 })}</strong></div>
                <div><span>Status</span><strong><StatusBadge status={booking.status} /></strong></div>
              </div>
              <div style={{ marginTop: 14 }}>
                <a
                  className="btn btn-outline"
                  href={`${api.defaults.baseURL}/bookings/${booking.id}/invoice`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Download Invoice (PDF)
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
