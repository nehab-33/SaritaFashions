import React from 'react';
import Icon from './Icon';
import { buildWhatsAppUrl } from '../config/storeConfig';
import { getItemQuantity } from '../utils/fashionHelpers';

export default function OrderSuccessModal({ isOpen, order, onClose, onViewOrders, storeSettings }) {
  if (!isOpen || !order) return null;

  const itemList = order.items
    .map((item, idx) => {
      const qty = getItemQuantity(item);
      return `${idx + 1}. ${qty} × ${item.name} (${item.selectedSize || 'Free Size'}) - ₹${(
        item.price * qty
      ).toLocaleString('en-IN')}${item.addons?.stitchedBlouse ? ' (+Custom Blouse)' : ''}${
        item.addons?.fallPico ? ' (+Fall & Pico)' : ''
      }`;
    })
    .join('\n');

  const msg = `*ORDER RECEIPT - Sarita Fashions*\nOrder ID: #${order.orderId}\nCustomer: ${order.customerName} (${order.customerId || 'GUEST'})\nPhone: ${order.customerPhone}\nDelivery Address: ${order.address}\n\n*Items Purchased:*\n${itemList}\n\n*Total Paid:* ₹${order.totalAmount.toLocaleString('en-IN')} (${order.paymentMethod})\n${order.utr ? `Ref/UTR: ${order.utr}\n` : ''}\nCould you please share the tracking dispatch update once packed?`;

  const waUrl = buildWhatsAppUrl(storeSettings?.whatsappPhone, msg);

  const handleWhatsAppShare = () => {
    if (waUrl) window.open(waUrl, '_blank');
  };

  return (
    <div
      className="sf-modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 480,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
      onClick={onClose}
    >
      <div
        className="sf-modal-card"
        style={{
          backgroundColor: 'var(--md-sys-color-surface)',
          borderRadius: 'var(--md-shape-xl)',
          maxWidth: '460px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: 'var(--md-elevation-4)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          animation: 'scaleIn 0.25s ease-out'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Success Icon Badge */}
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: 'var(--md-shape-full)',
            backgroundColor: '#e8f5e9',
            color: '#2e7d32',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '14px',
            boxShadow: '0 4px 12px rgba(46,125,50,0.15)'
          }}
        >
          <Icon name="check_circle" size={32} color="#2e7d32" />
        </div>

        {/* Celebration Title */}
        <span
          style={{
            fontSize: '11px',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '1.2px',
            color: '#188038',
            marginBottom: '4px'
          }}
        >
          Order Confirmed
        </span>

        <h2
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '24px',
            fontWeight: '700',
            color: 'var(--md-sys-color-on-surface)',
            marginBottom: '6px'
          }}
        >
          Thank You, {order.customerName.split(' ')[0]}!
        </h2>

        <p
          style={{
            fontSize: '13px',
            color: 'var(--md-sys-color-on-surface-variant)',
            lineHeight: 1.5,
            maxWidth: '360px',
            marginBottom: '18px'
          }}
        >
          Your order has been received by our atelier. A dispatch notification was sent
          automatically to our team.
        </p>

        {/* Receipt Container */}
        <div
          style={{
            width: '100%',
            backgroundColor: 'var(--md-sys-color-surface-container-low)',
            borderRadius: 'var(--md-shape-lg)',
            padding: '16px',
            textAlign: 'left',
            fontSize: '12px',
            border: '1px solid var(--md-sys-color-outline-variant)',
            marginBottom: '20px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px dashed var(--md-sys-color-outline-variant)',
              paddingBottom: '10px',
              marginBottom: '10px'
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: '700',
                  fontSize: '13px',
                  color: 'var(--md-sys-color-primary)'
                }}
              >
                Order #{order.orderId}
              </div>
              <div
                style={{ color: 'var(--md-sys-color-outline)', fontSize: '11px', marginTop: '2px' }}
              >
                {new Date(order.date || Date.now()).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </div>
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
                padding: '3px 10px',
                borderRadius: 'var(--md-shape-full)',
                fontWeight: '700',
                fontSize: '11px'
              }}
            >
              {order.paymentMethod === 'UPI' ? 'Paid via UPI' : 'Cash on Delivery'}
            </span>
          </div>

          {/* Items Mini List */}
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}
          >
            {order.items.map((item, idx) => {
              const qty = getItemQuantity(item);
              return (
                <div
                  key={idx}
                  style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}
                >
                  <span style={{ color: 'var(--md-sys-color-on-surface)', fontWeight: '500' }}>
                    {qty > 1 ? `${qty} × ` : ''}
                    {item.name}{' '}
                    <span style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                      ({item.selectedSize || 'Free Size'})
                    </span>
                    {item.addons?.stitchedBlouse && (
                      <span
                        style={{
                          color: 'var(--md-sys-color-primary)',
                          fontSize: '11px',
                          display: 'block'
                        }}
                      >
                        + Custom Blouse
                      </span>
                    )}
                    {item.addons?.fallPico && (
                      <span style={{ color: '#188038', fontSize: '11px', display: 'block' }}>
                        + Fall &amp; Pico
                      </span>
                    )}
                  </span>
                  <span style={{ fontWeight: '600', whiteSpace: 'nowrap' }}>
                    ₹{(item.price * qty).toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Total & Delivery Address */}
          <div
            style={{
              borderTop: '1px dashed var(--md-sys-color-outline-variant)',
              paddingTop: '8px',
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: '700',
              fontSize: '14px',
              color: 'var(--md-sys-color-primary)',
              marginBottom: '10px'
            }}
          >
            <span>Total Paid</span>
            <span>₹{order.totalAmount.toLocaleString('en-IN')}</span>
          </div>

          <div
            style={{
              fontSize: '11px',
              color: 'var(--md-sys-color-on-surface-variant)',
              backgroundColor: 'var(--md-sys-color-surface-container)',
              padding: '8px 10px',
              borderRadius: 'var(--md-shape-sm)'
            }}
          >
            <strong>Ship to:</strong> {order.address}
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* WhatsApp Direct Chat Button */}
          {waUrl && (
            <button
              onClick={handleWhatsAppShare}
              style={{
                width: '100%',
                backgroundColor: '#25D366',
                color: '#ffffff',
                border: 'none',
                padding: '12px',
                borderRadius: 'var(--md-shape-full)',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Icon name="whatsapp" size={18} color="#ffffff" />
              <span>Chat or Share Receipt on WhatsApp</span>
            </button>
          )}

          {/* View in My Orders Button */}
          <button
            onClick={() => {
              onClose();
              if (onViewOrders) onViewOrders();
            }}
            style={{
              width: '100%',
              backgroundColor: 'var(--md-sys-color-primary-container)',
              color: 'var(--md-sys-color-on-primary-container)',
              border: 'none',
              padding: '11px',
              borderRadius: 'var(--md-shape-full)',
              fontWeight: '600',
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <Icon name="bag" size={16} />
            <span>View in My Orders</span>
          </button>

          {/* Continue Shopping Button */}
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--md-sys-color-outline)',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
