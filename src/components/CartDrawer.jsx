import React, { useState } from 'react';
import Icon from './Icon';
import AlertDialog from './AlertDialog';
import UpiPaymentModal from './UpiPaymentModal';
import { sendOrderToTelegram } from '../services/telegramService';

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem,
  onClearCart,
  currentUser,
  onOpenAuth,
  onOrderCompleted
}) {
  if (!isOpen) return null;

  const [deliveryPincode, setDeliveryPincode] = useState(currentUser?.address?.pincode || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [addressLine, setAddressLine] = useState(currentUser?.address?.addressLine || '');
  const [paymentMethod, setPaymentMethod] = useState('UPI'); // 'UPI' or 'COD'
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [activeUpiOrder, setActiveUpiOrder] = useState(null);

  // Themed Alert state
  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: () => setAlertConfig((prev) => ({ ...prev, isOpen: false }))
  });

  const showAlert = (title, message, type = 'info', onConfirm = null) => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: () => {
        setAlertConfig((prev) => ({ ...prev, isOpen: false }));
        if (onConfirm) onConfirm();
      }
    });
  };

  // Sync with currentUser whenever they log in or change profile
  React.useEffect(() => {
    if (currentUser) {
      if (currentUser.name) setCustomerName(currentUser.name);
      if (currentUser.phone) setCustomerPhone(currentUser.phone);
      if (currentUser.address) {
        setAddressLine(currentUser.address.addressLine || '');
        setDeliveryPincode(currentUser.address.pincode || '');
      }
    }
  }, [currentUser]);

  // Check if any item in cart has custom stitching add-on
  const hasCustomStitching = cartItems.some((item) => item.addons?.stitchedBlouse === true);

  // Bill calculations
  const subtotal = cartItems.reduce((acc, item) => acc + item.price, 0);
  const shipping = subtotal >= 3000 || subtotal === 0 ? 0 : 150;
  const codFee = paymentMethod === 'COD' ? 60 : 0;
  const total = subtotal + shipping + codFee;

  const validateCustomerDetails = () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      showAlert(
        'Missing Details',
        'Please enter your Full Name and Mobile Number to proceed.',
        'warning'
      );
      return false;
    }
    if (!addressLine.trim() || !deliveryPincode.trim()) {
      showAlert(
        'Delivery Address Required',
        'Please fill in your Delivery Address and 6-digit Pincode.',
        'warning'
      );
      return false;
    }
    return true;
  };

  // Handle Order Placement (UPI or COD)
  const handleProceedToPayment = () => {
    if (!validateCustomerDetails()) return;

    const generatedOrderId = `AUR-${Math.floor(1000 + Math.random() * 9000)}`;

    const currentOrder = {
      orderId: generatedOrderId,
      customerId: currentUser?.id || 'CID-GUEST',
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      address: `${addressLine.trim()}, Pincode: ${deliveryPincode.trim()}`,
      items: cartItems,
      subtotal,
      shipping,
      codFee,
      totalAmount: total,
      paymentMethod,
      date: new Date().toISOString()
    };

    if (paymentMethod === 'UPI') {
      // Launch Dynamic UPI QR Modal
      setActiveUpiOrder(currentOrder);
    } else {
      // Cash on Delivery Order Flow
      setOrderPlaced(true);

      // Automated Telegram notification dispatched immediately
      sendOrderToTelegram({
        ...currentOrder,
        status: 'Confirmed (COD)',
        paymentStatus: 'Pending (Cash on Delivery)'
      });

      setTimeout(() => {
        setOrderPlaced(false);
        onClearCart();
        if (onOrderCompleted) {
          onOrderCompleted({
            ...currentOrder,
            status: 'Confirmed (COD)',
            paymentStatus: 'Pending (Cash on Delivery)'
          });
        }
        showAlert(
          'COD Order Confirmed!',
          `Your Cash on Delivery order #${generatedOrderId} for ₹${total.toLocaleString(
            'en-IN'
          )} has been placed and dispatched to the boutique via Telegram! Please keep exact cash ready upon delivery.`,
          'success',
          () => onClose()
        );
      }, 1400);
    }
  };

  const handleUpiPaymentSuccess = (paymentMeta) => {
    const completedOrder = {
      ...activeUpiOrder,
      status: 'Paid & Confirmed',
      paymentStatus: 'Paid via UPI',
      utr: paymentMeta.utr,
      note: paymentMeta.note
    };

    // Automated Telegram notification dispatched immediately upon payment confirmation
    sendOrderToTelegram(completedOrder);

    onClearCart();
    if (onOrderCompleted) {
      onOrderCompleted(completedOrder);
    }
    showAlert(
      'Payment Received!',
      `Thank you! Order #${paymentMeta.orderId} for ₹${paymentMeta.amount.toLocaleString(
        'en-IN'
      )} has been verified and dispatched to the boutique via Telegram.`,
      'success',
      () => onClose()
    );
  };

  const handleWhatsAppCheckout = () => {
    if (cartItems.length === 0) return;
    const itemList = cartItems
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.name} - ₹${item.price}${
            item.addons?.stitchedBlouse ? ' (+Custom Blouse Stitching)' : ''
          }${item.addons?.fallPico ? ' (+Fall & Pico)' : ''}`
      )
      .join('\n');

    const msg = `*NEW INQUIRY / ORDER from Aura Boutique Website*\nName: ${
      customerName || 'Customer'
    }\nPhone: ${customerPhone || 'Not provided'}\nAddress: ${addressLine || 'Not provided'}, Pincode: ${
      deliveryPincode || 'Check delivery'
    }\nPayment Mode: ${paymentMethod}\n\n*Items:*\n${itemList}\n\n*Total Amount: ₹${total.toLocaleString(
      'en-IN'
    )}*\nPlease confirm dispatch availability.`;

    window.open(`https://wa.me/919876543210?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)',
        zIndex: 250,
        display: 'flex',
        justifyContent: 'flex-end'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '450px',
          height: '100%',
          backgroundColor: 'var(--md-sys-color-surface)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--md-elevation-4)',
          animation: 'slideIn 0.3s ease'
        }}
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
              Shopping Bag ({cartItems.length})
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

        {/* Drawer Items List */}
        <div
          style={{
            flexGrow: 1,
            overflowY: 'auto',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          {cartItems.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 0',
                color: 'var(--md-sys-color-outline)'
              }}
            >
              <Icon
                name="bag"
                size={48}
                color="var(--md-sys-color-outline)"
                style={{ marginBottom: '8px' }}
              />
              <p>Your bag is currently empty.</p>
              <p style={{ fontSize: '12px', marginTop: '6px' }}>
                Pick a handwoven saree or dress to get started.
              </p>
            </div>
          ) : (
            cartItems.map((item, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  gap: '12px',
                  padding: '12px',
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  borderRadius: 'var(--md-shape-md)'
                }}
              >
                <img
                  src={item.images[0]}
                  alt={item.name}
                  style={{
                    width: '64px',
                    height: '80px',
                    objectFit: 'cover',
                    borderRadius: 'var(--md-shape-sm)'
                  }}
                />
                <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <h4 style={{ fontSize: '13px', fontWeight: '600', maxWidth: '190px' }}>
                      {item.name}
                    </h4>
                    <button
                      onClick={() => onRemoveItem(index)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--md-sys-color-outline)'
                      }}
                    >
                      <Icon name="delete" size={16} color="var(--md-sys-color-outline)" />
                    </button>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                    {item.fabric}
                  </span>
                  {item.addons?.stitchedBlouse && (
                    <span
                      style={{
                        fontSize: '10px',
                        color: 'var(--md-sys-color-primary)',
                        fontWeight: '600'
                      }}
                    >
                      + Stitched Blouse
                    </span>
                  )}
                  {item.addons?.fallPico && (
                    <span style={{ fontSize: '10px', color: '#188038', fontWeight: '500' }}>
                      + Saree Fall &amp; Pico
                    </span>
                  )}
                  <div
                    style={{
                      marginTop: 'auto',
                      fontWeight: '700',
                      fontSize: '14px',
                      color: 'var(--md-sys-color-primary)'
                    }}
                  >
                    ₹{item.price.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Checkout & Payment Section */}
        {cartItems.length > 0 && (
          <div
            style={{
              padding: '18px 20px',
              borderTop: '1px solid var(--md-sys-color-outline-variant)',
              backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              maxHeight: '62vh',
              overflowY: 'auto'
            }}
          >
            {/* Quick Customer Profile badge */}
            {currentUser ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 10px',
                  backgroundColor: 'var(--md-sys-color-primary-container)',
                  color: 'var(--md-sys-color-on-primary-container)',
                  borderRadius: 'var(--md-shape-sm)',
                  fontSize: '11px',
                  fontWeight: '600',
                  marginBottom: '10px'
                }}
              >
                <span>
                  Logged in as <strong>{currentUser.name}</strong> ({currentUser.id})
                </span>
                <button
                  onClick={onOpenAuth}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--md-sys-color-primary)',
                    fontWeight: '700',
                    cursor: 'pointer',
                    fontSize: '11px'
                  }}
                >
                  Manage Address
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  backgroundColor: 'var(--md-sys-color-surface-container-high)',
                  borderRadius: 'var(--md-shape-sm)',
                  fontSize: '11px',
                  marginBottom: '10px'
                }}
              >
                <span>Have an account?</span>
                <button
                  onClick={onOpenAuth}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--md-sys-color-primary)',
                    fontWeight: '700',
                    cursor: 'pointer',
                    fontSize: '11px'
                  }}
                >
                  Sign In for 1-Click Fill
                </button>
              </div>
            )}

            {/* Delivery Inputs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                marginBottom: '8px'
              }}
            >
              <input
                type="text"
                placeholder="Full Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--md-shape-sm)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  fontSize: '12px'
                }}
              />
              <input
                type="text"
                placeholder="Mobile (WhatsApp) *"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--md-shape-sm)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  fontSize: '12px'
                }}
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '2fr 1fr',
                gap: '8px',
                marginBottom: '14px'
              }}
            >
              <input
                type="text"
                placeholder="Delivery Address *"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--md-shape-sm)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  fontSize: '12px'
                }}
              />
              <input
                type="text"
                placeholder="Pincode *"
                value={deliveryPincode}
                onChange={(e) => setDeliveryPincode(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--md-shape-sm)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  fontSize: '12px'
                }}
              />
            </div>

            {/* Payment Method Selector (UPI vs COD) */}
            <div style={{ marginBottom: '14px' }}>
              <label
                style={{
                  fontSize: '12px',
                  fontWeight: '700',
                  color: 'var(--md-sys-color-on-surface)',
                  display: 'block',
                  marginBottom: '8px'
                }}
              >
                Select Payment Method:
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {/* UPI Option */}
                <div
                  onClick={() => setPaymentMethod('UPI')}
                  style={{
                    border:
                      paymentMethod === 'UPI'
                        ? '2px solid var(--md-sys-color-primary)'
                        : '1px solid var(--md-sys-color-outline-variant)',
                    backgroundColor:
                      paymentMethod === 'UPI'
                        ? 'var(--md-sys-color-surface-container-low)'
                        : 'transparent',
                    borderRadius: 'var(--md-shape-md)',
                    padding: '10px 12px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'UPI'}
                      onChange={() => setPaymentMethod('UPI')}
                    />
                    <span style={{ fontSize: '12px', fontWeight: '700' }}>UPI / QR Pay</span>
                  </div>
                  <span style={{ fontSize: '10px', color: '#188038', paddingLeft: '20px' }}>
                    100% Free Shipping
                  </span>
                </div>

                {/* COD Option */}
                <div
                  onClick={() => {
                    if (hasCustomStitching) {
                      showAlert(
                        'COD Not Allowed',
                        'Custom-tailored and bespoke stitched blouse orders require prepaid UPI payment.',
                        'warning'
                      );
                      return;
                    }
                    setPaymentMethod('COD');
                  }}
                  style={{
                    border:
                      paymentMethod === 'COD'
                        ? '2px solid var(--md-sys-color-primary)'
                        : '1px solid var(--md-sys-color-outline-variant)',
                    backgroundColor:
                      paymentMethod === 'COD'
                        ? 'var(--md-sys-color-surface-container-low)'
                        : 'transparent',
                    borderRadius: 'var(--md-shape-md)',
                    padding: '10px 12px',
                    cursor: hasCustomStitching ? 'not-allowed' : 'pointer',
                    opacity: hasCustomStitching ? 0.6 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'COD'}
                      disabled={hasCustomStitching}
                      onChange={() => setPaymentMethod('COD')}
                    />
                    <span style={{ fontSize: '12px', fontWeight: '700' }}>Cash on Delivery</span>
                  </div>
                  <span
                    style={{
                      fontSize: '10px',
                      color: hasCustomStitching ? '#d93025' : 'var(--md-sys-color-outline)',
                      paddingLeft: '20px'
                    }}
                  >
                    {hasCustomStitching ? 'Disabled (Custom Stitch)' : '+₹60 Handling Fee'}
                  </span>
                </div>
              </div>
            </div>

            {/* Bill Summary */}
            <div
              style={{
                fontSize: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                marginBottom: '14px',
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                padding: '12px',
                borderRadius: 'var(--md-shape-md)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: shipping === 0 ? '#188038' : 'inherit'
                }}
              >
                <span>Express Shipping</span>
                <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
              </div>
              {paymentMethod === 'COD' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#c25e00' }}>
                  <span>COD Handling Charge</span>
                  <span>+₹{codFee}</span>
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: '700',
                  fontSize: '15px',
                  borderTop: '1px dashed var(--md-sys-color-outline-variant)',
                  paddingTop: '8px',
                  marginTop: '4px'
                }}
              >
                <span>Total Amount</span>
                <span>₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Checkout Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                disabled={orderPlaced}
                onClick={handleProceedToPayment}
                style={{
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: 'var(--md-sys-color-on-primary)',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 'var(--md-shape-full)',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: 'var(--md-elevation-1)'
                }}
              >
                <Icon name={paymentMethod === 'UPI' ? 'spa' : 'truck'} size={17} color="#ffffff" />
                <span>
                  {orderPlaced
                    ? 'Confirming COD Order...'
                    : paymentMethod === 'UPI'
                      ? `Pay ₹${total.toLocaleString('en-IN')} via UPI / Dynamic QR`
                      : `Place Cash on Delivery Order (₹${total.toLocaleString('en-IN')})`}
                </span>
              </button>

              <button
                onClick={handleWhatsAppCheckout}
                style={{
                  backgroundColor: '#25D366',
                  color: '#ffffff',
                  border: 'none',
                  padding: '10px',
                  borderRadius: 'var(--md-shape-full)',
                  fontWeight: '600',
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Icon name="whatsapp" size={16} color="#ffffff" />
                <span>Order Inquiry via WhatsApp</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic UPI QR Modal */}
      <UpiPaymentModal
        isOpen={Boolean(activeUpiOrder)}
        onClose={() => setActiveUpiOrder(null)}
        orderDetails={activeUpiOrder}
        onPaymentSuccess={handleUpiPaymentSuccess}
      />

      {/* Themed Alert Dialog */}
      <AlertDialog
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={alertConfig.onConfirm}
      />
    </div>
  );
}
