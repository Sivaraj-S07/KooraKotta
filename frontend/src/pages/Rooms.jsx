import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import api from "../api";
import RoomCard from "../components/RoomCard";
import { Loader } from "../components/Common";
import { useSocket } from "../context/SocketContext";

const ROOM_TYPES = ["Standard", "Deluxe", "Executive Suite", "Family Room", "Presidential Suite"];
const BASE_CAPACITIES = [1, 2, 3, 4];

const TABS = [
  { key: "all", label: "All Rooms" },
  { key: "available", label: "Available" },
  { key: "unavailable", label: "Unavailable" },
];

function CapacityFilter({ value, onChange, extraCapacities }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const wrapperRef = React.useRef(null);
  const selected = value ? Number(value) : null;
  const isMoreValue = selected != null && selected > 4;

  useEffect(() => {
    if (!moreOpen) return;
    const onClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setMoreOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [moreOpen]);

  return (
    <div className="capacity-filter">
      <button
        type="button"
        className={`capacity-pill${selected === null ? " active" : ""}`}
        onClick={() => {
          onChange("");
          setMoreOpen(false);
        }}
      >
        Any
      </button>
      {BASE_CAPACITIES.map((n) => (
        <button
          key={n}
          type="button"
          className={`capacity-pill${selected === n ? " active" : ""}`}
          onClick={() => {
            onChange(String(n));
            setMoreOpen(false);
          }}
        >
          {n} {n === 1 ? "Guest" : "Guests"}
        </button>
      ))}

      <div className="capacity-more" ref={wrapperRef}>
        <button
          type="button"
          className={`capacity-pill capacity-more-trigger${isMoreValue ? " active" : ""}`}
          onClick={() => setMoreOpen((o) => !o)}
          aria-expanded={moreOpen}
        >
          {isMoreValue ? `${selected} Guests` : "More"}
          <ChevronDown size={14} strokeWidth={2.25} className={moreOpen ? "capacity-more-chevron open" : "capacity-more-chevron"} />
        </button>
        {moreOpen && (
          <div className="capacity-more-dropdown">
            {extraCapacities.length === 0 ? (
              <p className="capacity-more-empty">No larger cottages right now.</p>
            ) : (
              extraCapacities.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`capacity-more-option${selected === n ? " active" : ""}`}
                  onClick={() => {
                    onChange(String(n));
                    setMoreOpen(false);
                  }}
                >
                  {n} Guests
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ type: "", capacity: "", maxPrice: "" });
  const [tab, setTab] = useState("all");
  const [extraCapacities, setExtraCapacities] = useState([]);
  const { roomUpdates } = useSocket();

  // Fetch the full unfiltered room list once, purely to learn which exact
  // guest capacities beyond 4 actually exist, so the "More" list only ever
  // shows real, bookable options. This never touches the filtered /rooms
  // query below or the booking flow.
  useEffect(() => {
    api
      .get("/rooms")
      .then(({ data }) => {
        const caps = Array.from(new Set((data.rooms || []).map((r) => r.capacity).filter((c) => c > 4)));
        caps.sort((a, b) => a - b);
        setExtraCapacities(caps);
      })
      .catch(() => setExtraCapacities([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {};
    if (filters.type) params.type = filters.type;
    if (filters.capacity) params.capacity = filters.capacity;
    if (filters.maxPrice) params.maxPrice = filters.maxPrice;

    api
      .get("/rooms", { params })
      .then(({ data }) => active && setRooms(data.rooms))
      .catch(() => active && setRooms([]))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [filters]);

  // Merge in live Socket.IO status updates without refetching
  const liveRooms = useMemo(
    () => rooms.map((r) => (roomUpdates[r.id] ? { ...r, status: roomUpdates[r.id].status } : r)),
    [rooms, roomUpdates]
  );

  // Availability tab is applied client-side on top of the existing filters,
  // so it never touches the underlying /rooms query or booking flow.
  const visibleRooms = useMemo(() => {
    if (tab === "available") return liveRooms.filter((r) => r.status === "AVAILABLE");
    if (tab === "unavailable") return liveRooms.filter((r) => r.status === "UNAVAILABLE");
    return liveRooms;
  }, [liveRooms, tab]);

  const availableCount = useMemo(() => liveRooms.filter((r) => r.status === "AVAILABLE").length, [liveRooms]);
  const unavailableCount = useMemo(() => liveRooms.filter((r) => r.status === "UNAVAILABLE").length, [liveRooms]);

  return (
    <>
      <section
        className="page-banner"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1592928038511-20202bdad1fd?auto=format&fit=crop&w=1800&q=80)",
        }}
      >
        <div className="page-banner-overlay" />
        <div className="container page-banner-content">
          <span className="hero-eyebrow">Cottages &amp; Booking</span>
          <h1>Find the Cottage That Feels Like Home</h1>
          <p>Live availability, transparent pricing, and booking that takes seconds.</p>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 40, paddingBottom: 70 }}>
        <div className="section-heading">
          <h2>Our Cottages</h2>
          <p>Browse live availability across KooraKotta.</p>
        </div>

        <div className="availability-tabs" role="tablist" aria-label="Filter rooms by availability">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              className={`availability-tab${tab === t.key ? " active" : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              <span className="availability-tab-count">
                {t.key === "all"
                  ? liveRooms.length
                  : t.key === "available"
                  ? availableCount
                  : unavailableCount}
              </span>
            </button>
          ))}
        </div>

        <div className="filters premium-filters">
          <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
            <option value="">All room types</option>
            {ROOM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <CapacityFilter
            value={filters.capacity}
            onChange={(capacity) => setFilters({ ...filters, capacity })}
            extraCapacities={extraCapacities}
          />
          <input
            type="number"
            placeholder="Max price"
            value={filters.maxPrice}
            onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
          />
        </div>

        {loading ? (
          <Loader label="Loading rooms..." />
        ) : visibleRooms.length === 0 ? (
          <p className="room-grid-fade" key={tab}>
            No rooms match this view right now.
          </p>
        ) : (
          <div className="grid grid-rooms room-grid-fade" key={tab}>
            {visibleRooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
