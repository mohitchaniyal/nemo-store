import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../utills/apiClient';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/categories/')
      .then((r) => r.ok ? r.json() : Promise.reject('Failed to load'))
      .then((data) => setCategories(data))
      .catch((err) => setError(String(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#f8f8fb] pb-4">
      <div className="bg-white border-b border-[#f0f0f5] mb-5">
        <div className="max-w-7xl mx-auto px-5 md:px-6 lg:px-8 py-6 md:py-8">
          <h1 className="m-0 text-2xl md:text-3xl font-extrabold text-[#1a1a2e] tracking-tight">
            All Categories
          </h1>
          <p className="mt-1 mb-0 text-sm text-[#8a8aaa]">
            Explore our full collection
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 md:gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} style={skeletonCardStyle} />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-16 px-5 text-brand-500 text-sm">
            ⚠️ {error}
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-20 px-5 text-[#b0b0c8] text-sm">
            No categories available yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 md:gap-5">
            {categories.map((cat, idx) => (
              <Link key={cat.id} to={`/categories/${cat.id}`} className="no-underline">
                <CategoryCard category={cat} idx={idx} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- Category Card ---------- */
const ACCENT_GRADIENTS = [
  'linear-gradient(135deg, #E3632A 0%, #f0956a 100%)',
  'linear-gradient(135deg, #6C63FF 0%, #a29bfe 100%)',
  'linear-gradient(135deg, #00b09b 0%, #96c93d 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
];

const CategoryCard = ({ category, idx }) => {
  const [hovered, setHovered] = useState(false);
  const gradient = ACCENT_GRADIENTS[idx % ACCENT_GRADIENTS.length];

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        aspectRatio: '1 / 1',
        cursor: 'pointer',
        boxShadow: hovered
          ? '0 16px 40px -8px rgba(0,0,0,0.22)'
          : '0 4px 16px -4px rgba(0,0,0,0.12)',
        transform: hovered ? 'translateY(-4px) scale(1.02)' : 'translateY(0) scale(1)',
        transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        background: gradient,
      }}
    >
      {/* Image fills the card */}
      {category.image_path ? (
        <img
          src={getImageUrl(category.image_path)}
          alt={category.title}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'transform 0.4s ease',
            transform: hovered ? 'scale(1.08)' : 'scale(1)',
          }}
        />
      ) : (
        /* Fallback: gradient background with initial */
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: gradient,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontSize: '2.5rem',
              fontWeight: 900,
              color: 'rgba(255,255,255,0.5)',
              letterSpacing: '-1px',
            }}
          >
            {category.title?.[0]?.toUpperCase() ?? '?'}
          </span>
        </div>
      )}

      {/* Gradient overlay at bottom */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to top, rgba(10,10,30,0.72) 0%, rgba(10,10,30,0.2) 50%, transparent 100%)',
          transition: 'opacity 0.3s ease',
          opacity: hovered ? 0.9 : 1,
        }}
      />

      {/* Category Name */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '12px 12px 14px',
        }}
      >
        <span
          style={{
            display: 'block',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.85rem',
            lineHeight: 1.3,
            textShadow: '0 1px 6px rgba(0,0,0,0.5)',
            letterSpacing: '0.1px',
          }}
        >
          {category.title}
        </span>
        {/* Subtle arrow indicator on hover */}
        <span
          style={{
            display: 'inline-block',
            marginTop: 2,
            fontSize: '0.65rem',
            color: 'rgba(255,255,255,0.7)',
            fontWeight: 600,
            letterSpacing: '0.5px',
            opacity: hovered ? 1 : 0,
            transform: hovered ? 'translateX(0)' : 'translateX(-4px)',
            transition: 'all 0.25s ease',
          }}
        >
          SHOP NOW →
        </span>
      </div>

      {/* Top-right subtle badge */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.2)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 0.25s ease',
        }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </div>
    </div>
  );
};

/* ---------- Styles ---------- */
const skeletonCardStyle = {
  aspectRatio: '1 / 1',
  borderRadius: 20,
  background: 'linear-gradient(90deg, #ececec 25%, #f5f5f5 50%, #ececec 75%)',
  backgroundSize: '200% 100%',
  animation: 'shimmer 1.4s infinite',
};

export default Categories;
