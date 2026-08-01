import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { productsApi, categoriesApi } from "../services/catalogService";
import { useCommerce } from "../context/CommerceContext";
import { useAuth } from "../context/AuthContext";

export default function CategoryDetail() {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted } = useCommerce();
  const { isAuthenticated } = useAuth();
  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      categoriesApi.list().then((list) => list.find((c) => String(c.id) === String(categoryId))),
      productsApi.list({ category_id: categoryId, limit: 100 }),
    ])
      .then(([cat, prods]) => {
        setCategory(cat || null);
        setProducts(prods);
      })
      .catch((err) => setError(err.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, [categoryId]);

  const handleWishlist = async (product) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/categories/${categoryId}` } });
      return;
    }
    await toggleWishlist(product.id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-8">
      <div className="bg-white px-4 py-5 border-b border-gray-100">
        <Link to="/categories" className="text-sm text-brand-600 hover:underline">
          ← All categories
        </Link>
        <h1 className="text-xl font-bold text-gray-900 mt-2">
          {category?.title || "Category"}
        </h1>
        <p className="text-sm text-gray-500 mt-1">{products.length} products</p>
      </div>

      {error && (
        <div className="m-4 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
      )}

      {products.length === 0 ? (
        <p className="text-center text-gray-400 py-16">No products in this category</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4">
          {products.map((product) => (
            <Link key={product.id} to={`/products/${product.id}`} className="block">
              <ProductCard
                product={{
                  ...product,
                  image_path: product.primary_image || product.image_path,
                }}
                isWishlisted={isWishlisted(product.id)}
                onAddToCart={() => addToCart(product)}
                onWishlist={() => handleWishlist(product)}
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
