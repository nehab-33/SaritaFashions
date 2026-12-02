import React, { useState, useRef } from 'react';
import Icon from './Icon';
import { buildWhatsAppUrl } from '../config/storeConfig';

export default function ProductModal({ product, onClose, onAddToCart, storeSettings }) {
  if (!product) return null;

  const isInStock = product.inStock !== false;

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [stitchedBlouse, setStitchedBlouse] = useState(false);
  const [fallPico, setFallPico] = useState(true);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartX = useRef(0);
  const totalImages = product.images.length;

  const extraCost = (stitchedBlouse ? 899 : 0) + (fallPico ? 199 : 0);
  const finalPrice = product.price + extraCost;

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    setActiveImageIndex((prev) => (prev + 1) % totalImages);
  };

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    setActiveImageIndex((prev) => (prev - 1 + totalImages) % totalImages);
  };

  // Drag and touch gesture handling inside dialog
  const handlePointerDown = (e) => {
    dragStartX.current = e.clientX;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const diff = e.clientX - dragStartX.current;
    setDragOffset(diff);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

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

  const stylistMessage = `Hi Sarita Fashions Stylist,\nI have a query about:\n- Item: ${product.name}\n- Price: ₹${finalPrice} (Base: ₹${product.price}${stitchedBlouse ? ' + Stitched Blouse' : ''}${fallPico ? ' + Fall & Pico' : ''})\n- Fabric: ${product.fabric}\nCould you help with blouse sizing, fabric feel, or delivery timelines?`;
  const waUrl = buildWhatsAppUrl(storeSettings?.whatsappPhone, stylistMessage);

  const handleWhatsAppInquiry = () => {
    if (waUrl) window.open(waUrl, '_blank');
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--md-sys-color-surface)',
          borderRadius: 'var(--md-shape-xl)',
          maxWidth: '920px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          position: 'relative',
          boxShadow: 'var(--md-elevation-4)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))'
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            backgroundColor: 'var(--md-sys-color-surface-container-highest)',
            border: 'none',
            borderRadius: 'var(--md-shape-full)',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 10
          }}
        >
          <Icon name="close" size={18} color="var(--md-sys-color-on-surface)" />
        </button>

        {/* Left Column: Draggable Image Slider Previews */}
        <div
          style={{
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            userSelect: 'none'
          }}
        >
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            style={{
              width: '100%',
              height: '440px',
              borderRadius: 'var(--md-shape-lg)',
              overflow: 'hidden',
              backgroundColor: 'var(--md-sys-color-surface-container)',
              position: 'relative',
              cursor: isDragging ? 'grabbing' : 'grab',
              touchAction: 'pan-y'
            }}
          >
            {/* Sliding Track */}
            <div
              style={{
                width: `${totalImages * 100}%`,
                height: '100%',
                display: 'flex',
                transform: `translateX(calc(-${(activeImageIndex * 100) / totalImages}% + ${dragOffset}px))`,
                transition: isDragging ? 'none' : 'transform 0.35s cubic-bezier(0.25, 1, 0.5, 1)'
              }}
            >
              {product.images.map((img, i) => (
                <div
                  key={i}
                  style={{
                    width: `${100 / totalImages}%`,
                    height: '100%',
                    flexShrink: 0
                  }}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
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
              ))}
            </div>

            {/* Prev / Next Arrows */}
            {totalImages > 1 && (
              <>
                <button
                  onClick={handlePrev}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '12px',
                    transform: 'translateY(-50%)',
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(4px)',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    zIndex: 4
                  }}
                >
                  <Icon name="chevron_left" size={18} color="#222" />
                </button>

                <button
                  onClick={handleNext}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    right: '12px',
                    transform: 'translateY(-50%)',
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(4px)',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    zIndex: 4
                  }}
                >
                  <Icon name="chevron_right" size={18} color="#222" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          <div style={{ display: 'flex', gap: '10px' }}>
            {product.images.map((img, i) => (
              <div
                key={i}
                onClick={() => setActiveImageIndex(i)}
                style={{
                  width: '64px',
                  height: '80px',
                  borderRadius: 'var(--md-shape-sm)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  border:
                    activeImageIndex === i
                      ? '2px solid var(--md-sys-color-primary)'
                      : '1px solid var(--md-sys-color-outline-variant)',
                  opacity: activeImageIndex === i ? 1 : 0.7,
                  transition: 'all 0.2s'
                }}
              >
                <img
                  src={img}
                  alt="preview"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Customization & Ordering */}
        <div style={{ padding: '28px 24px', display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              fontSize: '12px',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: 'var(--md-sys-color-primary)'
            }}
          >
            {product.category} &bull; {product.craft}
          </span>

          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '24px',
              fontWeight: '700',
              margin: '8px 0',
              color: 'var(--md-sys-color-on-surface)'
            }}
          >
            {product.name}
          </h2>

          <div
            style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '16px' }}
          >
            <span
              style={{ fontSize: '24px', fontWeight: '700', color: 'var(--md-sys-color-primary)' }}
            >
              ₹{finalPrice.toLocaleString('en-IN')}
            </span>
            <span
              style={{
                fontSize: '15px',
                textDecoration: 'line-through',
                color: 'var(--md-sys-color-outline)'
              }}
            >
              ₹{product.originalPrice.toLocaleString('en-IN')}
            </span>
          </div>

          <p
            style={{
              fontSize: '13px',
              lineHeight: 1.6,
              color: 'var(--md-sys-color-on-surface-variant)',
              marginBottom: '16px'
            }}
          >
            {product.description}
          </p>

          {/* Boutique Specs List */}
          <div
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              padding: '14px 16px',
              borderRadius: 'var(--md-shape-md)',
              fontSize: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginBottom: '20px'
            }}
          >
            <div>
              <strong>Fabric:</strong> {product.fabric}
            </div>
            <div>
              <strong>Blouse Detail:</strong> {product.blouseInfo}
            </div>
            <div>
              <strong>Drape Dimensions:</strong> {product.drapeLength}
            </div>
            <div>
              <strong>Wash Care:</strong> {product.care}
            </div>
          </div>

          {/* Tailoring & Fall Add-ons */}
          <div style={{ marginBottom: '22px' }}>
            <label
              style={{ fontSize: '13px', fontWeight: '600', display: 'block', marginBottom: '8px' }}
            >
              Custom Boutique Add-Ons:
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={fallPico}
                  onChange={(e) => setFallPico(e.target.checked)}
                />
                <span>Include Saree Fall, Edging & Pico (+₹199)</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={stitchedBlouse}
                  onChange={(e) => setStitchedBlouse(e.target.checked)}
                />
                <span>Custom Stitch Blouse to Measurement (+₹899)</span>
              </label>
            </div>
          </div>

          {/* Action CTAs */}
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              disabled={!isInStock}
              onClick={() => {
                if (!isInStock) return;
                onAddToCart({
                  ...product,
                  price: finalPrice,
                  addons: { stitchedBlouse, fallPico }
                });
                onClose();
              }}
              style={{
                backgroundColor: isInStock
                  ? 'var(--md-sys-color-primary)'
                  : 'var(--md-sys-color-surface-container-high)',
                color: isInStock ? 'var(--md-sys-color-on-primary)' : 'var(--md-sys-color-outline)',
                border: 'none',
                padding: '12px 20px',
                borderRadius: 'var(--md-shape-full)',
                fontWeight: '600',
                fontSize: '14px',
                cursor: isInStock ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {isInStock && <Icon name="bag" size={18} color="var(--md-sys-color-on-primary)" />}
              <span>
                {isInStock
                  ? `Add to Shopping Bag • ₹${finalPrice.toLocaleString('en-IN')}`
                  : 'Currently Sold Out'}
              </span>
            </button>

            {waUrl && (
              <button
                onClick={handleWhatsAppInquiry}
                style={{
                  backgroundColor: '#e6f7ec',
                  color: '#075e54',
                  border: '1px solid #b7e4c7',
                  padding: '11px 20px',
                  borderRadius: 'var(--md-shape-full)',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Icon name="whatsapp" size={18} color="#25D366" />
                <span>Ask Stylist About This Piece</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
