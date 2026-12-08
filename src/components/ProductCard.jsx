import React, { useState, useRef } from 'react';
import Icon from './Icon';
import { buildWhatsAppUrl } from '../config/storeConfig';
import { usesStandardSizes } from '../utils/fashionHelpers';

export default function ProductCard({
  product,
  cartQuantity = 0,
  onQuickView,
  onAddToCart,
  onOpenCart,
  isWishlisted,
  onToggleWishlist,
  storeSettings
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartX = useRef(0);
  const hasDragged = useRef(false);

  const isInStock = product.inStock !== false;
  const waUrl = buildWhatsAppUrl(
    storeSettings?.whatsappPhone,
    `Hi Stylist, I have a query about "${product.name}" (${product.fabric}) priced at ₹${product.price}. Could you share blouse styling or drape details?`
  );

  const originalPriceNum = Number(product.originalPrice) || Number(product.price) || 1;
  const discountPercent =
    originalPriceNum > product.price
      ? Math.round(((originalPriceNum - product.price) / originalPriceNum) * 100)
      : 0;

  const images = Array.isArray(product?.images) ? product.images.filter(Boolean) : [];
  const totalImages = Math.max(1, images.length);

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    if (images.length <= 1) return;
    setActiveImageIndex((prev) => (prev + 1) % totalImages);
  };

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    if (images.length <= 1) return;
    setActiveImageIndex((prev) => (prev - 1 + totalImages) % totalImages);
  };

  // Drag and touch gesture handling
  const handlePointerDown = (e) => {
    dragStartX.current = e.clientX;
    hasDragged.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const diff = e.clientX - dragStartX.current;
    if (Math.abs(diff) > 5) {
      hasDragged.current = true;
    }
    setDragOffset(diff);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    // Swipe threshold: 45px
    if (dragOffset < -45) {
      handleNext();
    } else if (dragOffset > 45) {
      handlePrev();
    }
    setDragOffset(0);
  };

  const handlePointerLeave = () => {
    if (isDragging) {
      handlePointerUp();
    }
  };

  const handleCardClick = () => {
    // Only open dialog if user tapped/clicked without dragging
    if (!hasDragged.current) {
      onQuickView(product);
    }
  };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
        borderRadius: 'var(--md-shape-lg)',
        overflow: 'hidden',
        border: '1px solid var(--md-sys-color-outline-variant)',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: isHovered ? 'var(--md-elevation-3)' : 'var(--md-elevation-1)',
        transition: 'box-shadow 0.25s ease',
        position: 'relative',
        userSelect: 'none'
      }}
    >
      {/* Draggable Sliding Carousel Track Container */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onClick={handleCardClick}
        style={{
          position: 'relative',
          width: '100%',
          paddingTop: '130%',
          overflow: 'hidden',
          backgroundColor: 'var(--md-sys-color-surface-container)',
          cursor: isDragging ? 'grabbing' : 'grab',
          touchAction: 'pan-y'
        }}
      >
        {/* Horizontal sliding track with real-time drag feedback */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${totalImages * 100}%`,
            height: '100%',
            display: 'flex',
            transform: `translateX(calc(-${(activeImageIndex * 100) / totalImages}% + ${dragOffset}px))`,
            transition: isDragging ? 'none' : 'transform 0.35s cubic-bezier(0.25, 1, 0.5, 1)'
          }}
        >
          {images.length === 0 ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--md-sys-color-outline)'
              }}
            >
              <Icon name="bag" size={36} color="var(--md-sys-color-outline)" />
            </div>
          ) : (
            images.map((imgUrl, idx) => (
              <div
                key={idx}
                style={{
                  width: `${100 / totalImages}%`,
                  height: '100%',
                  flexShrink: 0,
                  position: 'relative'
                }}
              >
                <img
                  src={imgUrl}
                  alt={`${product.name} view ${idx + 1}`}
                  draggable={false}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center top',
                    pointerEvents: 'none'
                  }}
                />
              </div>
            ))
          )}
        </div>

        {/* Badge Pill */}
        {!isInStock ? (
          <div
            className="sf-card-badge"
            style={{
              position: 'absolute',
              backgroundColor: 'rgba(50, 12, 22, 0.88)',
              color: '#ffffff',
              fontWeight: '700',
              borderRadius: 'var(--md-shape-full)',
              letterSpacing: '0.4px',
              zIndex: 3,
              pointerEvents: 'none'
            }}
          >
            Sold Out
          </div>
        ) : (
          product.badge && (
            <div
              className="sf-card-badge"
              style={{
                position: 'absolute',
                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                backdropFilter: 'blur(8px)',
                color: 'var(--md-sys-color-primary)',
                fontWeight: '700',
                borderRadius: 'var(--md-shape-full)',
                letterSpacing: '0.4px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                zIndex: 3,
                pointerEvents: 'none'
              }}
            >
              {product.badge}
            </div>
          )
        )}

        {/* Wishlist Heart Button */}
        <button
          className="sf-card-wish"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          style={{
            position: 'absolute',
            borderRadius: 'var(--md-shape-full)',
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            zIndex: 3
          }}
        >
          <Icon
            name="heart"
            size={18}
            color={isWishlisted ? '#d93025' : '#444444'}
            fill={isWishlisted}
          />
        </button>

        {/* Next / Prev Slider Arrows */}
        {totalImages > 1 && (
          <>
            <button
              onClick={handlePrev}
              title="Previous Photo"
              style={{
                position: 'absolute',
                top: '50%',
                left: '8px',
                transform: 'translateY(-50%)',
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(4px)',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                opacity: isHovered ? 1 : 0,
                transition: 'opacity 0.2s',
                boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                zIndex: 3
              }}
            >
              <Icon name="chevron_left" size={16} color="#222" />
            </button>

            <button
              onClick={handleNext}
              title="Next Photo"
              style={{
                position: 'absolute',
                top: '50%',
                right: '8px',
                transform: 'translateY(-50%)',
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(4px)',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                opacity: isHovered ? 1 : 0,
                transition: 'opacity 0.2s',
                boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                zIndex: 3
              }}
            >
              <Icon name="chevron_right" size={16} color="#222" />
            </button>
          </>
        )}

        {/* Sliding Indicator Dots */}
        {totalImages > 1 && (
          <div
            style={{
              position: 'absolute',
              bottom: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              gap: '5px',
              backgroundColor: 'rgba(0,0,0,0.3)',
              backdropFilter: 'blur(4px)',
              padding: '3px 8px',
              borderRadius: 'var(--md-shape-full)',
              zIndex: 3
            }}
          >
            {images.map((_, idx) => (
              <span
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex(idx);
                }}
                style={{
                  width: idx === activeImageIndex ? '16px' : '6px',
                  height: '6px',
                  borderRadius: 'var(--md-shape-full)',
                  backgroundColor: idx === activeImageIndex ? '#ffffff' : 'rgba(255,255,255,0.6)',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease'
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Card Info Content */}
      <div className="sf-card-info">
        <div className="sf-card-meta">
          <span style={{ fontWeight: 600 }}>{product.category}</span>
          <span className="sf-card-fabric">{product.fabric}</span>
        </div>

        <h3 onClick={() => onQuickView(product)} className="sf-card-title">
          {product.name}
        </h3>

        <p className="sf-card-tagline">{product.tagline}</p>

        {/* Price & Discount */}
        <div className="sf-card-price-row">
          <span className="sf-card-price">₹{product.price.toLocaleString('en-IN')}</span>
          <span className="sf-card-mrp">₹{product.originalPrice.toLocaleString('en-IN')}</span>
          <span className="sf-card-off">{discountPercent}% OFF</span>
        </div>

        {/* Dual Actions: Stylist Query on WhatsApp & Add to Bag */}
        <div className={`sf-card-actions ${!waUrl ? 'sf-card-actions--single' : ''}`}>
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              title="Ask Stylist on WhatsApp"
              className="sf-card-btn"
              style={{
                backgroundColor: '#e6f7ec',
                color: '#075e54',
                borderRadius: 'var(--md-shape-full)',
                textDecoration: 'none',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                border: '1px solid #b7e4c7'
              }}
            >
              <Icon name="whatsapp" size={15} color="#25D366" />
              <span>Ask Stylist</span>
            </a>
          )}

          <button
            disabled={!isInStock}
            onClick={() => {
              if (!isInStock) return;
              if (cartQuantity > 0 && onOpenCart) {
                onOpenCart();
              } else {
                onAddToCart(product);
              }
            }}
            className="sf-card-btn"
            style={{
              backgroundColor: !isInStock
                ? 'var(--md-sys-color-surface-container-high)'
                : cartQuantity > 0
                  ? 'var(--md-sys-color-primary)'
                  : 'var(--md-sys-color-primary-container)',
              color: !isInStock
                ? 'var(--md-sys-color-outline)'
                : cartQuantity > 0
                  ? '#ffffff'
                  : 'var(--md-sys-color-on-primary-container)',
              border: 'none',
              borderRadius: 'var(--md-shape-full)',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: isInStock ? 'pointer' : 'not-allowed'
            }}
          >
            {isInStock && (
              <Icon
                name={cartQuantity > 0 ? 'check' : 'add'}
                size={15}
                color={cartQuantity > 0 ? '#ffffff' : 'var(--md-sys-color-on-primary-container)'}
              />
            )}
            <span>
              {!isInStock
                ? 'Sold Out'
                : cartQuantity > 0
                  ? `In Bag (${cartQuantity})`
                  : usesStandardSizes(product)
                    ? 'Add • Size M'
                    : 'Add Bag'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
