import { useEffect } from "react";
import { bannersApi } from "../../services/adminService";
import {
  Modal,
  FormField,
  Input,
  ConfirmDialog,
  useCrudState,
} from "../../components/admin/AdminUi";
import ImageUpload from "../../components/admin/ImageUpload";
import { getImageUrl } from "../../utills/apiClient";

const emptyForm = { title: "", screen: "home", image_path: "", sort_order: 0 };

export default function BannersAdmin() {
  const crud = useCrudState(emptyForm);

  const load = async () => {
    crud.setLoading(true);
    crud.setError("");
    try {
      const data = await bannersApi.list();
      crud.setItems(data);
    } catch (err) {
      crud.setError(err.message);
    } finally {
      crud.setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    crud.setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        screen: form.screen,
        image_path: form.image_path,
        sort_order: Number(form.sort_order),
      };
      if (crud.editing) {
        await bannersApi.update(crud.editing.id, payload);
      } else {
        await bannersApi.create(payload);
      }
      crud.closeModal();
      await load();
    } catch (err) {
      alert(err.message);
    } finally {
      crud.setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!crud.deleteTarget) return;
    crud.setDeleting(true);
    try {
      await bannersApi.remove(crud.deleteTarget.id);
      crud.setDeleteTarget(null);
      await load();
    } catch (err) {
      alert(err.message);
    } finally {
      crud.setDeleting(false);
    }
  };

  const { form, updateField } = crud;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Banners</h1>
          <p className="text-gray-500 text-sm mt-1">Manage homepage and screen banners</p>
        </div>
        <button
          onClick={crud.openCreate}
          className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-lg font-medium text-sm"
        >
          + Add Banner
        </button>
      </div>

      {crud.error && (
        <div className="mb-4 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">{crud.error}</div>
      )}

      {crud.loading ? (
        <div className="text-gray-500 py-12 text-center">Loading banners...</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 text-left">ID</th>
                  <th className="px-4 py-3 text-left">Title</th>
                  <th className="px-4 py-3 text-left">Screen</th>
                  <th className="px-4 py-3 text-left">Sort</th>
                  <th className="px-4 py-3 text-left">Image</th>
                  <th className="px-4 py-3 text-left">Active</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {crud.items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{item.id}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{item.title}</td>
                    <td className="px-4 py-3 text-gray-600">{item.screen}</td>
                    <td className="px-4 py-3">{item.sort_order}</td>
                    <td className="px-4 py-3">
                      {item.image_path ? (
                        <img
                          src={getImageUrl(item.image_path)}
                          alt=""
                          className="w-10 h-10 rounded object-cover"
                        />
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          item.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {item.is_active ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => crud.openEdit(item)}
                        className="text-brand-600 hover:underline font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => crud.setDeleteTarget(item)}
                        className="text-red-600 hover:underline font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {crud.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                      No banners yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={crud.modalOpen}
        title={crud.editing ? "Edit Banner" : "New Banner"}
        onClose={crud.closeModal}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Title">
            <Input required minLength={3} maxLength={30} value={form.title} onChange={updateField("title")} />
          </FormField>
          <FormField label="Screen" hint="Which page this banner appears on, e.g. home">
            <Input required value={form.screen} onChange={updateField("screen")} />
          </FormField>
          <FormField label="Sort Order">
            <Input type="number" required value={form.sort_order} onChange={updateField("sort_order")} />
          </FormField>
          <ImageUpload
            label="Image"
            kind="banners"
            required
            value={form.image_path}
            onChange={(path) => crud.setForm((f) => ({ ...f, image_path: path }))}
          />
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={crud.closeModal} className="px-4 py-2 rounded-lg border border-gray-200">
              Cancel
            </button>
            <button
              type="submit"
              disabled={crud.submitting}
              className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-medium"
            >
              {crud.submitting ? "Saving..." : crud.editing ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!crud.deleteTarget}
        message={`Delete banner "${crud.deleteTarget?.title}"? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => crud.setDeleteTarget(null)}
        loading={crud.deleting}
      />
    </div>
  );
}
