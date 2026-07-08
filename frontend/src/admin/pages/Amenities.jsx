import React, { useEffect, useState, useCallback, useRef } from "react";
import { Plus, Pencil, Trash2, Sparkles, ImagePlus, X } from "lucide-react";
import AdminLayout from "../components/AdminLayout";
import ConfirmDialog from "../components/ConfirmDialog";
import Spinner from "../components/Spinner";
import api from "../../api";
import { useToast } from "../context/ToastContext";
import { useSubmitGuard, useKeyedSubmitGuard } from "../../hooks/useSubmitGuard";

const EMPTY_FORM = { name: "", description: "", price: "", imageUrl: "", isActive: true };

function formatINR(n) {
  const value = Number(n) || 0;
  if (value === 0) return "Free";
  return `₹${value.toLocaleString("en-IN")}`;
}

export default function Amenities() {
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, guardSave] = useSubmitGuard();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, guardDelete] = useSubmitGuard();
  const [togglingIds, guardToggle] = useKeyedSubmitGuard();

  const toast = useToast();
  const fileInputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/amenities");
      setAmenities(data.amenities);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to load amenities.");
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

  function openEdit(a) {
    setEditing(a);
    setForm({
      name: a.name,
      description: a.description || "",
      price: String(a.price ?? ""),
      imageUrl: a.imageUrl || "",
      isActive: a.isActive,
    });
    setFormError("");
    setModalOpen(true);
  }

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post("/admin/amenities/image", formData);
      setForm((f) => ({ ...f, imageUrl: data.url }));
      toast.success("Image uploaded.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Image upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeImage() {
    setForm((f) => ({ ...f, imageUrl: "" }));
  }

  const handleSubmit = guardSave(async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError("Amenity name is required.");
      return;
    }
    if (form.price !== "" && Number(form.price) < 0) {
      setFormError("Price cannot be negative.");
      return;
    }
    setFormError("");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl,
      price: form.price === "" ? 0 : Number(form.price),
      isActive: form.isActive,
    };

    try {
      if (editing) {
        await api.put(`/admin/amenities/${editing.id}`, payload);
        toast.success("Amenity updated successfully.");
      } else {
        await api.post("/admin/amenities", payload);
        toast.success("Amenity created successfully.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(err.response?.data?.error || "Failed to save amenity.");
    }
  });

  function handleToggleActive(a) {
    const run = guardToggle(a.id, async () => {
      try {
        await api.post(`/admin/amenities/${a.id}/status`, { isActive: !a.isActive });
        setAmenities((prev) => prev.map((x) => (x.id === a.id ? { ...x, isActive: !x.isActive } : x)));
        toast.success(`${a.name} ${!a.isActive ? "activated" : "deactivated"}.`);
      } catch (err) {
        toast.error(err.response?.data?.error || "Failed to update status.");
      }
    });
    run();
  }

  const handleDelete = guardDelete(async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/amenities/${deleteTarget.id}`);
      toast.success("Amenity deleted successfully.");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete amenity.");
      setDeleteTarget(null);
    }
  });

  return (
    <AdminLayout title="Amenities">
      <div className="card">
        <div className="card-header">
          <h3>
            <Sparkles size={17} /> All Amenities
          </h3>
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={16} /> Add Amenity
          </button>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Description</th>
                <th>Cost</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    <Spinner size={24} />
                  </td>
                </tr>
              )}
              {!loading && amenities.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    No amenities yet. Add your first one to get started.
                  </td>
                </tr>
              )}
              {!loading &&
                amenities.map((a) => (
                  <tr key={a.id}>
                    <td>
                      {a.imageUrl ? (
                        <img src={a.imageUrl} alt="" className="table-thumb" />
                      ) : (
                        <div className="table-thumb table-thumb-empty">
                          <Sparkles size={16} />
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600 }}>{a.name}</td>
                    <td style={{ color: "var(--text-muted)", maxWidth: 280 }}>{a.description || "—"}</td>
                    <td style={{ fontWeight: 600 }}>{formatINR(a.price)}</td>
                    <td>
                      <button
                        className={`toggle-switch ${a.isActive ? "is-on" : ""}`}
                        onClick={() => handleToggleActive(a)}
                        disabled={togglingIds.has(a.id)}
                        title={a.isActive ? "Deactivate" : "Activate"}
                        type="button"
                      >
                        <span className="toggle-switch-knob" />
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" title="Edit" onClick={() => openEdit(a)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon-btn icon-btn-danger"
                          title="Delete"
                          onClick={() => setDeleteTarget(a)}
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
              <h3>{editing ? "Edit Amenity" : "Add Amenity"}</h3>
            </div>
            <form onSubmit={handleSubmit}>
              {formError && <div className="form-alert">{formError}</div>}
              <div className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
                <label className="field">
                  <span className="field-label">Amenity Name</span>
                  <input
                    type="text"
                    placeholder="e.g. Airport Pickup"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    autoFocus
                  />
                </label>
                <label className="field">
                  <span className="field-label">Description <span style={{ fontWeight: 400, color: "var(--text-faint)" }}>(optional)</span></span>
                  <textarea
                    rows={2}
                    placeholder="Short description shown to guests…"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Price / Additional Cost (₹)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0 for complimentary"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                  <span className="field-hint">Leave as 0 if this amenity is free for guests.</span>
                </label>

                <label className="field">
                  <span className="field-label">Amenity Image</span>
                  <div className="image-upload-zone" onClick={() => fileInputRef.current?.click()}>
                    <ImagePlus size={22} style={{ marginBottom: 6 }} />
                    <div>{uploading ? "Uploading…" : "Click to upload an image"}</div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      disabled={uploading}
                    />
                  </div>
                  {form.imageUrl && (
                    <div className="image-preview-grid">
                      <div className="image-preview-thumb">
                        <img src={form.imageUrl} alt="" />
                        <button type="button" className="image-remove-btn" onClick={removeImage}>
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  )}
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
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                  {saving ? "Saving…" : editing ? "Save Changes" : "Create Amenity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this amenity?"
        message={`This will permanently delete "${deleteTarget?.name || ""}". It will no longer be offered to guests.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
