import React, { useState } from 'react';
import Icon from './Icon';

export default function ProductModal({ product, onClose, onAddToCart }) {
  if (!product) return null;

  const [selectedImage, setSelectedImage] = useState(product.images[0]);
  const [stitchedBlouse, setStitchedBlouse] = useState(false);
  const [fallPico, setFallPico] = useState(true);

  const extraCost = (stitchedBlouse ? 899 : 0) + (fallPico ? 199 : 0);
  const finalPrice = product.price + extraCost;

  const handleWhatsAppInquiry = () => {
    const message = `Hello Aura Boutique,\nI am interested in:\n- Item: ${product.name}\n- Price: ₹${finalPrice} (Base: ₹${product.price}${stitchedBlouse ? ' + Stitched Blouse' : ''}${fallPico ? ' + Fall & Pico' : ''})\n- Fabric: ${product.fabric}\nCould you confirm delivery date and send photo drape reels?`;
    window.open(`https://wa.me/919876543210?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div style={{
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
    }}>
      <div style={{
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
      }}>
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

        {/* Left Column: Image Previews */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{
            width: '100%',
            height: '440px',
            borderRadius: 'var(--md-shape-lg)',
            overflow: 'hidden',
            backgroundColor: 'var(--md-sys-color-surface-container)'
          }}>
            <img
              src={selectedImage}
              alt={product.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          {/* Thumbnail Strip */}
          <div style={{ display: 'flex', gap: '10px' }}>
            {product.images.map((img, i) => (
              <div
                key={i}
                onClick={() => setSelectedImage(img)}
                style={{
                  width: '64px',
                  height: '80px',
                  borderRadius: 'var(--md-shape-sm)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  border: selectedImage === img ? '2px solid var(--md-sys-color-primary)' : '1px solid var(--md-sys-color-outline-variant)'
                }}
              >
                <img src={img} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Customization & Ordering */}
        <div style={{ padding: '28px 24px', display: 'flex', flexDirection: 'column' }}>
          <span style={{
            fontSize: '12px',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            color: 'var(--md-sys-color-primary)'
          }}>
            {product.category} &bull; {product.craft}
          </span>

          <h2 style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '24px',
            fontWeight: '700',
            margin: '8px 0',
            color: 'var(--md-sys-color-on-surface)'
          }}>
            {product.name}
          </h2>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '16px' }}>
            <span style={{ fontSize: '24px', fontWeight: '700', color: 'var(--md-sys-color-primary)' }}>
              ₹{finalPrice.toLocaleString('en-IN')}
            </span>
            <span style={{ fontSize: '15px', textDecoration: 'line-through', color: 'var(--md-sys-color-outline)' }}>
              ₹{product.originalPrice.toLocaleString('en-IN')}
            </span>
          </div>

          <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--md-sys-color-on-surface-variant)', marginBottom: '16px' }}>
            {product.description}
          </p>

          {/* Boutique Specs List */}
          <div style={{
            backgroundColor: 'var(--md-sys-color-surface-container-low)',
            padding: '14px 16px',
            borderRadius: 'var(--md-shape-md)',
            fontSize: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginBottom: '20px'
          }}>
            <div><strong>Fabric:</strong> {product.fabric}</div>
            <div><strong>Blouse Detail:</strong> {product.blouseInfo}</div>
            <div><strong>Drape Dimensions:</strong> {product.drapeLength}</div>
            <div><strong>Wash Care:</strong> {product.care}</div>
          </div>

          {/* Tailoring & Fall Add-ons */}
          <div style={{ marginBottom: '22px' }}>
            <label style={{ fontSize: '13px', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
              Custom Boutique Add-Ons:
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  checked={fallPico}
                  onChange={(e) => setFallPico(e.target.checked)}
                />
                <span>Include Saree Fall, Edging & Pico (+₹199)</span>
              </label>

              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                cursor: 'pointer'
              }}>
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
              onClick={() => {
                onAddToCart({
                  ...product,
                  price: finalPrice,
                  addons: { stitchedBlouse, fallPico }
                });
                onClose();
              }}
              style={{
                backgroundColor: 'var(--md-sys-color-primary)',
                color: 'var(--md-sys-color-on-primary)',
                border: 'none',
                padding: '12px 20px',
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
              <Icon name="bag" size={18} color="var(--md-sys-color-on-primary)" />
              <span>Add to Shopping Bag &bull; ₹{finalPrice.toLocaleString('en-IN')}</span>
            </button>

            <button
              onClick={handleWhatsAppInquiry}
              style={{
                backgroundColor: '#25D366',
                color: '#ffffff',
                border: 'none',
                padding: '12px 20px',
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
              <Icon name="whatsapp" size={18} color="#ffffff" />
              <span>Order via WhatsApp Direct</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
