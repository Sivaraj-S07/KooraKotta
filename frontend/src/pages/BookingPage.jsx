import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../api";
import { Loader } from "../components/Common";
import { formatINR } from "../utils/currency";
import { useSocket } from "../context/SocketContext";
import { useSubmitGuard } from "../hooks/useSubmitGuard";
import { sanitizeMobileInput, validateMobile } from "../utils/validation";
import DateRangePicker from "../components/DateRangePicker";
import AmenitiesSelector from "../components/AmenitiesSelector";

function toDateOnly(value) {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d) ? null : d;
}

function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

export default function BookingPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { lastEvent } = useSocket();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unavailableRanges, setUnavailableRanges] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [selectedAmenityIds, setSelectedAmenityIds] = useState([]);
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    checkIn: "",
    checkOut: "",
    guests: 1,
    specialRequests: "",
  });
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [apiError, setApiError] = useState("");
  const [submitting, guardSubmit] = useSubmitGuard();

  const loadCalendar = useCallback(() => {
    // Pulls the specific date ranges that are already reserved for this
    // room, so the calendar can visibly disable them before the guest ever
    // tries to select one — the room itself always stays "Available"; only
    // these date ranges are blocked.
    api
      .get(`/rooms/${roomId}/calendar`)
      .then(({ data }) => setUnavailableRanges(data.unavailableRanges || []))
      .catch(() => setUnavailableRanges([]));
  }, [roomId]);

  useEffect(() => {
    api
      .get(`/rooms/${roomId}`)
      .then(({ data }) => setRoom(data.room))
      .catch(() => setApiError("Room not found."))
      .finally(() => setLoading(false));

    api
      .get("/amenities")
      .then(({ data }) => setAmenities(data.amenities || []))
      .catch(() => setAmenities([]));

    loadCalendar();
  }, [roomId, loadCalendar]);

  // Live sync: whenever any booking is locked/confirmed/cancelled/expired
  // anywhere in the app, refetch this room's calendar so newly booked (or
  // newly freed) dates are reflected instantly, without a page refresh.
  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.payload?.roomId && lastEvent.payload.roomId !== roomId) return;
    loadCalendar();
  }, [lastEvent, roomId, loadCalendar]);

  // Real-time validation: recomputed on every keystroke/change so an error
  // message appears the instant a field is invalid and disappears the
  // instant it becomes valid — no extra click needed either way.
  const errors = useMemo(() => {
    const errs = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) errs.fullName = "Enter your full name.";
    const mobileError = validateMobile(form.mobile);
    if (mobileError) errs.mobile = mobileError;
    if (!form.checkIn) errs.checkIn = "Select a check-in date.";
    if (!form.checkOut) errs.checkOut = "Select a check-out date.";

    const checkInDate = toDateOnly(form.checkIn);
    const checkOutDate = toDateOnly(form.checkOut);
    if (checkInDate && checkOutDate && checkInDate >= checkOutDate) {
      errs.checkOut = "Check-out must be after check-in.";
    } else if (checkInDate && checkOutDate) {
      const conflict = unavailableRanges.some((r) =>
        rangesOverlap(checkInDate, checkOutDate, new Date(r.checkIn), new Date(r.checkOut))
      );
      if (conflict) errs.checkOut = "Those dates are already reserved. Please pick a different range.";
    }

    if (!form.guests || Number(form.guests) < 1) errs.guests = "At least 1 guest is required.";
    if (room && Number(form.guests) > room.capacity) errs.guests = `This room sleeps up to ${room.capacity} guests.`;
    return errs;
  }, [form, room, unavailableRanges]);

  const hasErrors = Object.keys(errors).length > 0;
  const showError = (field) => (touched[field] || submitAttempted) && errors[field];

  const markTouched = (field) => setTouched((t) => (t[field] ? t : { ...t, [field]: true }));

  // Booking duration is always expressed in Day(s) throughout the app (form,
  // summary, invoice, confirmation) rather than "Night(s)". A guest arriving
  // and leaving the very next calendar day is a 1-Day stay, two full days
  // apart is a 2-Day stay, and so on — this mirrors the same day-count the
  // backend uses for pricing and the invoice PDF's "DAYS" column, so the
  // number shown here always matches what's charged and invoiced.
  const days =
    form.checkIn && form.checkOut && !errors.checkOut
      ? Math.max(1, Math.ceil((new Date(form.checkOut) - new Date(form.checkIn)) / (1000 * 60 * 60 * 24)))
      : 0;
  const roomTotal = room && days ? Number(room.price) * days : 0;
  const selectedAmenities = amenities.filter((a) => selectedAmenityIds.includes(a.id));
  const amenitiesTotal = selectedAmenities.reduce((sum, a) => sum + Number(a.price), 0);
  const estimatedTotal = roomTotal + amenitiesTotal;

  const handleSubmit = guardSubmit(async (e) => {
    e.preventDefault();
    setApiError("");
    setSubmitAttempted(true);
    if (hasErrors) return;

    try {
      const { data } = await api.post("/bookings/public", {
        roomId,
        fullName: form.fullName.trim(),
        mobile: form.mobile.trim(),
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        guests: Number(form.guests),
        specialRequests: form.specialRequests.trim() || undefined,
        selectedAmenities: selectedAmenityIds,
      });
      setConfirmed(data.booking);
    } catch (err) {
      setApiError(err.response?.data?.error || "Could not complete your booking. Please try again.");
      // The room's live availability may have just changed (someone else
      // booked it a moment ago) — refresh the calendar so the guest
      // immediately sees which dates are now blocked instead of retrying
      // blind.
      loadCalendar();
    }
  });

  if (loading) return <Loader label="Loading booking details..." />;
  if (!room) return <div className="container" style={{ padding: "60px 0" }}><p>{apiError || "Room not found."}</p></div>;

  if (confirmed) {
    return (
      <div className="container" style={{ padding: "60px 0", maxWidth: 560 }}>
        <div className="card confirmation-card">
          <div className="confirmation-icon">✓</div>
          <h2>Booking Confirmed!</h2>
          <p style={{ color: "var(--muted)" }}>
            Thank you, {confirmed.guestName}. Your stay at KooraKotta is booked.
          </p>
          <div className="booking-id-pill">
            Booking ID: <strong>{confirmed.bookingCode}</strong>
          </div>
          <div className="confirmation-details">
            <div><span>Room</span><strong>{room.roomType} — #{room.roomNumber}</strong></div>
            <div><span>Check-in</span><strong>{new Date(confirmed.checkIn).toLocaleDateString()}</strong></div>
            <div><span>Check-out</span><strong>{new Date(confirmed.checkOut).toLocaleDateString()}</strong></div>
            <div>
              <span>Duration</span>
              <strong>
                {(() => {
                  const d = Math.max(
                    1,
                    Math.ceil((new Date(confirmed.checkOut) - new Date(confirmed.checkIn)) / (1000 * 60 * 60 * 24))
                  );
                  return `${d} ${d === 1 ? "Day" : "Days"}`;
                })()}
              </strong>
            </div>
            <div><span>Guests</span><strong>{confirmed.guestCount}</strong></div>
            {Array.isArray(confirmed.selectedAmenities) && confirmed.selectedAmenities.length > 0 && (
              <div>
                <span>Amenities</span>
                <strong>
                  {confirmed.selectedAmenities.map((a) => a.name).join(", ")}
                  {" "}({formatINR(confirmed.amenitiesTotal, { decimals: 2 })})
                </strong>
              </div>
            )}
            <div><span>Total</span><strong>{formatINR(confirmed.totalPrice, { decimals: 2 })}</strong></div>
          </div>
          <p style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
            We'll contact you at {confirmed.guestMobile} if we need anything else.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 10 }}>
            <a
              className="btn btn-outline"
              href={`${api.defaults.baseURL}/bookings/${confirmed.id}/invoice`}
              target="_blank"
              rel="noreferrer"
            >
              Download Invoice (PDF)
            </a>
            <Link to="/" className="btn btn-gold">Back to Rooms</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "50px 0" }}>
      <div className="grid grid-2 booking-grid">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Complete Your Booking</h2>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label>Full Name</label>
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                onBlur={() => markTouched("fullName")}
              />
              {showError("fullName") && <p className="error-text">{errors.fullName}</p>}
            </div>
            <div className="form-group">
              <label>Mobile Number</label>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="tel-national"
                maxLength={10}
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: sanitizeMobileInput(e.target.value) })}
                onKeyDown={(e) => {
                  // Belt-and-suspenders: block any non-digit keystrokes at
                  // the DOM level too (paste is still handled by onChange's
                  // sanitizer above).
                  const allowedKeys = ["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight", "Home", "End"];
                  if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) return;
                  if (!/^[0-9]$/.test(e.key)) e.preventDefault();
                }}
                onBlur={() => markTouched("mobile")}
                placeholder="10-digit mobile number"
              />
              {showError("mobile") && <p className="error-text">{errors.mobile}</p>}
            </div>
            <div className="form-group">
              <label>Check-in &amp; Check-out</label>
              <DateRangePicker
                checkIn={form.checkIn}
                checkOut={form.checkOut}
                onChange={(checkIn, checkOut) => {
                  setForm((f) => ({ ...f, checkIn, checkOut }));
                  markTouched("checkIn");
                  markTouched("checkOut");
                }}
                unavailableRanges={unavailableRanges}
              />
              {showError("checkIn") && <p className="error-text">{errors.checkIn}</p>}
              {showError("checkOut") && <p className="error-text">{errors.checkOut}</p>}
              {form.checkIn && form.checkOut && !errors.checkOut && (
                <div className="selected-dates-summary">
                  <span>Check-in <strong>{new Date(form.checkIn).toLocaleDateString()}</strong></span>
                  <span>Check-out <strong>{new Date(form.checkOut).toLocaleDateString()}</strong></span>
                </div>
              )}
            </div>
            {days > 0 && !errors.checkOut && (
              <p style={{ fontSize: "0.85rem", color: "var(--muted)", marginTop: -8 }}>
                {days} {days === 1 ? "Day" : "Days"} · Estimated total: <strong>{formatINR(estimatedTotal)}</strong>
              </p>
            )}
            <div className="form-group">
              <label>Number of Guests</label>
              <input
                type="number"
                min={1}
                max={room.capacity}
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: e.target.value })}
                onBlur={() => markTouched("guests")}
              />
              {showError("guests") && <p className="error-text">{errors.guests}</p>}
            </div>
            <div className="form-group">
              <label>Room Type</label>
              <input value={room.roomType} disabled />
            </div>
            <div className="form-group">
              <label>Special Requests <span style={{ color: "var(--muted)", fontWeight: 400 }}>(optional)</span></label>
              <textarea
                rows={3}
                value={form.specialRequests}
                onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
                placeholder="Late check-in, extra pillows, high floor..."
              />
            </div>

            {amenities.length > 0 && (
              <div className="form-group">
                <label>
                  Enhance Your Stay <span style={{ color: "var(--muted)", fontWeight: 400 }}>(optional add-ons)</span>
                </label>
                <AmenitiesSelector
                  amenities={amenities}
                  selectedIds={selectedAmenityIds}
                  onChange={setSelectedAmenityIds}
                />
              </div>
            )}

            {apiError && <p className="error-text">{apiError}</p>}
            <button className="btn btn-gold" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? "Booking..." : "Confirm Booking"}
            </button>
          </form>
        </div>

        <div className="card booking-summary">
          <img
            src={room.images?.[0] || "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800"}
            alt={room.roomType}
          />
          <h3>{room.roomType}</h3>
          <p style={{ color: "var(--muted)" }}>Room {room.roomNumber} · Floor {room.floor} · Sleeps {room.capacity}</p>
          <p>{room.description}</p>

          {days > 0 && !errors.checkOut ? (
            <div className="booking-summary-breakdown">
              <div className="booking-summary-row">
                <span>Room ({days} {days === 1 ? "Day" : "Days"})</span>
                <strong>{formatINR(roomTotal)}</strong>
              </div>
              {selectedAmenities.length > 0 && (
                <>
                  {selectedAmenities.map((a) => (
                    <div className="booking-summary-row booking-summary-row-amenity" key={a.id}>
                      <span>{a.name}</span>
                      <strong>{a.price > 0 ? formatINR(a.price) : "Free"}</strong>
                    </div>
                  ))}
                </>
              )}
              <div className="booking-summary-row booking-summary-total">
                <span>Estimated Total</span>
                <strong>{formatINR(estimatedTotal)}</strong>
              </div>
            </div>
          ) : (
            <div className="price" style={{ fontSize: "1.5rem" }}>
              {formatINR(room.price)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
