import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useCommerce } from '../context/CommerceContext';
import { useAuth } from '../context/AuthContext';
import { getImageUrl } from '../utills/apiClient';

// --- Banner Carousel Component ---
const BannerCarousel = () => {
  const [banners, setBanners] = useState([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef(null);

  useEffect(() => {
    fetch('/api/banners/')
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => {
        const active = data.filter((b) => b.is_active).sort((a, b) => a.sort_order - b.sort_order);
        setBanners(active);
      })
      .catch(() => setBanners([]))
      .finally(() => setLoading(false));
  }, []);

  // Auto-advance
  useEffect(() => {
    if (banners.length <= 1) return;
    timerRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timerRef.current);
  }, [banners.length]);

  const goTo = (idx) => {
    clearInterval(timerRef.current);
    setCurrent(idx);
  };

  if (loading) {
    return (
      <div className="w-full h-[280px] sm:h-[360px] md:h-[420px] lg:h-[480px] bg-gray-900 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin opacity-40" />
      </div>
    );
  }

  if (banners.length === 0) {
    return (
      <div className="w-full h-[280px] sm:h-[360px] md:h-[420px] lg:h-[480px] bg-gradient-to-b from-gray-900 to-black flex items-center justify-center">
        <p className="text-white/30 text-lg font-semibold tracking-widest uppercase">No banners available</p>
      </div>
    );
  }

  return (
    <div className="w-full relative overflow-hidden h-[280px] sm:h-[360px] md:h-[420px] lg:h-[480px]">
      {banners.map((banner, idx) => (
        <div
          key={banner.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            idx === current ? 'opacity-100 z-[1]' : 'opacity-0 z-0'
          }`}
        >
          <img
            src={getImageUrl(banner.image_path)}
            alt={banner.title}
            className="w-full h-full object-cover block"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent flex items-end px-5 py-6 md:px-10 md:py-8">
            <h2 className="text-white text-xl md:text-3xl font-bold drop-shadow-lg m-0">
              {banner.title}
            </h2>
          </div>
        </div>
      ))}

      {banners.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 z-10">
          {banners.map((_, idx) => (
            <button
              key={idx}
              onClick={() => goTo(idx)}
              className={`h-2 rounded transition-all duration-350 border-0 cursor-pointer p-0 ${
                idx === current ? 'w-5 bg-white' : 'w-2 bg-white/45'
              }`}
              aria-label={`Go to banner ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// --- Home Page ---
const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { addToCart, toggleWishlist, isWishlisted } = useCommerce();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const prodRes = await fetch('/api/products/');
        if (!prodRes.ok) throw new Error('Failed to fetch products from the server.');
        const prodData = await prodRes.json();
        setProducts(prodData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleAddToCart = (product) => {
    addToCart(product);
  };

  const handleBuyNow = (product) => {
    addToCart(product);
    navigate('/cart');
  };

  const handleWishlist = async (product) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/' } });
      return;
    }
    try {
      await toggleWishlist(product.id);
    } catch (err) {
      if (err.message === 'LOGIN_REQUIRED') {
        navigate('/login', { state: { from: '/' } });
      }
    }
  };

  return (
    <>
      <div className="flex border-b border-gray-200 text-sm font-medium max-w-7xl mx-auto">
        <button className="flex-1 md:flex-none md:px-8 py-3 text-center border-b-2 border-brand-500 text-black">
          New Arrival
        </button>
        <div className="w-px h-4 bg-gray-300 my-auto md:hidden" />
        <button className="flex-1 md:flex-none md:px-8 py-3 text-center text-gray-600 hover:text-gray-900 transition-colors">
          Trending
        </button>
      </div>

      <div className="md:max-w-7xl md:mx-auto md:px-6 lg:px-8 md:pt-4">
        <div className="md:rounded-2xl md:overflow-hidden md:shadow-sm">
          <BannerCarousel />
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 font-medium">Loading catalog...</div>
      ) : error ? (
        <div className="p-12 text-center text-red-500 font-medium">Error: {error}</div>
      ) : (
        <div className="p-4 md:px-6 lg:px-8 bg-white mt-2 md:mt-6 max-w-7xl mx-auto w-full">
          <div className="flex items-end justify-between mb-4 md:mb-6">
            <h2 className="text-lg md:text-2xl font-bold text-gray-900">New Arrivals</h2>
            <Link to="/categories" className="hidden md:inline text-sm font-medium text-brand-600 hover:underline">
              Browse all →
            </Link>
          </div>
          {products.length === 0 ? (
            <div className="text-gray-400 text-sm text-center py-4">No products found.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-5">
              {products.map((product) => (
                <Link key={product.id} to={`/products/${product.id}`} className="no-underline text-inherit block">
                  <ProductCard
                    product={{
                      ...product,
                      image_path: product.primary_image || product.image_path,
                    }}
                    isWishlisted={isWishlisted(product.id)}
                    onAddToCart={handleAddToCart}
                    onBuyNow={handleBuyNow}
                    onWishlist={handleWishlist}
                  />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default Home;
