import { useEffect, useState } from "react";
import { apiClient, getImageUrl } from "../../utills/apiClient";

const ORDER_STATUSES = [
  "Placed",
  "Confirmed",
  "Dispatched",
  "Out for delivery",
  "Delivered",
  "Canceled",
];

const STATUS_COLORS = {
  Placed: "bg-blue-100 text-blue-700",
  Confirmed: "bg-indigo-100 text-indigo-700",
  Dispatched: "bg-purple-100 text-purple-700",
  Canceled: "bg-red-100 text-red-700",
  "Out for delivery": "bg-amber-100 text-amber-700",
  Delivered: "bg-green-100 text-green-700",
};

export default function OrdersAdmin() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiClient.get("/api/admin/orders/");
      setOrders(data);
    } catch (err) {
      setError(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (orderId, status) => {
    setUpdatingId(orderId);
    try {
      await apiClient.patch(`/api/orders/${orderId}/status`, { status });
      await load();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered =
    filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage order status · {orders.length} total
          </p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="all">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-gray-500 py-12 text-center">Loading orders...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-16 text-center text-gray-400">
          No orders found
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold text-gray-900">
                      Order #{order.id}
                    </h2>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        STATUS_COLORS[order.status] || "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(order.created_at).toLocaleString()}
                    {order.username && (
                      <> · Customer: <span className="text-gray-600">{order.username}</span></>
                    )}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {order.phone} · {order.shipping_address}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={order.status}
                    disabled={updatingId === order.id}
                    onChange={(e) => updateStatus(order.id, e.target.value)}
                    className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-50 space-y-1">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.product_title} × {item.quantity}
                    </span>
                    <span className="text-gray-900 font-medium">
                      ₹{(Number(item.unit_price) * item.quantity).toFixed(0)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-bold pt-2">
                  <span>Total</span>
                  <span className="text-brand-600">
                    ₹{Number(order.total_amount).toFixed(0)}
                  </span>
                </div>
              </div>

              {order.payment_proof_path && (
                <div className="mt-3 pt-3 border-t border-gray-50">
                  <p className="text-xs font-semibold text-gray-700 mb-2">
                    Payment screenshot
                  </p>
                  <a
                    href={getImageUrl(order.payment_proof_path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block group"
                  >
                    <img
                      src={getImageUrl(order.payment_proof_path)}
                      alt={`Payment proof for order #${order.id}`}
                      className="h-28 w-auto max-w-full rounded-lg border border-gray-200 object-contain bg-gray-50 group-hover:ring-2 group-hover:ring-brand-300 transition"
                    />
                    <span className="block text-xs text-brand-600 mt-1.5 hover:underline">
                      Open full size
                    </span>
                  </a>
                  <p className="text-xs text-gray-400 mt-2">
                    Review the screenshot, then set status to Confirmed / Dispatched.
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
