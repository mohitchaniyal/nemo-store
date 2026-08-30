import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCommerce } from "../context/CommerceContext";
import {
  ordersApi,
  paymentApi,
  getGuestCart,
  clearGuestCart,
  cartApi,
} from "../services/commerceService";
import { getImageUrl, uploadUserImage } from "../utills/apiClient";

export default function Checkout() {
  const navigate = useNavigate();
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const { cart, cartTotal, refreshCart } = useCommerce();
  const proofInputRef = useRef(null);

  const [form, setForm] = useState({
    shipping_name: "",
    shipping_address: "",
    shipping_city: "",
    shipping_state: "",
    shipping_pincode: "",
    shipping_country: "India",
    phone: user?.phone || "",
    notes: "",
  });
  const [paymentSettings, setPaymentSettings] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [paymentProofPath, setPaymentProofPath] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login", { state: { from: "/checkout" }, replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (user?.phone) {
      setForm((f) => ({ ...f, phone: f.phone || user.phone }));
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    (async () => {
      setPaymentLoading(true);
      try {
        const data = await paymentApi.getSettings();
        if (!cancelled) setPaymentSettings(data);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load payment details");
        }
      } finally {
        if (!cancelled) setPaymentLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <p className="text-gray-400 mb-4">Nothing to checkout</p>
        <Link to="/cart" className="text-brand-600 font-medium hover:underline">
          Go to cart
        </Link>
      </div>
    );
  }

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const barcodeReady = Boolean(paymentSettings?.barcode_image_path);

  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploadingProof(true);
    try {
      const result = await uploadUserImage(file);
      setPaymentProofPath(result.path);
    } catch (err) {
      setError(err.message || "Failed to upload payment screenshot");
    } finally {
      setUploadingProof(false);
      if (proofInputRef.current) proofInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!barcodeReady) {
      setError("Payment is not set up yet. Please try again later.");
      return;
    }
    if (!paymentProofPath) {
      setError("Please upload a screenshot of your payment");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const guest = getGuestCart();
      if (guest.length > 0) {
        await cartApi.sync(guest);
        clearGuestCart();
        await refreshCart();
      }

      await ordersApi.create({
        shipping_name: form.shipping_name,
        shipping_address: form.shipping_address,
        shipping_city: form.shipping_city,
        shipping_state: form.shipping_state,
        shipping_pincode: form.shipping_pincode,
        shipping_country: form.shipping_country || "India",
        phone: form.phone,
        notes: form.notes,
        payment_proof_path: paymentProofPath,
      });
      await refreshCart();
      navigate("/orders");
    } catch (err) {
      setError(err.message || "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen pb-8">
      <div className="max-w-3xl mx-auto md:px-6 lg:px-8 md:pt-6">
        <div className="bg-white px-4 py-5 border-b border-gray-100 md:rounded-t-2xl md:border md:border-gray-100">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">Checkout</h1>
          <p className="text-sm text-gray-500 mt-1">Total ₹{cartTotal.toFixed(0)}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 md:px-0 md:pt-4 md:pb-0">
          {error && (
            <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
          )}

          <div className="bg-white rounded-xl border border-gray-100 p-4 md:p-6 space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full name
              </label>
              <input
                required
                minLength={2}
                value={form.shipping_name}
                onChange={update("shipping_name")}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="Recipient name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address line
              </label>
              <textarea
                required
                minLength={5}
                rows={2}
                value={form.shipping_address}
                onChange={update("shipping_address")}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="House no, street, landmark"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input
                  required
                  minLength={2}
                  value={form.shipping_city}
                  onChange={update("shipping_city")}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                <input
                  required
                  minLength={2}
                  value={form.shipping_state}
                  onChange={update("shipping_state")}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
                <input
                  required
                  pattern="\d{6}"
                  maxLength={6}
                  value={form.shipping_pincode}
                  onChange={update("shipping_pincode")}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="6-digit PIN"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  required
                  minLength={8}
                  value={form.phone}
                  onChange={update("phone")}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="+919876543210"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes (optional)
              </label>
              <input
                value={form.notes}
                onChange={update("notes")}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-4 md:p-6">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Order summary</h2>
            <div className="space-y-2">
              {cart.map((item) => (
                <div key={item.id || item.product_id} className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    {item.title} × {item.quantity}
                  </span>
                  <span className="font-medium">
                    ₹{(Number(item.discounted_price) * item.quantity).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-3 pt-3 border-t border-gray-100 font-bold">
              <span>Total</span>
              <span>₹{cartTotal.toFixed(0)}</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-4 md:p-6 space-y-3">
            <h2 className="text-sm font-semibold text-gray-900">Pay via barcode / QR</h2>

            {paymentLoading ? (
              <p className="text-sm text-gray-400">Loading payment details...</p>
            ) : !barcodeReady ? (
              <div className="bg-amber-50 text-amber-800 text-sm px-3 py-3 rounded-lg">
                Payment is not set up yet. Please contact the store or try again later.
              </div>
            ) : (
              <>
                {paymentSettings.instructions && (
                  <p className="text-sm text-gray-600">{paymentSettings.instructions}</p>
                )}
                <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 flex justify-center">
                  <img
                    src={getImageUrl(paymentSettings.barcode_image_path)}
                    alt="Payment barcode"
                    className="max-h-56 w-auto object-contain"
                  />
                </div>
                {paymentSettings.upi_id && (
                  <p className="text-sm text-center text-gray-700">
                    UPI ID:{" "}
                    <span className="font-semibold text-brand-600 select-all">
                      {paymentSettings.upi_id}
                    </span>
                  </p>
                )}
                <p className="text-xs text-center text-gray-500">
                  Pay exactly <span className="font-semibold text-gray-800">₹{cartTotal.toFixed(0)}</span>
                </p>
              </>
            )}

            <div className="pt-2 border-t border-gray-50 space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Upload payment screenshot <span className="text-red-500">*</span>
              </label>
              {paymentProofPath && (
                <div className="w-full max-w-[180px] rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                  <img
                    src={getImageUrl(paymentProofPath)}
                    alt="Payment proof"
                    className="w-full h-auto object-contain"
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!barcodeReady || uploadingProof}
                  onClick={() => proofInputRef.current?.click()}
                  className="px-3 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium"
                >
                  {uploadingProof
                    ? "Uploading..."
                    : paymentProofPath
                      ? "Replace screenshot"
                      : "Upload screenshot"}
                </button>
                {paymentProofPath && (
                  <button
                    type="button"
                    onClick={() => setPaymentProofPath("")}
                    className="text-xs text-red-500 hover:underline"
                  >
                    Clear
                  </button>
                )}
                <input
                  ref={proofInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProofUpload}
                />
              </div>
              <p className="text-xs text-gray-400">
                After paying, upload a clear screenshot. We will verify it and then dispatch your order.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !barcodeReady || !paymentProofPath || uploadingProof}
            className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-semibold md:max-w-xs"
          >
            {submitting ? "Placing order..." : "Place Order"}
          </button>
        </form>
      </div>
    </div>
  );
}
