import React from "react";
import { useNavigate } from "react-router-dom";
import { BedDouble, Crown, Sparkles, Users, Gem } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { formatINR } from "../utils/currency";

const AMENITIES_BY_TYPE = {
  Standard: ["Free WiFi", "AC"],
  Deluxe: ["Free WiFi", "AC", "Mini Bar"],
  "Executive Suite": ["Free WiFi", "AC", "Mini Bar", "City View"],
  "Family Room": ["Free WiFi", "AC", "Extra Beds"],
  "Presidential Suite": ["Free WiFi", "AC", "Mini Bar", "Butler Service", "City View"],
};

// Elegant, luxury-hotel-appropriate icon per room type
const ICON_BY_TYPE = {
  Standard: BedDouble,
  Deluxe: Sparkles,
  "Executive Suite": Gem,
  "Family Room": Users,
  "Presidential Suite": Crown,
};

export default function RoomCard({ room }) {
  const navigate = useNavigate();
  const image = room.images?.[0] || "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800";
  const amenities =
    room.amenities && room.amenities.length > 0
      ? room.amenities
      : AMENITIES_BY_TYPE[room.roomType] || ["Free WiFi", "AC"];
  const bookable = room.status === "AVAILABLE";
  const RoomIcon = ICON_BY_TYPE[room.roomType] || BedDouble;

  return (
    <div className="card room-card premium-room-card">
      <div className="room-card-image" onClick={() => navigate(`/rooms/${room.id}`)}>
        <img src={image} alt={room.roomType} />
        <div className="room-card-status"><StatusBadge status={room.status} /></div>
      </div>

      <div className="room-card-body">
        <h3 onClick={() => navigate(`/rooms/${room.id}`)} className="room-card-title">
          <span className="room-card-icon" aria-hidden="true">
            <RoomIcon size={18} strokeWidth={2} />
          </span>
          {room.roomType}
        </h3>
        <p className="room-card-meta">
          Room {room.roomNumber} · Floor {room.floor} · Sleeps {room.capacity}
        </p>

        <div className="room-card-amenities">
          {amenities.map((a) => (
            <span key={a} className="amenity-pill">{a}</span>
          ))}
        </div>

        <div className="room-card-footer">
          <div className="price">
            {formatINR(room.price)}
          </div>
          <button
            className="btn btn-gold btn-book-now"
            disabled={!bookable}
            onClick={() => bookable && navigate(`/booking/${room.id}`)}
          >
            {bookable ? "Book Now" : "Unavailable"}
          </button>
        </div>
      </div>
    </div>
  );
}
