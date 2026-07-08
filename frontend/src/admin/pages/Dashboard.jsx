import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  CalendarCheck,
  Map,
  Activity,
  TrendingUp,
  XCircle,
  IndianRupee,
  ArrowUpRight,
} from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import api from "../../api";
import { useToast } from "../context/ToastContext";

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(n) {
  if (n === null || n === undefined) return "—";
  return `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/enquiries/stats");
      setStats(data);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const maxTrend = stats ? Math.max(1, ...stats.trend.map((t) => t.count)) : 1;

  return (
    <AdminLayout title="Dashboard Overview">
      {loading || !stats ? (
        <div className="page-loader">
          <Spinner size={30} />
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <StatCard icon={ClipboardList} label="Total Bookings" value={stats.totalEnquiries} accent="navy" />
            <StatCard icon={CalendarCheck} label="Today's Bookings" value={stats.todayEnquiries} accent="gold" />
            <StatCard icon={Map} label="Total Trips (Rooms)" value={stats.totalTrips} accent="blue" />
            <StatCard icon={Activity} label="Active Bookings" value={stats.activeEnquiries} accent="green" />
            <StatCard icon={XCircle} label="Cancelled" value={stats.cancelledEnquiries} accent="red" />
            <StatCard
              icon={IndianRupee}
              label="Confirmed Revenue"
              value={formatCurrency(stats.totalRevenue)}
              accent="navy"
            />
          </div>

          <div className="dash-grid">
            <div className="card">
              <div className="card-header">
                <h3>
                  <TrendingUp size={17} /> Bookings — Last 7 Days
                </h3>
              </div>
              <div className="trend-chart">
                {stats.trend.map((t) => (
                  <div className="trend-bar-col" key={t.date}>
                    <div className="trend-bar-track">
                      <div
                        className="trend-bar"
                        style={{ height: `${(t.count / maxTrend) * 100}%` }}
                        title={`${t.count} on ${t.date}`}
                      />
                    </div>
                    <span className="trend-bar-label">
                      {new Date(t.date).toLocaleDateString(undefined, { weekday: "short" })}
                    </span>
                    <span className="trend-bar-count">{t.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>Quick Statistics</h3>
              </div>
              <ul className="quick-stats-list">
                <li>
                  <span>Confirmation rate</span>
                  <strong>
                    {stats.totalEnquiries
                      ? Math.round(
                          ((stats.totalEnquiries - stats.cancelledEnquiries) / stats.totalEnquiries) * 100
                        )
                      : 0}
                    %
                  </strong>
                </li>
                <li>
                  <span>Cancellation rate</span>
                  <strong>
                    {stats.totalEnquiries
                      ? Math.round((stats.cancelledEnquiries / stats.totalEnquiries) * 100)
                      : 0}
                    %
                  </strong>
                </li>
                <li>
                  <span>Avg. bookings / day (7d)</span>
                  <strong>
                    {(stats.trend.reduce((a, t) => a + t.count, 0) / 7).toFixed(1)}
                  </strong>
                </li>
                <li>
                  <span>Total trip inventory</span>
                  <strong>{stats.totalTrips}</strong>
                </li>
              </ul>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Recent Activities</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate("/admin/bookings")}>
                View all <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Full Name</th>
                    <th>Destination</th>
                    <th>Travel Date</th>
                    <th>People</th>
                    <th>Status</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentActivities.length === 0 && (
                    <tr>
                      <td colSpan={7} className="empty-cell">
                        No bookings yet.
                      </td>
                    </tr>
                  )}
                  {stats.recentActivities.map((row) => (
                    <tr key={row.id} className="clickable-row" onClick={() => navigate(`/admin/bookings/${row.id}`)}>
                      <td style={{ fontFamily: "monospace", fontSize: "0.82rem" }}>{row.bookingCode || "—"}</td>
                      <td>{row.fullName}</td>
                      <td>{row.destination}</td>
                      <td>{new Date(row.travelDate).toLocaleDateString()}</td>
                      <td>{row.numberOfPeople ?? "—"}</td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                      <td>{formatDate(row.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
