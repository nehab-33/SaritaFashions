import React, { useState } from 'react';
import Icon from './Icon';

export default function WishlistModal({
  isOpen,
  onClose,
  wishlist,
  onAddToCart,
  onRemoveFromWishlist
}) {
  if (!isOpen) return null;

  return (
    <div
      className="sf-modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(4px)',
        zIndex: 220,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div
        style={{
          maxWidth: '560px',
          width: '100%',
          maxHeight: '85vh',
          backgroundColor: 'var(--md-sys-color-surface)',
          borderRadius: 'var(--md-shape-xl)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--md-elevation-4)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div
          className="sf-drawer-header"
          style={{
            borderBottom: '1px solid var(--md-sys-color-outline-variant)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="heart" size={20} color="#d93025" fill={true} />
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '18px', fontWeight: '700' }}>
              Saved Wishlist ({wishlist.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <Icon name="close" size={20} color="var(--md-sys-color-on-surface)" />
          </button>
        </div>

        {/* Content */}
        <div
          className="sf-drawer-body"
          style={{
            flexGrow: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          {wishlist.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '50px 0',
                color: 'var(--md-sys-color-outline)'
              }}
            >
              <Icon
                name="heart"
                size={42}
                color="var(--md-sys-color-outline)"
                style={{ marginBottom: '8px' }}
              />
              <p>No items in your wishlist yet.</p>
              <p style={{ fontSize: '12px', marginTop: '4px' }}>
                Click the heart icon on any saree to save it for later.
              </p>
            </div>
          ) : (
            wishlist.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  gap: '12px',
                  padding: '10px 14px',
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  borderRadius: 'var(--md-shape-md)',
                  alignItems: 'center'
                }}
              >
                <img
                  src={item.images[0]}
                  alt={item.name}
                  style={{
                    width: '56px',
                    height: '70px',
                    objectFit: 'cover',
                    borderRadius: 'var(--md-shape-sm)'
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '600' }}>{item.name}</h4>
                  <span style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                    {item.fabric}
                  </span>
                  <div
                    style={{
                      fontWeight: '700',
                      fontSize: '13px',
                      color: 'var(--md-sys-color-primary)',
                      marginTop: '4px'
                    }}
                  >
                    ₹{item.price.toLocaleString('en-IN')}
                  </div>
                </div>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 }}
                >
                  <button
                    onClick={() => {
                      onAddToCart(item);
                      onRemoveFromWishlist(item.id);
                    }}
                    style={{
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: 'white',
                      border: 'none',
                      borderRadius: 'var(--md-shape-full)',
                      padding: '6px 12px',
                      fontSize: '11px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Move to Bag
                  </button>
                  <button
                    onClick={() => onRemoveFromWishlist(item.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--md-sys-color-outline)',
                      fontSize: '11px',
                      cursor: 'pointer',
                      textAlign: 'center'
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
