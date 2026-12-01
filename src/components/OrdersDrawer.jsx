import React from 'react';
import Icon from './Icon';
import { buildWhatsAppUrl } from '../config/storeConfig';

export default function OrdersDrawer({ isOpen, onClose, orders = [], onShopNow, storeSettings }) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(4px)',
        zIndex: 380,
        display: 'flex',
        justifyContent: 'flex-end'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          height: '100%',
          backgroundColor: 'var(--md-sys-color-surface)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--md-elevation-4)',
          animation: 'slideIn 0.3s ease'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '18px 20px',
            borderBottom: '1px solid var(--md-sys-color-outline-variant)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="bag" size={20} color="var(--md-sys-color-primary)" />
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '18px', fontWeight: '700' }}>
              My Orders ({orders.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--md-sys-color-on-surface)'
            }}
          >
            <Icon name="close" size={20} color="var(--md-sys-color-on-surface)" />
          </button>
        </div>

        {/* Orders List Content */}
        <div
          style={{
            flexGrow: 1,
            overflowY: 'auto',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}
        >
          {orders.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '80px 20px',
                color: 'var(--md-sys-color-outline)'
              }}
            >
              <Icon
                name="bag"
                size={48}
                color="var(--md-sys-color-outline)"
                style={{ marginBottom: '12px' }}
              />
              <h4
                style={{
                  fontSize: '16px',
                  fontWeight: '700',
                  color: 'var(--md-sys-color-on-surface)'
                }}
              >
                No Orders Yet
              </h4>
              <p style={{ fontSize: '12px', marginTop: '6px', lineHeight: 1.5 }}>
                When you purchase a saree or dress, your receipts and order updates will appear
                here.
              </p>
              <button
                onClick={() => {
                  onClose();
                  if (onShopNow) onShopNow();
                }}
                style={{
                  marginTop: '18px',
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: 'white',
                  border: 'none',
                  padding: '10px 22px',
                  borderRadius: 'var(--md-shape-full)',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Browse Collection
              </button>
            </div>
          ) : (
            orders.map((order, index) => (
              <div
                key={order.orderId || index}
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  borderRadius: 'var(--md-shape-lg)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                {/* Order Top Bar */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px dashed var(--md-sys-color-outline-variant)',
                    paddingBottom: '8px'
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontWeight: '700',
                        fontSize: '14px',
                        color: 'var(--md-sys-color-primary)'
                      }}
                    >
                      #{order.orderId}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--md-sys-color-outline)',
                        marginLeft: '8px'
                      }}
                    >
                      {new Date(order.date || Date.now()).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                  <span
                    style={{
                      backgroundColor:
                        order.paymentMethod === 'UPI'
                          ? '#e8f5e9'
                          : 'var(--md-sys-color-primary-container)',
                      color:
                        order.paymentMethod === 'UPI'
                          ? '#1b5e20'
                          : 'var(--md-sys-color-on-primary-container)',
                      fontSize: '11px',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: 'var(--md-shape-full)'
                    }}
                  >
                    {order.status || (order.paymentMethod === 'UPI' ? 'Paid (UPI)' : 'COD')}
                  </span>
                </div>

                {/* Items in this order */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {order.items.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      {item.images?.[0] && (
                        <img
                          src={item.images[0]}
                          alt={item.name}
                          style={{
                            width: '40px',
                            height: '52px',
                            objectFit: 'cover',
                            borderRadius: '4px',
                            flexShrink: 0
                          }}
                        />
                      )}
                      <div style={{ flexGrow: 1, fontSize: '12px' }}>
                        <div style={{ fontWeight: '600' }}>{item.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                          {item.fabric}
                          {item.addons?.stitchedBlouse && ' • Stitched Blouse'}
                          {item.addons?.fallPico && ' • Fall & Pico'}
                        </div>
                      </div>
                      <div style={{ fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap' }}>
                        ₹{item.price.toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom Total & Address Summary */}
                <div
                  style={{
                    borderTop: '1px dashed var(--md-sys-color-outline-variant)',
                    paddingTop: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px'
                  }}
                >
                  <span style={{ color: 'var(--md-sys-color-outline)' }}>
                    Total ({order.items.length} {order.items.length === 1 ? 'item' : 'items'}):
                  </span>
                  <span
                    style={{
                      fontWeight: '700',
                      fontSize: '15px',
                      color: 'var(--md-sys-color-primary)'
                    }}
                  >
                    ₹{order.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* WhatsApp Tracking Inquiry Shortcut */}
                {(() => {
                  const waUrl = buildWhatsAppUrl(
                    storeSettings?.whatsappPhone,
                    `Hello Aura Boutique, I would like to check the tracking status of my order #${order.orderId} (Customer: ${order.customerName}).`
                  );
                  if (!waUrl) return null;
                  return (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        backgroundColor: '#e6f7ec',
                        color: '#075e54',
                        textDecoration: 'none',
                        borderRadius: 'var(--md-shape-full)',
                        padding: '8px 12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        border: '1px solid #b7e4c7'
                      }}
                    >
                      <Icon name="whatsapp" size={15} color="#25D366" />
                      <span>Check Tracking Status via WhatsApp</span>
                    </a>
                  );
                })()}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
