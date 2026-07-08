import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Sparkles, ImageOff } from "lucide-react";
import api from "../api";
import StatusBadge from "../components/StatusBadge";
import { Loader } from "../components/Common";
import { formatINR } from "../utils/currency";
import { useSocket } from "../context/SocketContext";

export default function RoomDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { roomUpdates } = useSocket();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [amenities, setAmenities] = useState([]);

  const fetchRoom = useCallback(() => {
    setLoading(true);
    api
      .get(`/rooms/${id}`)
      .then(({ data }) => setRoom(data.room))
      .catch(() => setError("Room not found"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  // Every amenity in the catalogue applies to every room, so this is a
  // one-time fetch independent of which room is being viewed.
  useEffect(() => {
    api
      .get("/amenities")
      .then(({ data }) => setAmenities(data.amenities || []))
      .catch(() => setAmenities([]));
  }, []);

  // Live status sync: if this room's status changes elsewhere, reflect it instantly
  useEffect(() => {
    if (room && roomUpdates[room.id]) {
      setRoom((r) => ({ ...r, status: roomUpdates[room.id].status }));
    }
  }, [roomUpdates, room?.id]);

  // Room amenities are stored as plain name strings; look each one up in the
  // full amenities catalogue (by name, case-insensitive) so we can show its
  // image alongside the name here.
  const amenityByName = useMemo(() => {
    const map = new Map();
    amenities.forEach((a) => map.set(a.name.trim().toLowerCase(), a));
    return map;
  }, [amenities]);

  if (loading) return <Loader label="Loading room..." />;
  if (!room) return <div className="container"><p>{error || "Room not found."}</p></div>;

  const bookable = room.status === "AVAILABLE";

  return (
    <div className="container" style={{ paddingTop: 30, paddingBottom: 50 }}>
      <div className="grid grid-2">
        <div>
          <img
            src={room.images?.[0] || "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800"}
            alt={room.roomType}
            style={{ width: "100%", borderRadius: 14, height: 380, objectFit: "cover" }}
          />
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 10, gap: 10 }}>
            {(room.images || []).slice(1).map((img, i) => (
              <img key={i} src={img} alt="" style={{ width: "100%", height: 130, objectFit: "cover", borderRadius: 10 }} />
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h2 style={{ margin: 0 }}>{room.roomType}</h2>
              <p style={{ color: "var(--muted)" }}>
                Room {room.roomNumber} · Floor {room.floor} · Sleeps {room.capacity}
              </p>
            </div>
            <StatusBadge status={room.status} />
          </div>

          <p>{room.description}</p>

          {room.amenities?.length > 0 && (
            <div className="room-card-amenities" style={{ margin: "0 0 16px" }}>
              {room.amenities.map((a) => {
                const matched = amenityByName.get(a.trim().toLowerCase());
                return (
                  <span key={a} className="amenity-pill amenity-pill-with-image">
                    {matched?.imageUrl ? (
                      <img src={matched.imageUrl} alt="" className="amenity-pill-icon" loading="lazy" />
                    ) : (
                      <span className="amenity-pill-icon amenity-pill-icon-fallback">
                        <Sparkles size={11} />
                      </span>
                    )}
                    {a}
                  </span>
                );
              })}
            </div>
          )}

          <div className="price" style={{ fontSize: "1.6rem", margin: "16px 0" }}>
            {formatINR(room.price)}
          </div>

          <button
            className="btn btn-gold"
            style={{ width: "100%" }}
            disabled={!bookable}
            onClick={() => navigate(`/booking/${room.id}`)}
          >
            {bookable ? "Book Now" : "Not Available"}
          </button>
        </div>
      </div>

      {amenities.length > 0 && (
        <div className="room-detail-amenities" style={{ marginTop: 40 }}>
          <h3 style={{ marginBottom: 6 }}>Available Amenities</h3>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            Add any of these to your stay when you book — pick them on the next step.
          </p>
          <div className="amenities-selector-grid amenities-preview-grid">
            {amenities.map((a) => (
              <div className="amenity-card amenity-card-preview" key={a.id}>
                <div className="amenity-card-image-wrap">
                  {a.imageUrl ? (
                    <img src={a.imageUrl} alt={a.name} className="amenity-card-image" loading="lazy" />
                  ) : (
                    <div className="amenity-card-image amenity-card-image-fallback">
                      <ImageOff size={18} />
                    </div>
                  )}
                </div>
                <div className="amenity-card-body">
                  <div className="amenity-card-top">
                    <span className="amenity-card-name">{a.name}</span>
                    <span className="amenity-card-price">{a.price > 0 ? `+${formatINR(a.price)}` : "Free"}</span>
                  </div>
                  {a.description && <p className="amenity-card-desc">{a.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
