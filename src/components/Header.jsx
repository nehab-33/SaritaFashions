import React from 'react';
import Icon from './Icon';

export default function Header({
  cartCount,
  onOpenCart,
  onCategorySelect,
  searchQuery,
  onSearchChange,
  wishlistCount,
  onOpenWishlist,
  currentUser,
  onOpenAuth
}) {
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
        className="sf-announcement"
        style={{
          backgroundColor: 'var(--md-sys-color-primary)',
          color: 'var(--md-sys-color-on-primary)',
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
        <span className="sf-announcement-full">
          Free Express Shipping Across India on Orders Above ₹3,000 | Worldwide Dispatch Available
        </span>
        <span className="sf-announcement-mobile">
          Free Shipping Above ₹3,000 &bull; Worldwide Dispatch
        </span>
      </div>

      {/* Main Navigation Bar */}
      <div className="sf-header-main">
        {/* Brand Logo */}
        <div
          className="sf-header-brand"
          onClick={() => {
            if (onCategorySelect) onCategorySelect('All');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <img
            src="/images/logo.png"
            alt="Sarita Fashions Logo"
            className="sf-header-logo"
            style={{
              boxShadow: 'var(--md-elevation-1)'
            }}
          />
          <div>
            <h1 className="sf-header-title">Sarita Fashions</h1>
            <span
              className="sf-header-subtitle"
              style={{
                color: 'var(--md-sys-color-on-surface-variant)',
                display: 'block',
                marginTop: '2px',
                whiteSpace: 'nowrap'
              }}
            >
              Ethnic Couture
            </span>
          </div>
        </div>

        {/* Global Search Bar */}
        <div className="sf-header-search">
          <Icon name="search" size={16} color="var(--md-sys-color-outline)" />
          <input
            type="text"
            placeholder="Search sarees, lehengas, silk, zari, chikankari..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: '13px',
              paddingLeft: '10px',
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

        {/* Action Controls */}
        <div className="sf-header-actions">
          {/* User Account / Login Button */}
          <button
            className={`sf-header-auth-btn ${currentUser ? 'sf-header-auth-btn--logged-in' : ''}`}
            onClick={onOpenAuth}
            title={currentUser ? `Profile (${currentUser.name})` : 'Sign In / Register'}
            aria-label={currentUser ? `Profile (${currentUser.name})` : 'Sign In or Register'}
            style={{
              borderRadius: 'var(--md-shape-full)',
              backgroundColor: currentUser
                ? 'var(--md-sys-color-primary-container)'
                : 'var(--md-sys-color-surface-container-high)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer',
              color: currentUser
                ? 'var(--md-sys-color-on-primary-container)'
                : 'var(--md-sys-color-on-surface)',
              fontWeight: '600',
              whiteSpace: 'nowrap',
              position: 'relative',
              flexShrink: 0
            }}
          >
            <Icon name="user" size={17} />
            <span className="sf-auth-label">
              {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
            </span>
          </button>

          {/* Wishlist Button */}
          <button
            className="sf-header-wish-btn"
            onClick={onOpenWishlist}
            title="Saved Wishlist"
            style={{
              borderRadius: 'var(--md-shape-full)',
              backgroundColor: 'var(--md-sys-color-surface-container-high)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: wishlistCount > 0 ? '#d93025' : 'var(--md-sys-color-on-surface)',
              cursor: 'pointer',
              position: 'relative',
              flexShrink: 0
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

          {/* Cart Floating Pill */}
          <button
            className="sf-header-bag-btn"
            onClick={onOpenCart}
            style={{
              backgroundColor: 'var(--md-sys-color-primary)',
              color: 'var(--md-sys-color-on-primary)',
              border: 'none',
              borderRadius: 'var(--md-shape-full)',
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              fontWeight: '600',
              boxShadow: 'var(--md-elevation-1)',
              whiteSpace: 'nowrap'
            }}
          >
            <Icon name="bag" size={17} color="var(--md-sys-color-on-primary)" />
            <span className="sf-bag-label">Bag</span>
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
