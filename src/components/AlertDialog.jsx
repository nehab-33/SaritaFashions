import React from 'react';
import Icon from './Icon';

export default function AlertDialog({
  isOpen,
  title = 'Notice',
  message,
  confirmText = 'OK',
  type = 'info', // 'info', 'warning', 'success'
  onConfirm
}) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(6px)',
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={onConfirm}
    >
      <div
        style={{
          backgroundColor: 'var(--md-sys-color-surface)',
          borderRadius: 'var(--md-shape-xl)',
          maxWidth: '380px',
          width: '100%',
          padding: '24px',
          boxShadow: 'var(--md-elevation-4)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          animation: 'scaleIn 0.2s ease-out'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Themed Icon Indicator */}
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: 'var(--md-shape-full)',
            backgroundColor:
              type === 'warning'
                ? '#fff3e0'
                : type === 'success'
                  ? '#e8f5e9'
                  : 'var(--md-sys-color-primary-container)',
            color:
              type === 'warning'
                ? '#e65100'
                : type === 'success'
                  ? '#2e7d32'
                  : 'var(--md-sys-color-on-primary-container)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '14px'
          }}
        >
          <Icon
            name={type === 'success' ? 'check_circle' : 'spa'}
            size={24}
            color={
              type === 'warning'
                ? '#e65100'
                : type === 'success'
                  ? '#2e7d32'
                  : 'var(--md-sys-color-primary)'
            }
          />
        </div>

        {/* Title */}
        <h3
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '19px',
            fontWeight: '700',
            color: 'var(--md-sys-color-on-surface)',
            marginBottom: '8px'
          }}
        >
          {title}
        </h3>

        {/* Message */}
        <p
          style={{
            fontSize: '13px',
            color: 'var(--md-sys-color-on-surface-variant)',
            lineHeight: 1.5,
            marginBottom: '20px'
          }}
        >
          {message}
        </p>

        {/* Action Button */}
        <button
          onClick={onConfirm}
          style={{
            width: '100%',
            padding: '11px',
            borderRadius: 'var(--md-shape-full)',
            backgroundColor: 'var(--md-sys-color-primary)',
            color: 'var(--md-sys-color-on-primary)',
            border: 'none',
            fontWeight: '600',
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: 'var(--md-elevation-1)',
            transition: 'opacity 0.2s'
          }}
        >
          {confirmText}
        </button>
      </div>
    </div>
  );
}
