import { useEffect, useState } from "react";
import { paymentSettingsApi } from "../../services/adminService";
import ImageUpload from "../../components/admin/ImageUpload";
import { getImageUrl } from "../../utills/apiClient";

const emptyForm = {
  barcode_image_path: "",
  upi_id: "",
  instructions:
    "Scan the QR / barcode and pay the exact order amount. Then upload a screenshot of the payment to complete your order.",
};

export default function PaymentAdmin() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await paymentSettingsApi.get();
      setForm({
        barcode_image_path: data.barcode_image_path || "",
        upi_id: data.upi_id || "",
        instructions: data.instructions || emptyForm.instructions,
      });
    } catch (err) {
      setError(err.message || "Failed to load payment settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateField = (field) => (e) => {
    const value = typeof e === "string" ? e : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.barcode_image_path) {
      setError("Please upload a payment barcode / QR image");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await paymentSettingsApi.update({
        barcode_image_path: form.barcode_image_path,
        upi_id: form.upi_id.trim(),
        instructions: form.instructions.trim(),
      });
      setForm({
        barcode_image_path: data.barcode_image_path || "",
        upi_id: data.upi_id || "",
        instructions: data.instructions || emptyForm.instructions,
      });
      setSuccess("Payment settings saved. Customers will see this at checkout.");
    } catch (err) {
      setError(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Payment</h1>
        <p className="text-gray-500 text-sm mt-1">
          Upload the barcode / QR customers use to pay. Review payment screenshots on the Orders page before dispatching.
        </p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 bg-green-50 text-green-700 px-4 py-3 rounded-lg text-sm">
          {success}
        </div>
      )}

      {loading ? (
        <div className="text-gray-500 py-12 text-center">Loading...</div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 max-w-xl space-y-5"
        >
          <ImageUpload
            label="Payment barcode / QR"
            kind="payments"
            value={form.barcode_image_path}
            onChange={(path) => {
              setForm((f) => ({ ...f, barcode_image_path: path }));
              setSuccess("");
            }}
            required
          />

          {form.barcode_image_path && (
            <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
              <p className="text-xs text-gray-500 mb-2">Checkout preview</p>
              <img
                src={getImageUrl(form.barcode_image_path)}
                alt="Payment barcode"
                className="mx-auto max-h-48 object-contain"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              UPI ID (optional)
            </label>
            <input
              value={form.upi_id}
              onChange={updateField("upi_id")}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="store@upi"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Checkout instructions
            </label>
            <textarea
              rows={3}
              value={form.instructions}
              onChange={updateField("instructions")}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-medium text-sm"
          >
            {saving ? "Saving..." : "Save payment settings"}
          </button>
        </form>
      )}
    </div>
  );
}
