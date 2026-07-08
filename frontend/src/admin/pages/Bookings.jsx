import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, SlidersHorizontal, Download, Eye, Trash2, ArrowUpDown } from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import StatusBadge from "../components/StatusBadge";
import Pagination from "../components/Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import Spinner from "../components/Spinner";
import api from "../../api";
import { useToast } from "../context/ToastContext";
import { useSubmitGuard, useKeyedSubmitGuard } from "../../hooks/useSubmitGuard";

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "LOCKED", label: "Locked" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CHECKED_IN", label: "Checked In" },
  { value: "CHECKED_OUT", label: "Checked Out" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];

const SORT_OPTIONS = [
  { value: "createdAt", label: "Submission Date" },
  { value: "checkIn", label: "Travel Date" },
  { value: "guestName", label: "Full Name" },
  { value: "totalPrice", label: "Budget" },
  { value: "status", label: "Status" },
];

export default function Bookings() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, guardDelete] = useSubmitGuard();
  const [exportPending, guardExport] = useKeyedSubmitGuard();

  const navigate = useNavigate();
  const toast = useToast();
  const debounceRef = useRef(null);

  const load = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const { data } = await api.get("/admin/enquiries", {
          params: {
            page,
            pageSize: pagination.pageSize,
            search: search || undefined,
            status: status || undefined,
            sortBy,
            sortOrder,
          },
        });
        setRows(data.data);
        setPagination(data.pagination);
      } catch (err) {
        toast.error(err.response?.data?.error || "Failed to load bookings.");
      } finally {
        setLoading(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [search, status, sortBy, sortOrder, pagination.pageSize]
  );

  // Debounced search / instant filter changes
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(1), 350);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, sortBy, sortOrder]);

  function toggleSort(field) {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  }

  const handleDelete = guardDelete(async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/enquiries/${deleteTarget.id}`);
      toast.success("Booking deleted successfully.");
      setDeleteTarget(null);
      load(rows.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete booking.");
    }
  });

  const handleExport = (format) =>
    guardExport(format, async () => {
      try {
        const res = await api.get("/admin/enquiries/export", {
          params: { format, search: search || undefined, status: status || undefined },
          responseType: "blob",
        });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `koorakotta-bookings.${format}`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        toast.success(`Exported as ${format.toUpperCase()}.`);
      } catch (err) {
        toast.error("Export failed. Please try again.");
      }
    })();

  return (
    <AdminLayout title="Bookings">
      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search by name, mobile, room, or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="toolbar-filters">
            <div className="select-wrap">
              <SlidersHorizontal size={15} />
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="select-wrap">
              <ArrowUpDown size={15} />
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              className="btn btn-outline btn-sm"
              onClick={() => setSortOrder((o) => (o === "asc" ? "desc" : "asc"))}
              title="Toggle sort direction"
            >
              {sortOrder === "asc" ? "Asc" : "Desc"}
            </button>

            <button className="btn btn-outline btn-sm" onClick={() => handleExport("csv")} disabled={exportPending.has("csv")}>
              <Download size={15} /> CSV
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => handleExport("xlsx")} disabled={exportPending.has("xlsx")}>
              <Download size={15} /> Excel
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th onClick={() => toggleSort("guestName")} className="sortable">
                  Full Name
                </th>
                <th>Mobile</th>
                <th>Destination / Room</th>
                <th onClick={() => toggleSort("checkIn")} className="sortable">
                  Travel Date
                </th>
                <th>People</th>
                <th onClick={() => toggleSort("totalPrice")} className="sortable">
                  Budget
                </th>
                <th onClick={() => toggleSort("status")} className="sortable">
                  Status
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={9} className="empty-cell">
                    <Spinner size={24} />
                  </td>
                </tr>
              )}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="empty-cell">
                    No bookings found. Try adjusting your search or filters.
                  </td>
                </tr>
              )}
              {!loading &&
                rows.map((row) => (
                  <tr key={row.id}>
                    <td style={{ fontFamily: "monospace", fontSize: "0.82rem" }}>{row.bookingCode || "—"}</td>
                    <td>{row.fullName}</td>
                    <td>{row.mobile || "—"}</td>
                    <td>
                      {row.destination}
                      {row.roomNumber && (
                        <span
                          className={`room-pill ${
                            row.status === "CHECKED_IN"
                              ? "room-pill-checked-in"
                              : row.status === "CHECKED_OUT"
                              ? "room-pill-checked-out"
                              : ""
                          }`}
                          style={{ marginLeft: 8 }}
                          title={`Room ${row.roomNumber}`}
                        >
                          {row.roomNumber}
                        </span>
                      )}
                    </td>
                    <td>{new Date(row.travelDate).toLocaleDateString()}</td>
                    <td>{row.numberOfPeople ?? "—"}</td>
                    <td>{row.budget != null ? `₹${row.budget.toLocaleString("en-IN")}` : "—"}</td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-btn"
                          title="View / Edit"
                          onClick={() => navigate(`/admin/bookings/${row.id}`)}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="icon-btn icon-btn-danger"
                          title="Delete"
                          onClick={() => setDeleteTarget(row)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          pageSize={pagination.pageSize}
          onPageChange={(p) => load(p)}
        />
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this booking?"
        message={`This will permanently delete the booking from ${deleteTarget?.fullName || ""}. This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
