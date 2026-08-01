import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCommerce } from "../context/CommerceContext";
import { ordersApi, getGuestCart, clearGuestCart, cartApi } from "../services/commerceService";

export default function Checkout() {
  const navigate = useNavigate();
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const { cart, cartTotal, refreshCart } = useCommerce();
  const [form, setForm] = useState({
    shipping_address: "",
    phone: user?.phone || "",
    notes: "",
  });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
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
        shipping_address: form.shipping_address,
        phone: form.phone,
        notes: form.notes,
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
      <div className="bg-white px-4 py-5 border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-900">Checkout</h1>
        <p className="text-sm text-gray-500 mt-1">Total ₹{cartTotal.toFixed(0)}</p>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {error && (
          <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
        )}

        <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shipping address
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={form.shipping_address}
              onChange={update("shipping_address")}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="House no, street, city, pincode"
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

        <div className="bg-white rounded-xl border border-gray-100 p-4">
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

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-semibold"
        >
          {submitting ? "Placing order..." : "Place Order"}
        </button>
      </form>
    </div>
  );
}
