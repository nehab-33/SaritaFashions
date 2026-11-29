import React, { useState } from 'react';
import Icon from './Icon';
import AlertDialog from './AlertDialog';

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem,
  onClearCart,
  currentUser,
  onOpenAuth
}) {
  if (!isOpen) return null;

  const [deliveryPincode, setDeliveryPincode] = useState(currentUser?.address?.pincode || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [addressLine, setAddressLine] = useState(currentUser?.address?.addressLine || '');
  const [orderPlaced, setOrderPlaced] = useState(false);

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

  const subtotal = cartItems.reduce((acc, item) => acc + item.price, 0);
  const shipping = subtotal >= 3000 || subtotal === 0 ? 0 : 150;
  const total = subtotal + shipping;

  const handleWhatsAppCheckout = () => {
    if (cartItems.length === 0) return;
    const itemList = cartItems
      .map((item, idx) => `${idx + 1}. ${item.name} - ₹${item.price}`)
      .join('\n');

    const msg = `*NEW ORDER from Aura Boutique Website*\nName: ${customerName || 'Customer'}\nPhone: ${customerPhone || 'Not provided'}\nPincode: ${deliveryPincode || 'Check delivery'}\n\n*Items:*\n${itemList}\n\n*Total Amount: ₹${total.toLocaleString('en-IN')}*\nPlease confirm availability & share UPI QR for payment.`;

    window.open(`https://wa.me/919876543210?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleDirectCheckout = () => {
    if (!customerName || !customerPhone) {
      showAlert(
        'Missing Details',
        'Please enter your Full Name and Phone Number to proceed with checkout.',
        'warning'
      );
      return;
    }
    setOrderPlaced(true);
    setTimeout(() => {
      onClearCart();
      setOrderPlaced(false);
      showAlert(
        'Order Received!',
        'Thank you! Your simulated boutique order has been placed. You will receive an instant dispatch update.',
        'success',
        () => onClose()
      );
    }, 1800);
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
          maxWidth: '440px',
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
            padding: '20px',
            borderBottom: '1px solid var(--md-sys-color-outline-variant)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="bag" size={20} color="var(--md-sys-color-primary)" />
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '18px', fontWeight: '700' }}>
              Your Bag ({cartItems.length})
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
            gap: '14px'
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
                    <h4 style={{ fontSize: '13px', fontWeight: '600', maxWidth: '180px' }}>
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

        {/* Checkout & WhatsApp Section */}
        {cartItems.length > 0 && (
          <div
            style={{
              padding: '20px',
              borderTop: '1px solid var(--md-sys-color-outline-variant)',
              backgroundColor: 'var(--md-sys-color-surface-container-lowest)'
            }}
          >
            {/* Quick Customer Details Input or Profile badge */}
            {currentUser ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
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
                placeholder="Phone (for WhatsApp) *"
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
                marginBottom: '12px'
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

            {/* Bill Summary */}
            <div
              style={{
                fontSize: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                marginBottom: '14px'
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
                <span>Shipping</span>
                <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
              </div>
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
                onClick={handleDirectCheckout}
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
                  gap: '8px'
                }}
              >
                <Icon name="lock" size={16} color="var(--md-sys-color-on-primary)" />
                <span>
                  {orderPlaced ? 'Processing Payment...' : 'Instant Pay (UPI / Cards / NetBanking)'}
                </span>
              </button>

              <button
                onClick={handleWhatsAppCheckout}
                style={{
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
                <Icon name="whatsapp" size={17} color="#ffffff" />
                <span>Checkout via WhatsApp</span>
              </button>
            </div>
          </div>
        )}
      </div>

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
