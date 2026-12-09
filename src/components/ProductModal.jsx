import React, { useState, useRef } from 'react';
import Icon from './Icon';
import { buildWhatsAppUrl, resolveFeePolicy } from '../config/storeConfig';
import {
  getAvailableSizes,
  getCartItemKey,
  getDefaultSizeForProduct,
  getItemQuantity,
  SIZE_CHEST_MAP,
  usesStandardSizes
} from '../utils/fashionHelpers';

export default function ProductModal({
  product,
  onClose,
  onAddToCart,
  cartItems = [],
  onOpenCart,
  storeSettings
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [stitchedBlouse, setStitchedBlouse] = useState(false);
  const [fallPico, setFallPico] = useState(false);
  const [selectedSize, setSelectedSize] = useState(() => getDefaultSizeForProduct(product));
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartX = useRef(0);

  if (!product) return null;

  const isInStock = product.inStock !== false;
  const images = Array.isArray(product?.images) ? product.images.filter(Boolean) : [];
  const totalImages = Math.max(1, images.length);
  const fallPicoPolicy = resolveFeePolicy(storeSettings?.fallPicoMode, storeSettings?.fallPicoFee);
  const stitchedBlousePolicy = resolveFeePolicy(
    storeSettings?.stitchedBlouseMode,
    storeSettings?.stitchedBlouseFee
  );
  const effectiveFallPico = fallPicoPolicy.enabled && fallPico;
  const effectiveStitchedBlouse = stitchedBlousePolicy.enabled && stitchedBlouse;
  const availableSizes = getAvailableSizes(product, effectiveStitchedBlouse);
  const effectiveSize = availableSizes.includes(selectedSize)
    ? selectedSize
    : availableSizes[0] || 'Free Size';

  const extraCost =
    (effectiveStitchedBlouse ? stitchedBlousePolicy.fee : 0) +
    (effectiveFallPico ? fallPicoPolicy.fee : 0);
  const finalPrice = product.price + extraCost;

  const currentCandidateKey = getCartItemKey({
    id: product.id,
    selectedSize: effectiveSize,
    addons: { stitchedBlouse: effectiveStitchedBlouse, fallPico: effectiveFallPico }
  });
  const inBagExactQty = cartItems
    .filter((item) => getCartItemKey(item) === currentCandidateKey)
    .reduce((sum, item) => sum + getItemQuantity(item), 0);
  const inBagTotalForProduct = cartItems
    .filter((item) => item.id === product.id)
    .reduce((sum, item) => sum + getItemQuantity(item), 0);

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

  const stylistMessage = `Hi Sarita Fashions Stylist,\nI have a query about:\n- Item: ${product.name}\n- Size: ${effectiveSize}\n- Price: ₹${finalPrice} (Base: ₹${product.price}${effectiveStitchedBlouse ? ' + Stitched Blouse' : ''}${effectiveFallPico ? ' + Fall & Pico' : ''})\n- Fabric: ${product.fabric}\nCould you help with sizing, fabric feel, or delivery timelines?`;
  const waUrl = buildWhatsAppUrl(storeSettings?.whatsappPhone, stylistMessage);

  const handleWhatsAppInquiry = () => {
    if (waUrl) window.open(waUrl, '_blank');
  };

  return (
    <div
      className="sf-modal-overlay"
      onClick={onClose}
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
        justifyContent: 'center'
      }}
    >
      <div className="sf-product-modal-shell" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '14px',
            right: '18px',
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

        <div className="sf-product-modal-grid">
          {/* Left Column: Draggable Image Slider Previews */}
          <div className="sf-product-modal-left">
            <div
              className="sf-product-modal-slider"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerLeave}
              style={{
                cursor: isDragging ? 'grabbing' : 'grab'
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
                    <Icon name="bag" size={44} color="var(--md-sys-color-outline)" />
                  </div>
                ) : (
                  images.map((img, i) => (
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
                  ))
                )}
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
            {images.length > 0 && (
              <div className="sf-product-modal-thumbs">
                {images.map((img, i) => (
                  <div
                    key={i}
                    onClick={() => setActiveImageIndex(i)}
                    style={{
                      width: '64px',
                      height: '80px',
                      flexShrink: 0,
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
            )}
          </div>

          {/* Right Column: Customization & Ordering */}
          <div className="sf-product-modal-right">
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
                style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: 'var(--md-sys-color-primary)'
                }}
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

            {/* Size Selector (Ethnic-smart: XS-XXL for suits/lehengas/blouses, Free Size for sarees) */}
            <div style={{ marginBottom: '18px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px'
                }}
              >
                <label style={{ fontSize: '13px', fontWeight: '600' }}>
                  {effectiveStitchedBlouse && !usesStandardSizes(product)
                    ? 'Select Stitched Blouse Size:'
                    : 'Select Size:'}
                </label>
                {SIZE_CHEST_MAP[effectiveSize] && (
                  <span style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                    Bust / Chest: <strong>{SIZE_CHEST_MAP[effectiveSize]}</strong>
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {availableSizes.map((sizeOption) => {
                  const isSelected = effectiveSize === sizeOption;
                  return (
                    <button
                      key={sizeOption}
                      type="button"
                      onClick={() => setSelectedSize(sizeOption)}
                      style={{
                        padding: sizeOption === 'Free Size' ? '7px 14px' : '7px 13px',
                        borderRadius: 'var(--md-shape-full)',
                        border: isSelected
                          ? '2px solid var(--md-sys-color-primary)'
                          : '1px solid var(--md-sys-color-outline-variant)',
                        backgroundColor: isSelected
                          ? 'var(--md-sys-color-primary-container)'
                          : 'var(--md-sys-color-surface-container-lowest)',
                        color: isSelected
                          ? 'var(--md-sys-color-on-primary-container)'
                          : 'var(--md-sys-color-on-surface)',
                        fontSize: '12px',
                        fontWeight: isSelected ? '700' : '500',
                        cursor: 'pointer'
                      }}
                    >
                      {sizeOption}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tailoring & Fall Add-ons */}
            {(fallPicoPolicy.enabled || stitchedBlousePolicy.enabled) && (
              <div style={{ marginBottom: '22px' }}>
                <label
                  style={{
                    fontSize: '13px',
                    fontWeight: '600',
                    display: 'block',
                    marginBottom: '8px'
                  }}
                >
                  Custom Boutique Add-Ons:
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {fallPicoPolicy.enabled && (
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
                        checked={effectiveFallPico}
                        onChange={(e) => setFallPico(e.target.checked)}
                      />
                      <span>
                        Include Saree Fall, Edging &amp; Pico (
                        {fallPicoPolicy.mode === 'free'
                          ? 'Complimentary'
                          : `+₹${fallPicoPolicy.fee.toLocaleString('en-IN')}`}
                        )
                      </span>
                    </label>
                  )}

                  {stitchedBlousePolicy.enabled && (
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
                        checked={effectiveStitchedBlouse}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setStitchedBlouse(checked);
                          if (checked && selectedSize === 'Free Size') {
                            setSelectedSize('M');
                          }
                        }}
                      />
                      <span>
                        Custom Stitch Blouse to Measurement (
                        {stitchedBlousePolicy.mode === 'free'
                          ? 'Complimentary'
                          : `+₹${stitchedBlousePolicy.fee.toLocaleString('en-IN')}`}
                        )
                      </span>
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* Action CTAs */}
            <div
              style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <button
                disabled={!isInStock}
                onClick={() => {
                  if (!isInStock) return;
                  onAddToCart({
                    ...product,
                    price: finalPrice,
                    selectedSize: effectiveSize,
                    quantity: 1,
                    addons: {
                      stitchedBlouse: effectiveStitchedBlouse,
                      fallPico: effectiveFallPico
                    }
                  });
                  onClose();
                }}
                style={{
                  backgroundColor: isInStock
                    ? 'var(--md-sys-color-primary)'
                    : 'var(--md-sys-color-surface-container-high)',
                  color: isInStock
                    ? 'var(--md-sys-color-on-primary)'
                    : 'var(--md-sys-color-outline)',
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
                  {!isInStock
                    ? 'Currently Sold Out'
                    : inBagExactQty > 0
                      ? `Add 1 More (${inBagExactQty} in Bag) • ₹${finalPrice.toLocaleString('en-IN')}`
                      : `Add to Shopping Bag (${effectiveSize}) • ₹${finalPrice.toLocaleString('en-IN')}`}
                </span>
              </button>

              {inBagTotalForProduct > 0 && onOpenCart && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCart();
                  }}
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: 'var(--md-shape-full)',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <Icon name="check" size={15} color="var(--md-sys-color-on-primary-container)" />
                  <span>In Bag ({inBagTotalForProduct}) &bull; View Shopping Bag</span>
                </button>
              )}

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
    </div>
  );
}
