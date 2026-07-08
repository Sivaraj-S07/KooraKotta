import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Search,
  SlidersHorizontal,
  Plus,
  Pencil,
  Trash2,
  ImagePlus,
  X,
  BedDouble,
} from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import Pagination from "../components/Pagination";
import ConfirmDialog from "../components/ConfirmDialog";
import Spinner from "../components/Spinner";
import api from "../../api";
import { useToast } from "../context/ToastContext";
import { useSubmitGuard, useKeyedSubmitGuard } from "../../hooks/useSubmitGuard";

// Mirrors backend/src/lib/roomTypePricing.js. The backend is the source of
// truth and re-enforces this on every create/update regardless of what's
// submitted — this copy only drives the Admin Panel's UI (auto-fill + lock
// the Price field for these five types, so admins see the correct price
// immediately instead of learning about the override after saving).
const FIXED_ROOM_TYPE_PRICING = {
  Standard: 1000,
  "Family Room": 1200,
  Deluxe: 1500,
  "Executive Suite": 1800,
  "Presidential Suite": 2000,
};

function fixedPriceFor(roomTypeName) {
  return Object.prototype.hasOwnProperty.call(FIXED_ROOM_TYPE_PRICING, roomTypeName)
    ? FIXED_ROOM_TYPE_PRICING[roomTypeName]
    : null;
}

const EMPTY_FORM = {
  roomNumber: "",
  roomTypeId: "",
  floor: 1,
  capacity: 2,
  price: "",
  description: "",
  amenities: [],
  images: [],
  status: "AVAILABLE",
};

function formatINR(n) {
  if (n == null) return "—";
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

export default function Rooms() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [roomTypes, setRoomTypes] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [amenityDraft, setAmenityDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, guardSave] = useSubmitGuard();

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, guardDelete] = useSubmitGuard();
  const [togglingIds, guardToggle] = useKeyedSubmitGuard();

  const toast = useToast();
  const debounceRef = useRef(null);
  const fileInputRef = useRef(null);

  const loadRoomTypes = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/room-types");
      setRoomTypes(data.roomTypes);
    } catch (err) {
      toast.error("Failed to load room types.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const { data } = await api.get("/admin/rooms", {
          params: {
            page,
            pageSize: pagination.pageSize,
            search: search || undefined,
            status: statusFilter || undefined,
            roomTypeId: typeFilter || undefined,
          },
        });
        setRows(data.data);
        setPagination(data.pagination);
      } catch (err) {
        toast.error(err.response?.data?.error || "Failed to load rooms.");
      } finally {
        setLoading(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [search, statusFilter, typeFilter, pagination.pageSize]
  );

  useEffect(() => {
    loadRoomTypes();
  }, [loadRoomTypes]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(1), 350);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, typeFilter]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setAmenityDraft("");
    setFormError("");
    setModalOpen(true);
  }

  function resolveRoomTypeIdForEdit(room) {
    // Prefer the hydrated relation object (most reliable — always in sync).
    if (room.roomTypeRef?.id) return room.roomTypeRef.id;
    // Then the raw foreign key, if the list endpoint didn't include the relation.
    if (room.roomTypeId) return room.roomTypeId;
    // Fallback for rooms saved before the Room Type relation existed: match
    // by the room's existing type label against the loaded Room Types list.
    const match = roomTypes.find((rt) => rt.name === room.roomType);
    return match?.id || "";
  }

  function openEdit(room) {
    setEditing(room);
    setForm({
      roomNumber: room.roomNumber,
      roomTypeId: resolveRoomTypeIdForEdit(room),
      floor: room.floor,
      capacity: room.capacity,
      price: fixedPriceFor(room.roomType) ?? room.price,
      description: room.description || "",
      amenities: room.amenities || [],
      images: room.images || [],
      status: room.status,
    });
    setAmenityDraft("");
    setFormError("");
    setModalOpen(true);
  }

  function addAmenity() {
    const v = amenityDraft.trim();
    if (!v) return;
    if (!form.amenities.includes(v)) {
      setForm((f) => ({ ...f, amenities: [...f.amenities, v] }));
    }
    setAmenityDraft("");
  }

  function removeAmenity(a) {
    setForm((f) => ({ ...f, amenities: f.amenities.filter((x) => x !== a) }));
  }

  function handleAmenityKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addAmenity();
    }
  }

  async function handleFileSelect(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("images", f));
      const { data } = await api.post("/admin/rooms/images", formData);
      setForm((f) => ({ ...f, images: [...f.images, ...data.urls] }));
      toast.success(`${data.urls.length} image(s) uploaded.`);
    } catch (err) {
      toast.error(err.response?.data?.error || "Image upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeImage(url) {
    setForm((f) => ({ ...f, images: f.images.filter((u) => u !== url) }));
  }

  const handleSubmit = guardSave(async (e) => {
    e.preventDefault();
    if (!form.roomNumber.trim()) return setFormError("Room number is required.");
    if (!form.roomTypeId) return setFormError("Please select a room type.");
    if (!form.floor || Number(form.floor) < 0) return setFormError("Floor is required.");
    if (!form.capacity || Number(form.capacity) < 1) return setFormError("Capacity must be at least 1.");
    if (!form.price || Number(form.price) <= 0) return setFormError("Price must be greater than 0.");
    setFormError("");

    const payload = {
      roomNumber: form.roomNumber.trim(),
      roomTypeId: form.roomTypeId,
      floor: Number(form.floor),
      capacity: Number(form.capacity),
      price: Number(form.price),
      description: form.description,
      amenities: form.amenities,
      images: form.images,
    };

    try {
      if (editing) {
        await api.put(`/admin/rooms/${editing.id}`, payload);
        if (form.status !== editing.status) {
          await api.post(`/admin/rooms/${editing.id}/status`, { status: form.status });
        }
        toast.success("Room updated successfully.");
      } else {
        const { data } = await api.post("/admin/rooms", payload);
        if (form.status !== "AVAILABLE") {
          await api.post(`/admin/rooms/${data.room.id}/status`, { status: form.status });
        }
        toast.success("Room created successfully.");
      }
      setModalOpen(false);
      load(pagination.page);
    } catch (err) {
      setFormError(err.response?.data?.error || "Failed to save room.");
    }
  });

  const handleDelete = guardDelete(async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/rooms/${deleteTarget.id}`);
      toast.success("Room deleted successfully.");
      setDeleteTarget(null);
      load(rows.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete room.");
    }
  });

  function handleToggleStatus(room) {
    const run = guardToggle(room.id, async () => {
      const nextStatus = room.status === "AVAILABLE" ? "UNAVAILABLE" : "AVAILABLE";
      try {
        await api.post(`/admin/rooms/${room.id}/status`, { status: nextStatus });
        setRows((prev) => prev.map((r) => (r.id === room.id ? { ...r, status: nextStatus } : r)));
        toast.success(`Room ${room.roomNumber} is now ${nextStatus === "AVAILABLE" ? "enabled" : "disabled"}.`);
      } catch (err) {
        toast.error(err.response?.data?.error || "Failed to update room status.");
      }
    });
    return () => run();
  }

  const selectedTypeName = roomTypes.find((rt) => rt.id === form.roomTypeId)?.name;
  const selectedTypeFixedPrice = fixedPriceFor(selectedTypeName);

  return (
    <AdminLayout title="Rooms">
      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search by room number, type, or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="toolbar-filters">
            <div className="select-wrap">
              <SlidersHorizontal size={15} />
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="">All Room Types</option>
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="select-wrap">
              <SlidersHorizontal size={15} />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="AVAILABLE">Enabled</option>
                <option value="UNAVAILABLE">Disabled</option>
              </select>
            </div>

            <button className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={16} /> Add Room
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Type</th>
                <th>Floor</th>
                <th>Capacity</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    <Spinner size={24} />
                  </td>
                </tr>
              )}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-cell">
                    No rooms found. Try adjusting your search or filters.
                  </td>
                </tr>
              )}
              {!loading &&
                rows.map((room) => (
                  <tr key={room.id}>
                    <td>
                      <div className="table-cell-media">
                        {room.images?.[0] ? (
                          <img src={room.images[0]} alt="" className="table-thumb" />
                        ) : (
                          <div className="table-thumb" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <BedDouble size={18} style={{ color: "var(--text-faint)" }} />
                          </div>
                        )}
                        <span style={{ fontWeight: 600 }}>{room.roomNumber}</span>
                      </div>
                    </td>
                    <td>
                      <span className="room-type-pill">{room.roomType}</span>
                    </td>
                    <td>{room.floor}</td>
                    <td>{room.capacity}</td>
                    <td>{formatINR(room.price)}</td>
                    <td>
                      <button
                        className={`toggle-switch ${room.status === "AVAILABLE" ? "is-on" : ""}`}
                        onClick={handleToggleStatus(room)}
                        disabled={togglingIds.has(room.id)}
                        title={room.status === "AVAILABLE" ? "Disable room" : "Enable room"}
                        type="button"
                      >
                        <span className="toggle-switch-knob" />
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" title="Edit" onClick={() => openEdit(room)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon-btn icon-btn-danger"
                          title="Delete"
                          onClick={() => setDeleteTarget(room)}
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

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-panel modal-panel-lg" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3>{editing ? "Edit Room" : "Add Room"}</h3>
            </div>
            <form onSubmit={handleSubmit}>
              {formError && <div className="form-alert">{formError}</div>}

              <div className="form-grid">
                <label className="field">
                  <span className="field-label">Room Number</span>
                  <input
                    type="text"
                    placeholder="e.g. 101"
                    value={form.roomNumber}
                    onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                    required
                  />
                </label>

                <label className="field">
                  <span className="field-label">Room Type</span>
                  <select
                    value={form.roomTypeId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const nextName = roomTypes.find((rt) => rt.id === nextId)?.name;
                      const fixed = fixedPriceFor(nextName);
                      setForm((f) => ({
                        ...f,
                        roomTypeId: nextId,
                        price: fixed != null ? fixed : f.price,
                      }));
                    }}
                    required
                  >
                    <option value="">Select a room type…</option>
                    {roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id} disabled={!rt.isActive && form.roomTypeId !== rt.id}>
                        {rt.name}
                        {!rt.isActive ? " (inactive)" : ""}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span className="field-label">Floor</span>
                  <input
                    type="number"
                    min={0}
                    value={form.floor}
                    onChange={(e) => setForm({ ...form, floor: e.target.value })}
                    required
                  />
                </label>

                <label className="field">
                  <span className="field-label">Capacity (Guests)</span>
                  <input
                    type="number"
                    min={1}
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                    required
                  />
                </label>

                <label className="field">
                  <span className="field-label">Price per Day (₹)</span>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    readOnly={selectedTypeFixedPrice != null}
                    disabled={selectedTypeFixedPrice != null}
                    required
                  />
                  {selectedTypeFixedPrice != null && (
                    <span className="field-hint">
                      Price is fixed at {formatINR(selectedTypeFixedPrice)} for this room type.
                    </span>
                  )}
                </label>

                <label className="field">
                  <span className="field-label">Status</span>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="AVAILABLE">Enabled (Available)</option>
                    <option value="UNAVAILABLE">Disabled (Unavailable)</option>
                  </select>
                </label>

                <label className="field field-span-2">
                  <span className="field-label">Description</span>
                  <textarea
                    rows={3}
                    placeholder="Describe the room…"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </label>

                <label className="field field-span-2">
                  <span className="field-label">Amenities / Features</span>
                  <div className="chip-input">
                    {form.amenities.map((a) => (
                      <span key={a} className="chip">
                        {a}
                        <button type="button" className="chip-remove" onClick={() => removeAmenity(a)}>
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    <input
                      type="text"
                      placeholder="Type an amenity and press Enter…"
                      value={amenityDraft}
                      onChange={(e) => setAmenityDraft(e.target.value)}
                      onKeyDown={handleAmenityKeyDown}
                      onBlur={addAmenity}
                    />
                  </div>
                  <span className="field-hint">e.g. Free WiFi, Mini Bar, Sea View — press Enter after each one</span>
                </label>

                <label className="field field-span-2">
                  <span className="field-label">Room Images</span>
                  <div className="image-upload-zone" onClick={() => fileInputRef.current?.click()}>
                    <ImagePlus size={22} style={{ marginBottom: 6 }} />
                    <div>{uploading ? "Uploading…" : "Click to upload one or more images"}</div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileSelect}
                      disabled={uploading}
                    />
                  </div>
                  {form.images.length > 0 && (
                    <div className="image-preview-grid">
                      {form.images.map((url) => (
                        <div key={url} className="image-preview-thumb">
                          <img src={url} alt="" />
                          <button type="button" className="image-remove-btn" onClick={() => removeImage(url)}>
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </label>
              </div>

              <div className="modal-actions" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                  {saving ? "Saving…" : editing ? "Save Changes" : "Create Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this room?"
        message={`This will permanently delete room ${deleteTarget?.roomNumber || ""} from the database. This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
