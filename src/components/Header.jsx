import React, { useState } from 'react';
import Icon from './Icon';

export default function Header({
  cartCount,
  onOpenCart,
  onCategorySelect,
  activeCategory,
  searchQuery,
  onSearchChange,
  wishlistCount,
  onOpenWishlist,
  currentUser,
  onOpenAuth
}) {
  const categories = ['All', 'Sarees', 'Lehenga Sarees', 'Suits & Dresses'];

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'rgba(255, 248, 248, 0.94)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--md-sys-color-outline-variant)'
      }}
    >
      {/* Top Announcement Bar */}
      <div
        style={{
          backgroundColor: 'var(--md-sys-color-primary)',
          color: 'var(--md-sys-color-on-primary)',
          padding: '6px 16px',
          fontSize: '12px',
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          letterSpacing: '0.4px',
          textAlign: 'center'
        }}
      >
        <Icon name="truck" size={15} color="var(--md-sys-color-on-primary)" />
        <span>
          Free Express Shipping Across India on Orders Above ₹3,000 | Worldwide Dispatch Available
        </span>
      </div>

      {/* Main Navigation Bar */}
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px'
        }}
      >
        {/* Brand Logo */}
        <div
          onClick={() => {
            onCategorySelect('All');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--md-shape-full)',
              backgroundColor: 'var(--md-sys-color-primary)',
              color: 'var(--md-sys-color-on-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Icon name="lotus" size={18} color="#ffffff" />
          </div>
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '26px',
                fontWeight: '700',
                letterSpacing: '1px',
                color: 'var(--md-sys-color-primary)',
                lineHeight: 1
              }}
            >
              AURA
            </h1>
            <span
              style={{
                fontSize: '10px',
                textTransform: 'uppercase',
                letterSpacing: '2.5px',
                color: 'var(--md-sys-color-on-surface-variant)',
                fontWeight: 600,
                display: 'block',
                marginTop: '2px'
              }}
            >
              Boutique Couture
            </span>
          </div>
        </div>

        {/* Global Search Bar */}
        <div
          style={{
            flex: '1',
            maxWidth: '380px',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'var(--md-sys-color-surface-container-high)',
            borderRadius: 'var(--md-shape-full)',
            padding: '6px 14px',
            border: '1px solid var(--md-sys-color-outline-variant)'
          }}
        >
          <Icon name="search" size={16} color="var(--md-sys-color-outline)" />
          <input
            type="text"
            placeholder="Search saree, silk, color or craft..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: '13px',
              paddingLeft: '8px',
              width: '100%',
              color: 'var(--md-sys-color-on-surface)'
            }}
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                display: 'flex'
              }}
            >
              <Icon name="close" size={15} color="var(--md-sys-color-outline)" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <nav
          style={{ display: 'flex', gap: '6px', alignItems: 'center' }}
          className="nav-categories"
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => onCategorySelect(cat)}
                style={{
                  padding: '7px 15px',
                  borderRadius: 'var(--md-shape-full)',
                  border: isActive ? 'none' : '1px solid var(--md-sys-color-outline-variant)',
                  backgroundColor: isActive
                    ? 'var(--md-sys-color-primary-container)'
                    : 'transparent',
                  color: isActive
                    ? 'var(--md-sys-color-on-primary-container)'
                    : 'var(--md-sys-color-on-surface)',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {isActive && (
                  <Icon name="check" size={14} color="var(--md-sys-color-on-primary-container)" />
                )}
                {cat}
              </button>
            );
          })}
        </nav>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* User Account / Login Button */}
          <button
            onClick={onOpenAuth}
            title={currentUser ? `Profile (${currentUser.name})` : 'Sign In / Register'}
            style={{
              height: '40px',
              padding: currentUser ? '0 14px' : '0 12px',
              borderRadius: 'var(--md-shape-full)',
              backgroundColor: currentUser
                ? 'var(--md-sys-color-primary-container)'
                : 'var(--md-sys-color-surface-container-high)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              color: currentUser
                ? 'var(--md-sys-color-on-primary-container)'
                : 'var(--md-sys-color-on-surface)',
              fontWeight: '600',
              fontSize: '12px'
            }}
          >
            <Icon name="user" size={17} />
            <span>{currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}</span>
          </button>

          {/* Wishlist Button */}
          <button
            onClick={onOpenWishlist}
            title="Saved Wishlist"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--md-shape-full)',
              backgroundColor: 'var(--md-sys-color-surface-container-high)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: wishlistCount > 0 ? '#d93025' : 'var(--md-sys-color-on-surface)',
              cursor: 'pointer',
              position: 'relative'
            }}
          >
            <Icon
              name="heart"
              size={18}
              color={wishlistCount > 0 ? '#d93025' : 'var(--md-sys-color-on-surface)'}
              fill={wishlistCount > 0}
            />
            {wishlistCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-2px',
                  backgroundColor: '#d93025',
                  color: '#ffffff',
                  borderRadius: 'var(--md-shape-full)',
                  fontSize: '10px',
                  fontWeight: '700',
                  width: '18px',
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {wishlistCount}
              </span>
            )}
          </button>

          {/* WhatsApp Direct Help */}
          <a
            href="https://wa.me/919876543210?text=Hello%20Aura%20Boutique,%20I%20want%20to%20inquire%20about%20your%20latest%20collection"
            target="_blank"
            rel="noreferrer"
            title="Chat with Stylist on WhatsApp"
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--md-shape-full)',
              backgroundColor: '#e6f7ec',
              color: '#075e54',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontWeight: '600',
              textDecoration: 'none',
              border: '1px solid #c2e9d2'
            }}
          >
            <Icon name="whatsapp" size={16} color="#25D366" />
            <span>WhatsApp</span>
          </a>

          {/* Cart Floating Pill */}
          <button
            onClick={onOpenCart}
            style={{
              backgroundColor: 'var(--md-sys-color-primary)',
              color: 'var(--md-sys-color-on-primary)',
              border: 'none',
              padding: '8px 16px',
              borderRadius: 'var(--md-shape-full)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px',
              boxShadow: 'var(--md-elevation-1)'
            }}
          >
            <Icon name="bag" size={17} color="var(--md-sys-color-on-primary)" />
            <span>Bag</span>
            <span
              style={{
                backgroundColor: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
                borderRadius: 'var(--md-shape-full)',
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: '700'
              }}
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
