import React, { useState } from 'react';

export default function ProductCard({
  product,
  onQuickView,
  onAddToCart,
  isWishlisted,
  onToggleWishlist
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const discountPercent = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );

  return (
    <div style={{
      backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
      borderRadius: 'var(--md-shape-lg)',
      overflow: 'hidden',
      border: '1px solid var(--md-sys-color-outline-variant)',
      display: 'flex',
      flexDirection: 'column',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      boxShadow: 'var(--md-elevation-1)',
      position: 'relative'
    }}>
      {/* Image Gallery Container */}
      <div style={{
        position: 'relative',
        width: '100%',
        paddingTop: '130%',
        overflow: 'hidden',
        backgroundColor: 'var(--md-sys-color-surface-container)'
      }}>
        <img
          src={product.images[activeImageIndex]}
          alt={product.name}
          onClick={() => onQuickView(product)}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            cursor: 'pointer',
            transition: 'transform 0.3s ease'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.04)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        />

        {/* Badge Pill */}
        {product.badge && (
          <div style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(8px)',
            color: 'var(--md-sys-color-primary)',
            fontSize: '11px',
            fontWeight: '700',
            padding: '4px 10px',
            borderRadius: 'var(--md-shape-full)',
            letterSpacing: '0.4px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.08)'
          }}>
            {product.badge}
          </div>
        )}

        {/* Heart / Wishlist Toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            width: '34px',
            height: '34px',
            borderRadius: 'var(--md-shape-full)',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            color: isWishlisted ? '#d93025' : '#444'
          }}
        >
          <span className="icon" style={{ fontSize: '18px', fontVariationSettings: isWishlisted ? "'FILL' 1" : "'FILL' 0" }}>
            favorite
          </span>
        </button>

        {/* Multi-Photo Indicator Dots */}
        {product.images.length > 1 && (
          <div style={{
            position: 'absolute',
            bottom: '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '5px',
            backgroundColor: 'rgba(0,0,0,0.3)',
            backdropFilter: 'blur(4px)',
            padding: '3px 8px',
            borderRadius: 'var(--md-shape-full)'
          }}>
            {product.images.map((_, idx) => (
              <span
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex(idx);
                }}
                style={{
                  width: idx === activeImageIndex ? '14px' : '6px',
                  height: '6px',
                  borderRadius: 'var(--md-shape-full)',
                  backgroundColor: idx === activeImageIndex ? '#ffffff' : 'rgba(255,255,255,0.6)',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Card Info Content */}
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '12px',
          color: 'var(--md-sys-color-on-surface-variant)',
          marginBottom: '6px'
        }}>
          <span style={{ fontWeight: 600 }}>{product.category}</span>
          <span style={{
            backgroundColor: 'var(--md-sys-color-surface-container)',
            padding: '2px 8px',
            borderRadius: 'var(--md-shape-sm)',
            fontSize: '11px'
          }}>
            {product.fabric}
          </span>
        </div>

        <h3
          onClick={() => onQuickView(product)}
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '16px',
            fontWeight: '600',
            lineHeight: 1.3,
            color: 'var(--md-sys-color-on-surface)',
            cursor: 'pointer',
            marginBottom: '4px'
          }}
        >
          {product.name}
        </h3>

        <p style={{
          fontSize: '12px',
          color: 'var(--md-sys-color-outline)',
          marginBottom: '12px',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}>
          {product.tagline}
        </p>

        {/* Price & Discount */}
        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '14px' }}>
          <span style={{ fontSize: '18px', fontWeight: '700', color: 'var(--md-sys-color-primary)' }}>
            ₹{product.price.toLocaleString('en-IN')}
          </span>
          <span style={{ fontSize: '13px', textDecoration: 'line-through', color: 'var(--md-sys-color-outline)' }}>
            ₹{product.originalPrice.toLocaleString('en-IN')}
          </span>
          <span style={{ fontSize: '11px', fontWeight: '700', color: '#188038' }}>
            {discountPercent}% OFF
          </span>
        </div>

        {/* Dual Actions: Order on WhatsApp & Add to Cart */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <a
            href={`https://wa.me/919876543210?text=${encodeURIComponent(`Hi, I want to order "${product.name}" (Code: ${product.id}) priced at ₹${product.price}. Please share bank/UPI details.`)}`}
            target="_blank"
            rel="noreferrer"
            style={{
              backgroundColor: '#e6f7ec',
              color: '#075e54',
              borderRadius: 'var(--md-shape-full)',
              textDecoration: 'none',
              padding: '9px 10px',
              fontSize: '12px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              border: '1px solid #b7e4c7'
            }}
          >
            <span className="icon" style={{ fontSize: '15px', color: '#25D366' }}>chat</span>
            <span>WhatsApp</span>
          </a>

          <button
            onClick={() => onAddToCart(product)}
            style={{
              backgroundColor: 'var(--md-sys-color-primary-container)',
              color: 'var(--md-sys-color-on-primary-container)',
              border: 'none',
              borderRadius: 'var(--md-shape-full)',
              padding: '9px 10px',
              fontSize: '12px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              cursor: 'pointer'
            }}
          >
            <span className="icon" style={{ fontSize: '16px' }}>add</span>
            <span>Add Bag</span>
          </button>
        </div>
      </div>
    </div>
  );
}
