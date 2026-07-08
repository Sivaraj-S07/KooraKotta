import React from "react";

const STATUS_STYLES = {
  LOCKED: { label: "Locked", cls: "badge-amber" },
  CONFIRMED: { label: "Confirmed", cls: "badge-green" },
  CHECKED_IN: { label: "Checked In", cls: "badge-green" },
  CHECKED_OUT: { label: "Checked Out", cls: "badge-red" },
  CANCELLED: { label: "Cancelled", cls: "badge-red" },
  EXPIRED: { label: "Expired", cls: "badge-slate" },
};

export default function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || { label: status, cls: "badge-slate" };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}
