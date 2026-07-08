import React from "react";
import { Check, ImageOff } from "lucide-react";
import { formatINR } from "../utils/currency";

/**
 * Presentational grid of selectable amenity cards. The amenities catalogue
 * (fetched once by the parent) is the same for every room — guests pick any
 * of them here and the parent recomputes the booking total/invoice live.
 */
export default function AmenitiesSelector({ amenities, selectedIds, onChange }) {
  if (!amenities || amenities.length === 0) return null;

  function toggle(id) {
    const isSelected = selectedIds.includes(id);
    const next = isSelected ? selectedIds.filter((x) => x !== id) : [...selectedIds, id];
    onChange(next);
  }

  return (
    <div className="amenities-selector">
      <div className="amenities-selector-grid">
        {amenities.map((a) => {
          const isSelected = selectedIds.includes(a.id);
          return (
            <button
              type="button"
              key={a.id}
              className={`amenity-card ${isSelected ? "is-selected" : ""}`}
              onClick={() => toggle(a.id)}
              aria-pressed={isSelected}
            >
              <div className="amenity-card-image-wrap">
                {a.imageUrl ? (
                  <img src={a.imageUrl} alt={a.name} className="amenity-card-image" loading="lazy" />
                ) : (
                  <div className="amenity-card-image amenity-card-image-fallback">
                    <ImageOff size={18} />
                  </div>
                )}
                <span className={`amenity-card-check ${isSelected ? "is-on" : ""}`}>
                  <Check size={13} strokeWidth={3} />
                </span>
              </div>
              <div className="amenity-card-body">
                <div className="amenity-card-top">
                  <span className="amenity-card-name">{a.name}</span>
                  <span className="amenity-card-price">{a.price > 0 ? `+${formatINR(a.price)}` : "Free"}</span>
                </div>
                {a.description && <p className="amenity-card-desc">{a.description}</p>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
