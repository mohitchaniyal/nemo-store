import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { searchApi } from "../services/catalogService";
import { getImageUrl } from "../utills/apiClient";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ products: [], categories: [] });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const q = query.trim();
    if (q.length < 1) {
      setResults({ products: [], categories: [] });
      setOpen(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const data = await searchApi.search(q);
        setResults(data);
        setOpen(true);
      } catch {
        setResults({ products: [], categories: [] });
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const goProduct = (id) => {
    setOpen(false);
    setQuery("");
    navigate(`/products/${id}`);
  };

  const goCategory = (id) => {
    setOpen(false);
    setQuery("");
    navigate(`/categories/${id}`);
  };

  const hasResults =
    results.products.length > 0 || results.categories.length > 0;

  return (
    <div ref={wrapRef} className="relative flex-1 max-w-md mx-2 md:mx-0 md:w-full">
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim() && setOpen(true)}
          placeholder="Search products or categories..."
          className="w-full pl-9 pr-3 py-2 text-sm rounded-full border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
        />
      </div>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden z-50 max-h-80 overflow-y-auto">
          {loading && (
            <div className="px-4 py-3 text-sm text-gray-400">Searching...</div>
          )}

          {!loading && !hasResults && (
            <div className="px-4 py-3 text-sm text-gray-400">No results found</div>
          )}

          {!loading && results.categories.length > 0 && (
            <div>
              <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wide bg-gray-50">
                Categories
              </div>
              {results.categories.map((c) => (
                <button
                  key={`cat-${c.id}`}
                  onClick={() => goCategory(c.id)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-brand-50 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                    {c.image_path ? (
                      <img
                        src={getImageUrl(c.image_path)}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-brand-100" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900">{c.title}</div>
                    <div className="text-xs text-gray-400">Category</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {!loading && results.products.length > 0 && (
            <div>
              <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wide bg-gray-50">
                Products
              </div>
              {results.products.map((p) => (
                <button
                  key={`prod-${p.id}`}
                  onClick={() => goProduct(p.id)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-brand-50 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                    {p.primary_image ? (
                      <img
                        src={getImageUrl(p.primary_image)}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-200" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {p.title}
                    </div>
                    <div className="text-xs text-brand-600 font-semibold">
                      {p.discounted_price != null
                        ? `₹${Number(p.discounted_price).toFixed(0)}`
                        : "Product"}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
