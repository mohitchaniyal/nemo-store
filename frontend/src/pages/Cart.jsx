import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCommerce } from "../context/CommerceContext";
import { getImageUrl } from "../utills/apiClient";

export default function Cart() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cart, cartTotal, updateCartQty, removeFromCart, loading } = useCommerce();

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }
    navigate("/checkout");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-8">
      <div className="max-w-3xl mx-auto md:px-6 lg:px-8 md:pt-6">
        <div className="bg-white px-4 py-5 border-b border-gray-100 md:rounded-t-2xl md:border md:border-gray-100">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">My Cart</h1>
          <p className="text-sm text-gray-500 mt-1">
            {cart.length} item{cart.length !== 1 ? "s" : ""}
            {!isAuthenticated && " · saved on this device"}
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="text-center py-16 px-4 bg-white md:rounded-b-2xl md:border md:border-t-0 md:border-gray-100">
            <p className="text-gray-400 mb-4">Your cart is empty</p>
            <Link to="/" className="text-brand-600 font-medium hover:underline">
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="bg-white divide-y divide-gray-100 md:border md:border-t-0 md:border-gray-100">
              {cart.map((item) => {
                const pid = item.product_id || item.id;
                return (
                  <div key={item.id || pid} className="flex gap-3 p-4 md:gap-4 md:p-5">
                    <Link to={`/products/${pid}`} className="w-20 h-20 md:w-24 md:h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                      {item.primary_image ? (
                        <img src={getImageUrl(item.primary_image)} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gray-200" />
                      )}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link to={`/products/${pid}`} className="text-sm md:text-base font-semibold text-gray-900 line-clamp-2">
                        {item.title}
                      </Link>
                      <p className="text-brand-600 font-bold mt-1">
                        ₹{Number(item.discounted_price).toFixed(0)}
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center border border-gray-200 rounded-lg">
                          <button
                            onClick={() => updateCartQty(item, item.quantity - 1)}
                            className="px-2.5 py-1 text-gray-600"
                          >
                            −
                          </button>
                          <span className="px-2 text-sm font-medium">{item.quantity}</span>
                          <button
                            onClick={() => updateCartQty(item, item.quantity + 1)}
                            className="px-2.5 py-1 text-gray-600"
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(item)}
                          className="text-xs text-red-500 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white mt-3 px-4 py-5 sticky bottom-16 md:bottom-0 border-t border-gray-100 md:mt-0 md:rounded-b-2xl md:border md:border-t-0 md:border-gray-100 md:static">
              <div className="flex justify-between mb-4">
                <span className="text-gray-600">Total</span>
                <span className="text-lg font-bold text-gray-900">₹{cartTotal.toFixed(0)}</span>
              </div>
              {!isAuthenticated && (
                <p className="text-xs text-gray-500 mb-3">
                  Please{" "}
                  <Link to="/login" state={{ from: "/checkout" }} className="text-brand-600 hover:underline">
                    login or signup
                  </Link>{" "}
                  to place an order
                </p>
              )}
              <button
                onClick={handleCheckout}
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold md:max-w-xs md:ml-auto md:block"
              >
                {isAuthenticated ? "Proceed to Checkout" : "Login to Checkout"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
