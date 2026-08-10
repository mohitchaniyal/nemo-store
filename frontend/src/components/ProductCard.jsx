import React, { useState } from 'react';
import { getImageUrl } from '../utills/apiClient';

/**
 * ProductCard
 *
 * Props:
 *  product       – product object from API
 *  onAddToCart   – (product) => void   — wire to cart endpoint later
 *  onBuyNow      – (product) => void   — wire to checkout later
 *  onWishlist    – (product) => void   — wire to wishlist endpoint later
 *  isWishlisted  – boolean             — controlled wishlist state from parent
 */
const ProductCard = ({
  product,
  onAddToCart,
  onBuyNow,
  onWishlist,
  isWishlisted = false,
}) => {
  const [wishlisted, setWishlisted] = useState(isWishlisted);
  const [addedToCart, setAddedToCart] = useState(false);
  const [imageError, setImageError] = useState(false);

  const hasDiscount =
    product.actual_price &&
    Number(product.actual_price) > Number(product.discounted_price);

  const discountPercent = hasDiscount
    ? Math.round(
      ((Number(product.actual_price) - Number(product.discounted_price)) /
        Number(product.actual_price)) *
      100
    )
    : 0;

  const handleWishlist = (e) => {
    e.stopPropagation();
    setWishlisted((prev) => !prev);
    onWishlist?.(product);
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    setAddedToCart(true);
    onAddToCart?.(product);
    setTimeout(() => setAddedToCart(false), 1800);
  };

  const handleBuyNow = (e) => {
    e.stopPropagation();
    onBuyNow?.(product);
  };

  return (
    <div style={styles.card} className="hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 h-full">
      {/* ── Image Area ── */}
      <div style={styles.imageWrap}>
        {product.image_path && !imageError ? (
          <img
            src={getImageUrl(product.image_path)}
            alt={product.title}
            onError={() => setImageError(true)}
            style={styles.image}
          />
        ) : (
          <div style={styles.imageFallback}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </div>
        )}

        {/* Discount Badge */}
        {hasDiscount && (
          <div style={styles.discountBadge}>
            {discountPercent}% OFF
          </div>
        )}

        {/* Wishlist Button */}
        <button
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{
            ...styles.wishlistBtn,
            background: wishlisted ? '#fff0eb' : 'rgba(255,255,255,0.9)',
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={wishlisted ? '#E3632A' : 'none'}
            stroke={wishlisted ? '#E3632A' : '#6b7280'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </button>
      </div>

      {/* ── Info Area ── */}
      <div style={styles.info}>
        {/* Category Tag */}
        {product.category_name && (
          <span style={styles.categoryTag}>{product.category_name}</span>
        )}

        {/* Title */}
        <h3 style={styles.title}>{product.title}</h3>

        {/* Description */}
        {product.description && (
          <p style={styles.description}>{product.description}</p>
        )}

        {/* Price Row */}
        <div style={styles.priceRow}>
          <span style={styles.price}>
            ₹{Number(product.discounted_price).toFixed(0)}
          </span>
          {hasDiscount && (
            <span style={styles.originalPrice}>
              ₹{Number(product.actual_price).toFixed(0)}
            </span>
          )}
        </div>
      </div>

      {/* ── Action Buttons ── */}
      {/* <div style={styles.actions}>
        <button
          onClick={handleAddToCart}
          style={{
            ...styles.cartBtn,
            background: addedToCart ? '#16a34a' : '#fff',
            borderColor: addedToCart ? '#16a34a' : '#E3632A',
            color: addedToCart ? '#fff' : '#E3632A',
          }}
        >
          {addedToCart ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              Added!
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              Add to Cart
            </>
          )}
        </button>

        <button onClick={handleBuyNow} style={styles.buyBtn}>
          Buy Now
        </button>
      </div> */}
    </div>
  );
};

/* ─────────────── Styles ─────────────── */
const styles = {
  card: {
    background: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 2px 12px -4px rgba(0,0,0,0.10)',
    border: '1px solid #f1f1f6',
    transition: 'box-shadow 0.2s ease, transform 0.2s ease',
    position: 'relative',
  },

  /* Image */
  imageWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: '1 / 1',
    background: '#f8f8fb',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
    transition: 'transform 0.35s ease',
  },
  imageFallback: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #f8f8fb 0%, #eeeef6 100%)',
  },

  /* Badges / overlays */
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    background: 'linear-gradient(135deg, #E3632A 0%, #f07a45 100%)',
    color: '#fff',
    fontSize: '0.58rem',
    fontWeight: 800,
    letterSpacing: '0.4px',
    padding: '3px 7px',
    borderRadius: 20,
    boxShadow: '0 2px 8px rgba(227,99,42,0.35)',
  },
  wishlistBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(4px)',
    boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
    transition: 'transform 0.2s ease, background 0.2s ease',
    padding: 0,
  },

  /* Info */
  info: {
    padding: '10px 11px 6px',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
  },
  categoryTag: {
    fontSize: '0.6rem',
    fontWeight: 700,
    color: '#E3632A',
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
    lineHeight: 1,
  },
  title: {
    margin: 0,
    fontSize: '0.8rem',
    fontWeight: 700,
    color: '#1a1a2e',
    lineHeight: 1.35,
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  description: {
    margin: 0,
    fontSize: '0.68rem',
    color: '#9ca3af',
    lineHeight: 1.4,
    display: '-webkit-box',
    WebkitLineClamp: 1,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  priceRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 2,
  },
  price: {
    fontSize: '1rem',
    fontWeight: 800,
    color: '#1a1a2e',
    letterSpacing: '-0.3px',
  },
  originalPrice: {
    fontSize: '0.68rem',
    color: '#c4c4d4',
    textDecoration: 'line-through',
    fontWeight: 500,
  },

  /* Action buttons */
  actions: {
    display: 'flex',
    gap: 6,
    padding: '8px 10px 10px',
  },
  cartBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: '7px 6px',
    borderRadius: 10,
    border: '1.5px solid',
    fontSize: '0.68rem',
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.25s ease',
    letterSpacing: '0.1px',
  },
  buyBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '7px 6px',
    borderRadius: 10,
    border: 'none',
    background: 'linear-gradient(135deg, #E3632A 0%, #f07a45 100%)',
    color: '#fff',
    fontSize: '0.68rem',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 3px 10px rgba(227,99,42,0.30)',
    transition: 'opacity 0.2s ease, transform 0.2s ease',
    letterSpacing: '0.1px',
  },
};

export default ProductCard;
