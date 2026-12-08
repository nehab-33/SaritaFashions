import React, { useState } from 'react';
import Icon from './Icon';
import { TRACKING_STAGES } from '../data/orderStages';
import { buildWhatsAppUrl } from '../config/storeConfig';
import { getItemQuantity, getTotalCartUnits } from '../utils/fashionHelpers';

const PROGRESS_STAGES = TRACKING_STAGES.filter((stage) => stage !== 'Cancelled');

const STAGE_DESCRIPTIONS = {
  'Order Confirmed': 'We have received your order & logged your styling specs.',
  'Stitching & Packing': 'Master artisans are preparing & quality-checking your outfit.',
  'Dispatched / Shipped': 'Handed over to courier partner for express transit.',
  'Out for Delivery': 'Arriving at your doorstep today.',
  Delivered: 'Delivered safely. Thank you for choosing Sarita Fashions!'
};

export default function OrdersDrawer({ isOpen, onClose, orders = [], onShopNow, storeSettings }) {
  const [copiedOrderId, setCopiedOrderId] = useState(null);

  if (!isOpen) return null;

  const handleCopyAwb = (orderId, trackingNumber) => {
    navigator.clipboard?.writeText(trackingNumber);
    setCopiedOrderId(orderId);
    setTimeout(() => setCopiedOrderId(null), 2200);
  };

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
          maxWidth: '480px',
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
          className="sf-drawer-header"
          style={{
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
          className="sf-drawer-body"
          style={{
            flexGrow: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px'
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
                When you purchase a saree or dress, your live delivery timeline and receipts will
                appear here.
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
            orders.map((order, index) => {
              const currentStage = order.trackingStage || 'Order Confirmed';
              const isCancelled = currentStage === 'Cancelled';
              const activeStageIdx = PROGRESS_STAGES.indexOf(currentStage);
              const resolvedStageIdx = activeStageIdx === -1 ? 0 : activeStageIdx;

              const helpWaUrl = buildWhatsAppUrl(
                storeSettings?.whatsappPhone,
                `Hi Stylist, I need assistance with my order #${order.orderId} (Customer: ${order.customerName}).`
              );

              return (
                <div
                  key={order.orderId || index}
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-low)',
                    borderRadius: 'var(--md-shape-lg)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px'
                  }}
                >
                  {/* Order Top Bar */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '8px',
                      borderBottom: '1px dashed var(--md-sys-color-outline-variant)',
                      paddingBottom: '10px'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontWeight: '700',
                          fontSize: '15px',
                          color: 'var(--md-sys-color-primary)'
                        }}
                      >
                        #{order.orderId}
                      </span>
                      <div
                        style={{
                          fontSize: '11px',
                          color: 'var(--md-sys-color-outline)',
                          marginTop: '2px'
                        }}
                      >
                        Placed{' '}
                        {order.date
                          ? new Date(order.date).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })
                          : 'Recently'}
                      </div>
                    </div>

                    {/* Payment & Status Badges */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-end',
                        gap: '4px'
                      }}
                    >
                      <span
                        style={{
                          backgroundColor: isCancelled
                            ? '#ffebee'
                            : currentStage === 'Delivered'
                              ? '#e8f5e9'
                              : 'var(--md-sys-color-primary-container)',
                          color: isCancelled
                            ? '#c62828'
                            : currentStage === 'Delivered'
                              ? '#1b5e20'
                              : 'var(--md-sys-color-on-primary-container)',
                          fontSize: '11px',
                          fontWeight: '700',
                          padding: '3px 10px',
                          borderRadius: 'var(--md-shape-full)'
                        }}
                      >
                        {currentStage}
                      </span>

                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '600',
                          color:
                            order.paymentMethod === 'UPI'
                              ? order.paymentVerified
                                ? '#1b5e20'
                                : '#b26a00'
                              : 'var(--md-sys-color-outline)'
                        }}
                      >
                        {order.paymentMethod === 'UPI'
                          ? order.paymentVerified
                            ? '✓ UPI Payment Verified'
                            : '● UPI Payment Verification Pending'
                          : 'Cash on Delivery'}
                      </span>
                    </div>
                  </div>

                  {/* LIVE VISUAL ORDER PROGRESS STEPPER */}
                  {isCancelled ? (
                    <div
                      style={{
                        backgroundColor: '#ffebee',
                        border: '1px solid #ffcdd2',
                        borderRadius: 'var(--md-shape-md)',
                        padding: '12px',
                        fontSize: '12px',
                        color: '#b71c1c'
                      }}
                    >
                      <strong>Order Cancelled:</strong> Please contact our concierge if you need any
                      help with refunds or reordering.
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: 'var(--md-sys-color-surface)',
                        borderRadius: 'var(--md-shape-md)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      <div
                        style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          textTransform: 'uppercase',
                          letterSpacing: '0.8px',
                          color: 'var(--md-sys-color-primary)'
                        }}
                      >
                        Live Tracking Timeline
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0px' }}>
                        {PROGRESS_STAGES.map((stage, sIdx) => {
                          const isCompleted = sIdx <= resolvedStageIdx;
                          const isCurrent = sIdx === resolvedStageIdx;
                          const isLast = sIdx === PROGRESS_STAGES.length - 1;
                          const showDispatchHere =
                            stage === 'Dispatched / Shipped' &&
                            (order.courierName || order.trackingNumber);

                          return (
                            <div
                              key={stage}
                              style={{ display: 'flex', gap: '10px', alignItems: 'stretch' }}
                            >
                              {/* Step Circle & Vertical Connector Line */}
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  width: '18px',
                                  flexShrink: 0
                                }}
                              >
                                <div
                                  style={{
                                    width: isCurrent ? '18px' : '14px',
                                    height: isCurrent ? '18px' : '14px',
                                    borderRadius: '50%',
                                    backgroundColor: isCompleted
                                      ? 'var(--md-sys-color-primary)'
                                      : 'var(--md-sys-color-surface-container-highest)',
                                    border: isCompleted
                                      ? 'none'
                                      : '2px solid var(--md-sys-color-outline-variant)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: isCurrent
                                      ? '0 0 0 3px var(--md-sys-color-primary-container)'
                                      : 'none',
                                    marginTop: '2px',
                                    flexShrink: 0
                                  }}
                                >
                                  {isCompleted && <Icon name="check" size={10} color="#ffffff" />}
                                </div>
                                {!isLast && (
                                  <div
                                    style={{
                                      width: '2px',
                                      flexGrow: 1,
                                      minHeight: '14px',
                                      backgroundColor:
                                        sIdx < resolvedStageIdx
                                          ? 'var(--md-sys-color-primary)'
                                          : 'var(--md-sys-color-outline-variant)',
                                      margin: '3px 0'
                                    }}
                                  />
                                )}
                              </div>

                              {/* Stage Text & Inline Dispatch Pill on Shipped Step */}
                              <div
                                style={{
                                  flexGrow: 1,
                                  paddingBottom: isLast ? '0px' : '10px'
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: '12px',
                                    fontWeight: isCurrent ? '700' : isCompleted ? '600' : '400',
                                    color: isCompleted
                                      ? 'var(--md-sys-color-on-surface)'
                                      : 'var(--md-sys-color-outline)'
                                  }}
                                >
                                  {stage}
                                </div>
                                {isCurrent && (
                                  <div
                                    style={{
                                      fontSize: '11px',
                                      color: 'var(--md-sys-color-on-surface-variant)',
                                      marginTop: '2px',
                                      lineHeight: 1.4
                                    }}
                                  >
                                    {STAGE_DESCRIPTIONS[stage]}
                                  </div>
                                )}

                                {showDispatchHere && (
                                  <div
                                    style={{
                                      marginTop: '6px',
                                      backgroundColor: 'var(--md-sys-color-surface-container-low)',
                                      border: '1px solid var(--md-sys-color-outline-variant)',
                                      borderRadius: 'var(--md-shape-sm)',
                                      padding: '7px 10px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: '8px',
                                      fontSize: '11px'
                                    }}
                                  >
                                    <div>
                                      <span style={{ color: 'var(--md-sys-color-outline)' }}>
                                        Via{' '}
                                      </span>
                                      <strong>{order.courierName || 'Express Courier'}</strong>
                                      {order.trackingNumber && (
                                        <span style={{ color: 'var(--md-sys-color-outline)' }}>
                                          {' '}
                                          &bull; AWB:{' '}
                                          <code style={{ color: 'var(--md-sys-color-on-surface)' }}>
                                            {order.trackingNumber}
                                          </code>
                                        </span>
                                      )}
                                    </div>

                                    {order.trackingNumber && (
                                      <button
                                        onClick={() =>
                                          handleCopyAwb(order.orderId, order.trackingNumber)
                                        }
                                        style={{
                                          backgroundColor: 'var(--md-sys-color-primary-container)',
                                          color: 'var(--md-sys-color-on-primary-container)',
                                          border: 'none',
                                          borderRadius: 'var(--md-shape-full)',
                                          padding: '4px 9px',
                                          fontSize: '10px',
                                          fontWeight: '700',
                                          cursor: 'pointer',
                                          flexShrink: 0
                                        }}
                                      >
                                        {copiedOrderId === order.orderId ? 'Copied!' : 'Copy AWB'}
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Items in this order */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {order.items.map((item, idx) => {
                      const qty = getItemQuantity(item);
                      return (
                        <div
                          key={idx}
                          style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
                        >
                          {item.images?.[0] && (
                            <img
                              src={item.images[0]}
                              alt={item.name}
                              style={{
                                width: '44px',
                                height: '56px',
                                objectFit: 'cover',
                                objectPosition: 'center top',
                                borderRadius: '6px',
                                flexShrink: 0
                              }}
                            />
                          )}
                          <div style={{ flexGrow: 1, fontSize: '12px' }}>
                            <div style={{ fontWeight: '600' }}>
                              {qty > 1 ? `${qty} × ` : ''}
                              {item.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                              {item.fabric} &bull; {item.selectedSize || 'Free Size'}
                              {item.addons?.stitchedBlouse && ' • Stitched Blouse'}
                              {item.addons?.fallPico && ' • Fall & Pico'}
                            </div>
                          </div>
                          <div
                            style={{ fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap' }}
                          >
                            ₹{(item.price * qty).toLocaleString('en-IN')}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Total & Address Summary */}
                  <div
                    style={{
                      borderTop: '1px dashed var(--md-sys-color-outline-variant)',
                      paddingTop: '10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '12px'
                    }}
                  >
                    <span style={{ color: 'var(--md-sys-color-outline)' }}>
                      Total ({getTotalCartUnits(order.items)}{' '}
                      {getTotalCartUnits(order.items) === 1 ? 'item' : 'items'}):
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

                  {/* Optional Stylist Help Link (Strictly support, not tracking) */}
                  {helpWaUrl && (
                    <a
                      href={helpWaUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        color: 'var(--md-sys-color-primary)',
                        textDecoration: 'none',
                        fontSize: '11px',
                        fontWeight: '600',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        paddingTop: '2px'
                      }}
                    >
                      <Icon name="whatsapp" size={13} color="#25D366" />
                      <span>Need Alteration or Order Help? Chat with Stylist</span>
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
