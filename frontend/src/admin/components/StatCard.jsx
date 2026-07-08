import React from "react";

export default function StatCard({ icon: Icon, label, value, accent = "navy", sub }) {
  return (
    <div className={`stat-card accent-${accent}`}>
      <div className="stat-card-icon">
        <Icon size={22} />
      </div>
      <div className="stat-card-body">
        <div className="stat-card-value">{value}</div>
        <div className="stat-card-label">{label}</div>
        {sub && <div className="stat-card-sub">{sub}</div>}
      </div>
    </div>
  );
}
