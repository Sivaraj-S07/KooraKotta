import React from "react";

export default function StatusBadge({ status }) {
  const labels = {
    AVAILABLE: "Available",
    UNAVAILABLE: "Unavailable",
  };
  return <span className={`badge badge-${status}`}>{labels[status] || status}</span>;
}
