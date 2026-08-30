import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ordersApi } from "../services/commerceService";
import { getImageUrl } from "../utills/apiClient";

const STATUS_COLORS = {
  Placed: "bg-blue-100 text-blue-700",
  Confirmed: "bg-indigo-100 text-indigo-700",
  Dispatched: "bg-purple-100 text-purple-700",
  Canceled: "bg-red-100 text-red-700",
  "Out for delivery": "bg-amber-100 text-amber-700",
  Delivered: "bg-green-100 text-green-700",
};

function formatAddress(order) {
  return [
    order.shipping_name,
    order.shipping_address,
    order.shipping_city,
    order.shipping_state,
    order.shipping_pincode,
  ]
    .filter(Boolean)
    .join(", ");
}

function formatActivityDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

function ShipmentTracker({ order, onStatusSynced }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tracking, setTracking] = useState(null);

  const loadTracking = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await ordersApi.tracking(order.id);
      setTracking(data);
      if (data.order_status && data.order_status !== order.status) {
        onStatusSynced?.(order.id, data.order_status);
      }
    } catch (err) {
      setError(err.message || "Failed to load tracking");
    } finally {
      setLoading(false);
    }
  };

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !tracking) {
      await loadTracking();
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-gray-50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-gray-600">
          <p>
            AWB{" "}
            <span className="font-mono font-medium text-gray-800">{order.awb_code}</span>
            {order.courier_name && <> · {order.courier_name}</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(order.track_url || tracking?.track_url) && (
            <a
              href={order.track_url || tracking?.track_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-brand-600 hover:underline"
            >
              Open courier page
            </a>
          )}
          <button
            type="button"
            onClick={toggle}
            className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold"
          >
            {open ? "Hide tracking" : "Track shipment"}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-xs font-semibold text-gray-800">Live tracking</p>
            <button
              type="button"
              disabled={loading}
              onClick={loadTracking}
              className="text-xs text-brand-600 hover:underline disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {error && (
            <p className="text-xs text-red-600 mb-2">{error}</p>
          )}

          {loading && !tracking ? (
            <p className="text-xs text-gray-400 py-4 text-center">Loading tracking...</p>
          ) : tracking ? (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-xs px-2 py-1 rounded-full bg-white border border-gray-200 text-gray-700 font-medium capitalize">
                  {tracking.shipment_status || order.status || "In transit"}
                </span>
                {tracking.dry_run && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                    Test mode
                  </span>
                )}
              </div>

              {(tracking.activities || []).length === 0 ? (
                <p className="text-xs text-gray-400">
                  No tracking events yet. Check back after pickup.
                </p>
              ) : (
                <ol className="relative border-l border-gray-200 ml-2 space-y-3">
                  {tracking.activities.map((event, idx) => (
                    <li key={`${event.date}-${event.activity}-${idx}`} className="ml-4">
                      <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                      <p className="text-xs font-medium text-gray-800 capitalize">
                        {event.activity || "Update"}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {[formatActivityDate(event.date), event.location]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function Orders() {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await ordersApi.list();
      setOrders(data);
    } catch (err) {
      setError(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    load();
  }, [isAuthenticated, authLoading]);

  const handleCancel = async (id) => {
    if (!confirm("Cancel this order?")) return;
    try {
      await ordersApi.cancel(id);
      await load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStatusSynced = (orderId, orderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: orderStatus } : o))
    );
  };

  if (authLoading || loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="text-center py-16 px-4">
        <h1 className="text-xl font-bold text-gray-900 mb-2">My Orders</h1>
        <p className="text-gray-500 mb-6">Login to view your order history</p>
        <button
          onClick={() => navigate("/login", { state: { from: "/orders" } })}
          className="px-6 py-2.5 rounded-xl bg-brand-500 text-white font-semibold"
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-8">
      <div className="max-w-3xl mx-auto md:px-6 lg:px-8 md:pt-6">
        <div className="bg-white px-4 py-5 border-b border-gray-100 md:rounded-t-2xl md:border md:border-gray-100">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">My Orders</h1>
          <p className="text-sm text-gray-500 mt-1">
            {orders.length} order{orders.length !== 1 ? "s" : ""}
          </p>
        </div>

        {error && (
          <div className="m-4 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="text-center py-16 px-4 bg-white md:rounded-b-2xl md:border md:border-t-0 md:border-gray-100">
            <p className="text-gray-400 mb-4">No orders yet</p>
            <Link to="/" className="text-brand-600 font-medium hover:underline">
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="p-4 space-y-3 md:px-0 md:pt-4 md:pb-0">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl border border-gray-100 p-4 md:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      Order #{order.id}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      STATUS_COLORS[order.status] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-gray-700">
                        {item.product_title} × {item.quantity}
                      </span>
                      <span className="text-gray-900 font-medium">
                        ₹{(Number(item.unit_price) * item.quantity).toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                  <span className="text-sm font-bold text-gray-900">
                    Total ₹{Number(order.total_amount).toFixed(0)}
                  </span>
                  {(order.status === "Placed" || order.status === "Confirmed") && (
                    <button
                      onClick={() => handleCancel(order.id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Cancel order
                    </button>
                  )}
                </div>

                {order.shipping_address && (
                  <p className="text-xs text-gray-400 mt-2">
                    Ship to: {formatAddress(order)}
                  </p>
                )}

                {order.awb_code && (
                  <ShipmentTracker
                    order={order}
                    onStatusSynced={handleStatusSynced}
                  />
                )}

                {order.payment_proof_path && (
                  <div className="mt-3 pt-3 border-t border-gray-50 flex items-center gap-3">
                    <a
                      href={getImageUrl(order.payment_proof_path)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0"
                    >
                      <img
                        src={getImageUrl(order.payment_proof_path)}
                        alt="Payment proof"
                        className="h-12 w-12 rounded-lg object-cover border border-gray-200"
                      />
                    </a>
                    <div>
                      <p className="text-xs font-medium text-gray-700">
                        Payment submitted
                      </p>
                      <a
                        href={getImageUrl(order.payment_proof_path)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-brand-600 hover:underline"
                      >
                        View screenshot
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
