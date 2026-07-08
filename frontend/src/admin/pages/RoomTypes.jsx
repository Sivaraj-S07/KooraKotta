import React, { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Tags } from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import ConfirmDialog from "../components/ConfirmDialog";
import Spinner from "../components/Spinner";
import api from "../../api";
import { useToast } from "../context/ToastContext";
import { useSubmitGuard } from "../../hooks/useSubmitGuard";

const EMPTY_FORM = { name: "", description: "", isActive: true };

export default function RoomTypes() {
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, guardSave] = useSubmitGuard();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, guardDelete] = useSubmitGuard();
  const [togglingId, setTogglingId] = useState(null);

  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/room-types");
      setRoomTypes(data.roomTypes);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to load room types.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  }

  function openEdit(rt) {
    setEditing(rt);
    setForm({ name: rt.name, description: rt.description || "", isActive: rt.isActive });
    setFormError("");
    setModalOpen(true);
  }

  const handleSubmit = guardSave(async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError("Room type name is required.");
      return;
    }
    setFormError("");
    try {
      if (editing) {
        await api.put(`/admin/room-types/${editing.id}`, form);
        toast.success("Room type updated successfully.");
      } else {
        await api.post("/admin/room-types", form);
        toast.success("Room type created successfully.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(err.response?.data?.error || "Failed to save room type.");
    }
  });

  const handleToggleActive = async (rt) => {
    setTogglingId(rt.id);
    try {
      await api.post(`/admin/room-types/${rt.id}/status`, { isActive: !rt.isActive });
      setRoomTypes((prev) => prev.map((r) => (r.id === rt.id ? { ...r, isActive: !r.isActive } : r)));
      toast.success(`${rt.name} ${!rt.isActive ? "activated" : "deactivated"}.`);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = guardDelete(async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/room-types/${deleteTarget.id}`);
      toast.success("Room type deleted successfully.");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete room type.");
      setDeleteTarget(null);
    }
  });

  return (
    <AdminLayout title="Room Types">
      <div className="card">
        <div className="card-header">
          <h3>
            <Tags size={17} /> All Room Types
          </h3>
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={16} /> Add Room Type
          </button>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Rooms</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="empty-cell">
                    <Spinner size={24} />
                  </td>
                </tr>
              )}
              {!loading && roomTypes.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-cell">
                    No room types yet. Add your first one to get started.
                  </td>
                </tr>
              )}
              {!loading &&
                roomTypes.map((rt) => (
                  <tr key={rt.id}>
                    <td style={{ fontWeight: 600 }}>{rt.name}</td>
                    <td style={{ color: "var(--text-muted)", maxWidth: 320 }}>{rt.description || "—"}</td>
                    <td>{rt.roomCount ?? 0}</td>
                    <td>
                      <button
                        className={`toggle-switch ${rt.isActive ? "is-on" : ""}`}
                        onClick={() => handleToggleActive(rt)}
                        disabled={togglingId === rt.id}
                        title={rt.isActive ? "Deactivate" : "Activate"}
                        type="button"
                      >
                        <span className="toggle-switch-knob" />
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" title="Edit" onClick={() => openEdit(rt)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon-btn icon-btn-danger"
                          title="Delete"
                          onClick={() => setDeleteTarget(rt)}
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
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="card-header" style={{ margin: "-28px -28px 18px", padding: "20px 28px" }}>
              <h3>{editing ? "Edit Room Type" : "Add Room Type"}</h3>
            </div>
            <form onSubmit={handleSubmit}>
              {formError && <div className="form-alert">{formError}</div>}
              <div className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
                <label className="field">
                  <span className="field-label">Room Type Name</span>
                  <input
                    type="text"
                    placeholder="e.g. Deluxe Room"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    autoFocus
                  />
                </label>
                <label className="field">
                  <span className="field-label">Description</span>
                  <textarea
                    rows={3}
                    placeholder="Short description shown to guests…"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </label>
                <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <button
                    type="button"
                    className={`toggle-switch ${form.isActive ? "is-on" : ""}`}
                    onClick={() => setForm({ ...form, isActive: !form.isActive })}
                  >
                    <span className="toggle-switch-knob" />
                  </button>
                  <span className="field-label" style={{ margin: 0 }}>
                    {form.isActive ? "Active" : "Inactive"}
                  </span>
                </label>
              </div>
              <div className="modal-actions" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving…" : editing ? "Save Changes" : "Create Room Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this room type?"
        message={`This will permanently delete "${deleteTarget?.name || ""}". Rooms already using this type must be reassigned first.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
