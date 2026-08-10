import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCommerce } from "../context/CommerceContext";
import { getImageUrl } from "../utills/apiClient";

export default function Wishlist() {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { wishlist, toggleWishlist, addToCart, loading } = useCommerce();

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
        <h1 className="text-xl font-bold text-gray-900 mb-2">Wishlist</h1>
        <p className="text-gray-500 mb-6">Please login to view and manage your wishlist</p>
        <button
          onClick={() => navigate("/login", { state: { from: "/wishlist" } })}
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
          <h1 className="text-xl md:text-2xl font-bold text-gray-900">Wishlist</h1>
          <p className="text-sm text-gray-500 mt-1">{wishlist.length} saved</p>
        </div>

        {wishlist.length === 0 ? (
          <div className="text-center py-16 px-4 bg-white md:rounded-b-2xl md:border md:border-t-0 md:border-gray-100">
            <p className="text-gray-400 mb-4">No items in wishlist yet</p>
            <Link to="/" className="text-brand-600 font-medium hover:underline">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="bg-white divide-y divide-gray-100 md:rounded-b-2xl md:border md:border-t-0 md:border-gray-100">
            {wishlist.map((item) => (
              <div key={item.id} className="flex gap-3 p-4 md:gap-4 md:p-5">
                <Link
                  to={`/products/${item.product_id}`}
                  className="w-20 h-20 md:w-24 md:h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0"
                >
                  {item.primary_image ? (
                    <img src={getImageUrl(item.primary_image)} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gray-200" />
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/products/${item.product_id}`}
                    className="text-sm md:text-base font-semibold text-gray-900"
                  >
                    {item.title}
                  </Link>
                  <p className="text-brand-600 font-bold mt-1">
                    ₹{Number(item.discounted_price).toFixed(0)}
                  </p>
                  <div className="flex gap-3 mt-2">
                    <button
                      onClick={() =>
                        addToCart({
                          id: item.product_id,
                          title: item.title,
                          discounted_price: item.discounted_price,
                          primary_image: item.primary_image,
                        })
                      }
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      Add to cart
                    </button>
                    <button
                      onClick={() => toggleWishlist(item.product_id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
