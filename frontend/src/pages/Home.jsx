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
      <div className="w-full min-h-[450px] bg-gray-900 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin opacity-40" />
      </div>
    );
  }

  if (banners.length === 0) {
    return (
      <div className="w-full min-h-[450px] bg-gradient-to-b from-gray-900 to-black flex items-center justify-center">
        <p className="text-white/30 text-lg font-semibold tracking-widest uppercase">No banners available</p>
      </div>
    );
  }

  return (
    <div className="w-full relative overflow-hidden" style={{ minHeight: 450 }}>
      {/* Slides */}
      {banners.map((banner, idx) => (
        <div
          key={banner.id}
          style={{
            position: idx === 0 ? 'relative' : 'absolute',
            inset: 0,
            opacity: idx === current ? 1 : 0,
            transition: 'opacity 0.7s ease-in-out',
            zIndex: idx === current ? 1 : 0,
          }}
        >
          <img
            src={getImageUrl(banner.image_path)}
            alt={banner.title}
            style={{
              width: '100%',
              height: '450px',
              objectFit: 'cover',
              display: 'block',
            }}
          />
          {/* Gradient overlay + title */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, transparent 55%)',
              display: 'flex',
              alignItems: 'flex-end',
              padding: '24px 20px',
            }}
          >
            <h2 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 700, textShadow: '0 2px 8px rgba(0,0,0,0.5)', margin: 0 }}>
              {banner.title}
            </h2>
          </div>
        </div>
      ))}

      {/* Dot navigation */}
      {banners.length > 1 && (
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 6,
            zIndex: 10,
          }}
        >
          {banners.map((_, idx) => (
            <button
              key={idx}
              onClick={() => goTo(idx)}
              style={{
                width: idx === current ? 20 : 8,
                height: 8,
                borderRadius: 4,
                border: 'none',
                background: idx === current ? '#fff' : 'rgba(255,255,255,0.45)',
                cursor: 'pointer',
                padding: 0,
                transition: 'all 0.35s ease',
              }}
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
      {/* Tabs */}
      <div className="flex border-b border-gray-200 text-sm font-medium">
        <button className="flex-1 py-3 text-center border-b-2 border-brand-500 text-black">
          New Arrival
        </button>
        <div className="w-[1px] h-4 bg-gray-300 my-auto"></div>
        <button className="flex-1 py-3 text-center text-gray-600">
          Trending
        </button>
      </div>
      {/* Banner Carousel */}
      <BannerCarousel />

      {loading ? (
        <div className="p-12 text-center text-gray-500 font-medium">Loading catalog...</div>
      ) : error ? (
        <div className="p-12 text-center text-red-500 font-medium">Error: {error}</div>
      ) : (
        <>
          {/* Products Section */}
          <div className="p-4 bg-white mt-2">
            <h2 className="text-lg font-bold mb-4">New Arrivals</h2>
            {products.length === 0 ? (
              <div className="text-gray-400 text-sm text-center py-4">No products found.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                {products.map((product) => (
                  <Link key={product.id} to={`/products/${product.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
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
        </>
      )}
    </>
  );
};

export default Home;
