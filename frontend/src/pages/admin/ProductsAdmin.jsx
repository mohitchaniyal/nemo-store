import { useEffect, useState } from "react";
import { productsApi, categoriesApi, productImagesApi } from "../../services/adminService";
import {
  Modal,
  FormField,
  Input,
  TextArea,
  Select,
  Checkbox,
  ConfirmDialog,
  useCrudState,
} from "../../components/admin/AdminUi";
import ImageUpload from "../../components/admin/ImageUpload";
import { getImageUrl } from "../../utills/apiClient";

const emptyForm = {
  title: "",
  description: "",
  sort_order: 0,
  actual_price: "",
  discounted_price: "",
  quantity: 0,
  is_featured: false,
  category_id: "",
  sku: "",
  length: 20,
  breadth: 15,
  height: 10,
  weight: 0.5,
  images: [{ title: "Main", image_path: "", sort_order: 0 }],
};

export default function ProductsAdmin() {
  const crud = useCrudState(emptyForm);
  const [categories, setCategories] = useState([]);

  const loadProducts = async () => {
    crud.setLoading(true);
    crud.setError("");
    try {
      const data = await productsApi.list();
      crud.setItems(data);
    } catch (err) {
      crud.setError(err.message);
    } finally {
      crud.setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await categoriesApi.list();
      setCategories(data);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, []);

  const getCategoryName = (id) => categories.find((c) => c.id === id)?.title ?? id;

  const updateImageField = (index, field, value) => {
    crud.setForm((f) => {
      const images = [...(f.images || [])];
      images[index] = { ...images[index], [field]: value };
      return { ...f, images };
    });
  };

  const addImageRow = () => {
    crud.setForm((f) => ({
      ...f,
      images: [
        ...(f.images || []),
        { title: `Image ${(f.images?.length || 0) + 1}`, image_path: "", sort_order: f.images?.length || 0 },
      ],
    }));
  };

  const removeImageRow = (index) => {
    crud.setForm((f) => ({
      ...f,
      images: (f.images || []).filter((_, i) => i !== index),
    }));
  };

  const openEditProduct = (item) => {
    crud.openEdit(item, {
      ...emptyForm,
      ...item,
      actual_price: String(item.actual_price ?? ""),
      discounted_price: String(item.discounted_price ?? ""),
      category_id: String(item.category_id ?? ""),
      is_featured: !!item.is_featured,
      sku: item.sku ?? "",
      length: item.length ?? 20,
      breadth: item.breadth ?? 15,
      height: item.height ?? 10,
      weight: item.weight ?? 0.5,
      images:
        item.images?.length > 0
          ? item.images.map((img) => ({
              id: img.id,
              title: img.title,
              image_path: img.image_path,
              sort_order: Number(img.sort_order ?? 0),
            }))
          : [
              {
                title: "Main",
                image_path: item.primary_image || "",
                sort_order: 0,
              },
            ],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    crud.setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        sort_order: Number(form.sort_order),
        actual_price: form.actual_price,
        discounted_price: form.discounted_price,
        quantity: Number(form.quantity),
        is_featured: !!form.is_featured,
        category_id: Number(form.category_id),
        sku: (form.sku || "").trim(),
        length: Number(form.length),
        breadth: Number(form.breadth),
        height: Number(form.height),
        weight: Number(form.weight),
      };

      const imageRows = (form.images || [])
        .filter((img) => img.image_path?.trim())
        .map((img, idx) => ({
          title: img.title || `Image ${idx + 1}`,
          image_path: img.image_path.trim(),
          sort_order: Number(img.sort_order ?? idx),
        }));

      if (crud.editing) {
        await productsApi.update(crud.editing.id, payload);

        const existingImages = (crud.editing.images || []).filter(
          (img) => img?.id != null && Number.isFinite(Number(img.id))
        );
        const existingIds = new Set(existingImages.map((img) => img.id));
        const keptIds = new Set(
          (form.images || [])
            .filter((img) => img?.id != null && Number.isFinite(Number(img.id)))
            .map((img) => img.id)
        );

        for (const old of existingImages) {
          if (!keptIds.has(old.id)) {
            await productImagesApi.remove(old.id);
          }
        }

        for (const img of form.images || []) {
          if (!img.image_path?.trim()) continue;
          const imageId = Number(img.id);
          if (img.id != null && Number.isFinite(imageId) && existingIds.has(img.id)) {
            await productImagesApi.update(imageId, {
              title: img.title,
              image_path: img.image_path.trim(),
              sort_order: Number(img.sort_order ?? 0),
            });
          } else if (img.id == null || !Number.isFinite(imageId)) {
            await productImagesApi.create({
              product_id: Number(crud.editing.id),
              title: img.title || "Image",
              image_path: img.image_path.trim(),
              sort_order: Number(img.sort_order ?? 0),
            });
          }
        }
      } else {
        await productsApi.create({ ...payload, images: imageRows });
      }

      crud.closeModal();
      await loadProducts();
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
      await productsApi.remove(crud.deleteTarget.id);
      crud.setDeleteTarget(null);
      await loadProducts();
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
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage products — lowest sort_order image is primary
          </p>
        </div>
        <button
          onClick={crud.openCreate}
          className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-lg font-medium text-sm"
        >
          + Add Product
        </button>
      </div>

      {crud.error && (
        <div className="mb-4 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">{crud.error}</div>
      )}

      {crud.loading ? (
        <div className="text-gray-500 py-12 text-center">Loading products...</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 text-left">ID</th>
                  <th className="px-4 py-3 text-left">Image</th>
                  <th className="px-4 py-3 text-left">Title</th>
                  <th className="px-4 py-3 text-left">SKU</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Price</th>
                  <th className="px-4 py-3 text-left">Qty</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {crud.items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{item.id}</td>
                    <td className="px-4 py-3">
                      {item.primary_image ? (
                        <img
                          src={getImageUrl(item.primary_image)}
                          alt=""
                          className="w-10 h-10 rounded object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded bg-gray-100" />
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[160px] truncate">
                      {item.title}
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{item.sku || "—"}</td>
                    <td className="px-4 py-3 text-gray-600">{getCategoryName(item.category_id)}</td>
                    <td className="px-4 py-3">
                      <span className="text-brand-600 font-medium">₹{item.discounted_price}</span>
                    </td>
                    <td className="px-4 py-3">{item.quantity}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => openEditProduct(item)}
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
                    <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                      No products yet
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
        title={crud.editing ? "Edit Product" : "New Product"}
        onClose={crud.closeModal}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Title">
            <Input required minLength={3} maxLength={30} value={form.title} onChange={updateField("title")} />
          </FormField>
          <FormField label="Description">
            <TextArea required value={form.description} onChange={updateField("description")} />
          </FormField>
          <FormField label="Category">
            <Select required value={form.category_id} onChange={updateField("category_id")}>
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Actual Price (₹)">
              <Input required type="number" step="0.01" min="0" value={form.actual_price} onChange={updateField("actual_price")} />
            </FormField>
            <FormField label="Discounted Price (₹)">
              <Input required type="number" step="0.01" min="0" value={form.discounted_price} onChange={updateField("discounted_price")} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Quantity">
              <Input required type="number" min="0" value={form.quantity} onChange={updateField("quantity")} />
            </FormField>
            <FormField label="Sort Order">
              <Input required type="number" value={form.sort_order} onChange={updateField("sort_order")} />
            </FormField>
          </div>
          <FormField label="SKU">
            <Input
              value={form.sku}
              onChange={updateField("sku")}
              placeholder={crud.editing ? "" : "Leave blank to auto-generate"}
            />
          </FormField>
          <p className="text-xs text-gray-500 -mt-2">Package size sent to the courier (cm / kg)</p>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Length (cm)">
              <Input required type="number" step="0.1" min="0.1" value={form.length} onChange={updateField("length")} />
            </FormField>
            <FormField label="Breadth (cm)">
              <Input required type="number" step="0.1" min="0.1" value={form.breadth} onChange={updateField("breadth")} />
            </FormField>
            <FormField label="Height (cm)">
              <Input required type="number" step="0.1" min="0.1" value={form.height} onChange={updateField("height")} />
            </FormField>
            <FormField label="Weight (kg)">
              <Input required type="number" step="0.01" min="0.01" value={form.weight} onChange={updateField("weight")} />
            </FormField>
          </div>
          <Checkbox
            label="Featured product"
            checked={form.is_featured}
            onChange={(val) => crud.setForm((f) => ({ ...f, is_featured: val }))}
          />

          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">
                Images <span className="text-gray-400 font-normal">(sort 0 = primary)</span>
              </p>
              <button
                type="button"
                onClick={addImageRow}
                className="text-xs text-brand-600 font-medium hover:underline"
              >
                + Add image
              </button>
            </div>
            <div className="space-y-4">
              {(form.images || []).map((img, idx) => (
                <div key={img.id || idx} className="border border-gray-100 rounded-lg p-3 space-y-2">
                  <div className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-8">
                      <FormField label="Title">
                        <Input
                          value={img.title}
                          onChange={(e) => updateImageField(idx, "title", e.target.value)}
                        />
                      </FormField>
                    </div>
                    <div className="col-span-3">
                      <FormField label="Sort">
                        <Input
                          type="number"
                          value={img.sort_order}
                          onChange={(e) => updateImageField(idx, "sort_order", e.target.value)}
                        />
                      </FormField>
                    </div>
                    <div className="col-span-1 pb-0.5">
                      <button
                        type="button"
                        onClick={() => removeImageRow(idx)}
                        className="text-xs text-red-500 hover:underline"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  <ImageUpload
                    label="Image"
                    kind="products"
                    value={img.image_path}
                    onChange={(path) => updateImageField(idx, "image_path", path)}
                  />
                </div>
              ))}
            </div>
          </div>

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
        message={`Delete product "${crud.deleteTarget?.title}"? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => crud.setDeleteTarget(null)}
        loading={crud.deleting}
      />
    </div>
  );
}
