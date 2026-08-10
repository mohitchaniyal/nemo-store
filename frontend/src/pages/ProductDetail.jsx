import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCommerce } from "../context/CommerceContext";
import { productsApi, feedbackApi } from "../services/catalogService";
import { getImageUrl } from "../utills/apiClient";

function StarRating({ value, onChange, size = 20, readonly = false }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          className={readonly ? "cursor-default" : "cursor-pointer"}
          aria-label={`${star} star`}
        >
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill={star <= value ? "#E3632A" : "none"}
            stroke={star <= value ? "#E3632A" : "#d1d5db"}
            strokeWidth="2"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function ProductDetail() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, isWishlisted } = useCommerce();

  const [product, setProduct] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [prod, fb] = await Promise.all([
        productsApi.get(productId),
        feedbackApi.list(productId),
      ]);
      setProduct(prod);
      setFeedbacks(fb);
      setActiveImage(0);
    } catch (err) {
      setError(err.message || "Failed to load product");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [productId]);

  const images =
    product?.images?.length > 0
      ? product.images
      : product?.primary_image
        ? [{ image_path: product.primary_image, id: 0 }]
        : [];

  const handleAddToCart = async () => {
    if (!product) return;
    await addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/products/${productId}` } });
      return;
    }
    try {
      await toggleWishlist(product.id);
    } catch (err) {
      if (err.message === "LOGIN_REQUIRED") {
        navigate("/login", { state: { from: `/products/${productId}` } });
      } else {
        alert(err.message);
      }
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/products/${productId}` } });
      return;
    }
    setSubmitting(true);
    setFeedbackError("");
    try {
      await feedbackApi.create(productId, { rating, comment });
      setComment("");
      setRating(5);
      await load();
    } catch (err) {
      setFeedbackError(err.message || "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFeedback = async (id) => {
    try {
      await feedbackApi.remove(id);
      await load();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-gray-600 mb-4">{error || "Product not found"}</p>
        <Link to="/" className="text-brand-600 font-medium hover:underline">
          Back to home
        </Link>
      </div>
    );
  }

  const hasDiscount =
    Number(product.actual_price) > Number(product.discounted_price);
  const discountPercent = hasDiscount
    ? Math.round(
        ((Number(product.actual_price) - Number(product.discounted_price)) /
          Number(product.actual_price)) *
          100
      )
    : 0;

  return (
    <div className="bg-gray-50 min-h-screen pb-8">
      <div className="max-w-7xl mx-auto md:px-6 lg:px-8 md:pt-6 md:pb-4">
        <div className="bg-white md:rounded-2xl md:shadow-sm md:overflow-hidden md:grid md:grid-cols-2 md:gap-0">
          {/* Image gallery */}
          <div>
            <div className="relative bg-gray-100 aspect-square max-h-[420px] md:max-h-none md:aspect-square mx-auto w-full">
              {images.length > 0 ? (
                <img
                  src={getImageUrl(images[activeImage]?.image_path)}
                  alt={product.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  No image
                </div>
              )}
              {hasDiscount && (
                <span className="absolute top-3 left-3 bg-brand-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                  {discountPercent}% OFF
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 px-4 py-3 overflow-x-auto md:justify-center">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    onClick={() => setActiveImage(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border-2 ${
                      idx === activeImage ? "border-brand-500" : "border-transparent"
                    }`}
                  >
                    <img
                      src={getImageUrl(img.image_path)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product info */}
          <div className="px-4 py-5 md:px-8 md:py-8 md:flex md:flex-col md:justify-center">
            {product.category_name && (
              <Link
                to={`/categories/${product.category_id}`}
                className="text-xs font-bold text-brand-600 uppercase tracking-wide"
              >
                {product.category_name}
              </Link>
            )}

            <h1 className="text-xl md:text-3xl font-bold text-gray-900 mt-1">{product.title}</h1>

            {product.avg_rating != null && (
              <div className="flex items-center gap-2 mt-2">
                <StarRating value={Math.round(product.avg_rating)} readonly size={16} />
                <span className="text-sm text-gray-500">
                  {product.avg_rating} ({product.feedback_count} reviews)
                </span>
              </div>
            )}

            <div className="flex items-baseline gap-2 mt-3">
              <span className="text-2xl md:text-3xl font-extrabold text-gray-900">
                ₹{Number(product.discounted_price).toFixed(0)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-gray-400 line-through">
                  ₹{Number(product.actual_price).toFixed(0)}
                </span>
              )}
            </div>

            <p className="text-sm text-gray-500 mt-1">
              {product.quantity > 0 ? (
                <span className="text-green-600">{product.quantity} in stock</span>
              ) : (
                <span className="text-red-500">Out of stock</span>
              )}
            </p>

            <p className="text-sm text-gray-600 mt-4 leading-relaxed whitespace-pre-line md:max-w-lg">
              {product.description}
            </p>

            <div className="flex gap-3 mt-6 md:mt-8">
              <button
                onClick={handleWishlist}
                className={`px-4 py-3 rounded-xl border-2 font-semibold text-sm ${
                  isWishlisted(product.id)
                    ? "border-brand-500 bg-brand-50 text-brand-600"
                    : "border-gray-200 text-gray-600"
                }`}
                aria-label="Wishlist"
              >
                ♥
              </button>
              <button
                onClick={handleAddToCart}
                disabled={product.quantity <= 0}
                className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-colors ${
                  added
                    ? "bg-green-600 text-white"
                    : "bg-white border-2 border-brand-500 text-brand-600 hover:bg-brand-50"
                } disabled:opacity-40`}
              >
                {added ? "Added to Cart!" : "Add to Cart"}
              </button>
              <button
                disabled={product.quantity <= 0}
                onClick={async () => {
                  await handleAddToCart();
                  navigate("/checkout");
                }}
                className="flex-1 py-3 rounded-xl font-semibold text-sm bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-40"
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>

        {/* Feedback section */}
        <div className="mt-4 bg-white px-4 py-5 md:mt-6 md:rounded-2xl md:shadow-sm md:px-8 md:py-7">
          <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4">
            Reviews ({feedbacks.length})
          </h2>

          <form onSubmit={handleSubmitFeedback} className="mb-6 space-y-3 max-w-xl">
            <p className="text-sm font-medium text-gray-700">Write a review</p>
            {!isAuthenticated && (
              <p className="text-xs text-gray-500">
                <Link to="/login" className="text-brand-600 hover:underline">
                  Sign in
                </Link>{" "}
                to leave a review
              </p>
            )}
            <StarRating value={rating} onChange={setRating} />
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
              minLength={1}
              maxLength={1000}
              rows={3}
              placeholder="Share your experience with this product..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            {feedbackError && (
              <p className="text-sm text-red-600">{feedbackError}</p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </form>

          <div className="space-y-4 max-w-2xl">
            {feedbacks.length === 0 && (
              <p className="text-sm text-gray-400">No reviews yet. Be the first!</p>
            )}
            {feedbacks.map((fb) => (
              <div key={fb.id} className="border-t border-gray-100 pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-900">
                        {fb.username || "User"}
                      </span>
                      <StarRating value={fb.rating} readonly size={14} />
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{fb.comment}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(fb.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {(user?.username === fb.username || user?.role === "admin") && (
                    <button
                      onClick={() => handleDeleteFeedback(fb.id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
