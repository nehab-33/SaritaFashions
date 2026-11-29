import React, { useState } from 'react';
import Icon from './Icon';
import AlertDialog from './AlertDialog';

export default function AuthModal({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onSignup,
  onLogout,
  onSaveAddress,
  orders = [],
  onOpenOrders
}) {
  if (!isOpen) return null;

  const [mode, setMode] = useState('login'); // 'login', 'signup', 'profile'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine, setAddressLine] = useState(currentUser?.address?.addressLine || '');
  const [city, setCity] = useState(currentUser?.address?.city || '');
  const [pincode, setPincode] = useState(currentUser?.address?.pincode || '');
  const [stateName, setStateName] = useState(currentUser?.address?.stateName || '');
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  // Themed alert dialog state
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

  // If user is already logged in, show profile/address mode by default
  const isProfileMode = Boolean(currentUser) || mode === 'profile';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'signup') {
      if (!name.trim() || !phone.trim()) {
        showAlert('Missing Details', 'Please provide both your Name and Phone Number.', 'warning');
        return;
      }
      onSignup({
        id: `CID-${Math.floor(1000 + Math.random() * 9000)}`,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: addressLine ? { addressLine, city, pincode, stateName } : null
      });
      onClose();
    } else if (mode === 'login') {
      if (!phone.trim()) {
        showAlert(
          'Sign In Required',
          'Please enter your registered 10-digit mobile number.',
          'warning'
        );
        return;
      }
      const result = onLogin({
        phone: phone.trim()
      });
      if (!result?.success) {
        showAlert(
          'Account Not Found',
          'This mobile number is not registered yet. Please create a new profile with your name.',
          'warning',
          () => setMode('signup')
        );
        return;
      }
      onClose();
    }
  };

  const handleAddressSave = (e) => {
    e.preventDefault();
    if (!addressLine.trim() || !pincode.trim() || !city.trim()) {
      showAlert(
        'Incomplete Address',
        'Please fill in Street Address, City, and Pincode.',
        'warning'
      );
      return;
    }
    onSaveAddress({
      addressLine: addressLine.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      stateName: stateName.trim()
    });
    setIsEditingAddress(false);
  };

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
        zIndex: 350,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--md-sys-color-surface)',
          borderRadius: 'var(--md-shape-xl)',
          maxWidth: '460px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--md-elevation-4)',
          position: 'relative',
          padding: '28px'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '18px',
            right: '18px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--md-sys-color-on-surface)'
          }}
        >
          <Icon name="close" size={20} />
        </button>

        {/* LOGGED IN / PROFILE VIEW */}
        {isProfileMode && currentUser ? (
          <div>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}
            >
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: 'var(--md-shape-full)',
                  backgroundColor: 'var(--md-sys-color-primary-container)',
                  color: 'var(--md-sys-color-on-primary-container)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  fontWeight: '700'
                }}
              >
                {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <h3
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '20px',
                    fontWeight: '700',
                    color: 'var(--md-sys-color-on-surface)'
                  }}
                >
                  {currentUser.name}
                </h3>
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--md-sys-color-primary)',
                    fontWeight: '600'
                  }}
                >
                  ID: {currentUser.id} &bull; {currentUser.phone}
                </span>
              </div>
            </div>

            {/* Saved Delivery Address Section */}
            <div
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                borderRadius: 'var(--md-shape-lg)',
                padding: '16px',
                marginBottom: '20px',
                border: '1px solid var(--md-sys-color-outline-variant)'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '10px'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '13px',
                    fontWeight: '700'
                  }}
                >
                  <Icon name="location" size={16} color="var(--md-sys-color-primary)" />
                  <span>Saved Delivery Address</span>
                </div>
                <button
                  onClick={() => setIsEditingAddress(!isEditingAddress)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--md-sys-color-primary)',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  {isEditingAddress ? 'Cancel' : currentUser.address ? 'Edit' : '+ Add Address'}
                </button>
              </div>

              {isEditingAddress ? (
                <form
                  onSubmit={handleAddressSave}
                  style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
                >
                  <input
                    type="text"
                    placeholder="Flat / House No., Street, Area *"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    required
                    style={{
                      padding: '9px 12px',
                      borderRadius: 'var(--md-shape-sm)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      fontSize: '13px'
                    }}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder="City *"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                      style={{
                        padding: '9px 12px',
                        borderRadius: 'var(--md-shape-sm)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        fontSize: '13px'
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Pincode (6 digits) *"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      required
                      style={{
                        padding: '9px 12px',
                        borderRadius: 'var(--md-shape-sm)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        fontSize: '13px'
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="State (e.g. Maharashtra)"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 'var(--md-shape-sm)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      fontSize: '13px'
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: 'white',
                      border: 'none',
                      borderRadius: 'var(--md-shape-full)',
                      padding: '9px',
                      fontWeight: '600',
                      fontSize: '12px',
                      cursor: 'pointer',
                      marginTop: '4px'
                    }}
                  >
                    Save Address
                  </button>
                </form>
              ) : currentUser.address?.addressLine ? (
                <div
                  style={{
                    fontSize: '13px',
                    lineHeight: 1.5,
                    color: 'var(--md-sys-color-on-surface-variant)'
                  }}
                >
                  <p>{currentUser.address.addressLine}</p>
                  <p>
                    {currentUser.address.city}, {currentUser.address.stateName} -{' '}
                    <strong>{currentUser.address.pincode}</strong>
                  </p>
                </div>
              ) : (
                <p style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
                  No address saved yet. Save your shipping address for 1-click checkout.
                </p>
              )}
            </div>

            {/* My Orders Section */}
            <div
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-low)',
                borderRadius: 'var(--md-shape-lg)',
                padding: '16px',
                marginBottom: '16px',
                border: '1px solid var(--md-sys-color-outline-variant)'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '13px',
                    fontWeight: '700'
                  }}
                >
                  <Icon name="bag" size={16} color="var(--md-sys-color-primary)" />
                  <span>My Orders</span>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    if (onOpenOrders) onOpenOrders();
                  }}
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                    borderRadius: 'var(--md-shape-full)',
                    padding: '3px 10px',
                    fontSize: '11px',
                    fontWeight: '700',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {orders.length} {orders.length === 1 ? 'Order' : 'Orders'} &bull; View All
                </button>
              </div>

              {orders.length === 0 ? (
                <p
                  style={{
                    fontSize: '12px',
                    color: 'var(--md-sys-color-outline)',
                    lineHeight: 1.4
                  }}
                >
                  You have no active orders yet. Orders you place will be tracked here with live
                  status.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--md-sys-color-on-surface)' }}>
                    Latest: <strong>#{orders[0]?.orderId}</strong> &bull; ₹
                    {orders[0]?.totalAmount?.toLocaleString('en-IN')} (
                    {orders[0]?.status || 'Confirmed'})
                  </div>
                  <button
                    onClick={() => {
                      onClose();
                      if (onOpenOrders) onOpenOrders();
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--md-sys-color-primary)',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      textAlign: 'left',
                      padding: 0
                    }}
                  >
                    Click to view full receipt &amp; tracking &rarr;
                  </button>
                </div>
              )}
            </div>

            {/* Logout Action */}
            <button
              onClick={() => {
                onLogout();
                onClose();
              }}
              style={{
                width: '100%',
                padding: '11px',
                borderRadius: 'var(--md-shape-full)',
                backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                color: 'var(--md-sys-color-on-surface)',
                border: '1px solid var(--md-sys-color-outline-variant)',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Icon name="logout" size={16} />
              <span>Log Out</span>
            </button>
          </div>
        ) : (
          /* LOGIN OR SIGNUP FORM */
          <div>
            <div style={{ textAlign: 'center', marginBottom: '22px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: 'var(--md-shape-full)',
                  backgroundColor: 'var(--md-sys-color-primary-container)',
                  color: 'var(--md-sys-color-on-primary-container)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '10px'
                }}
              >
                <Icon name="user" size={22} />
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '22px',
                  fontWeight: '700',
                  color: 'var(--md-sys-color-on-surface)'
                }}
              >
                {mode === 'login' ? 'Welcome Back' : 'Create Customer Profile'}
              </h2>
              <p
                style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)', marginTop: '4px' }}
              >
                {mode === 'login'
                  ? 'Sign in to access your saved address, bag, and orders'
                  : 'Get your unique Customer ID for 1-click checkout'}
              </p>
            </div>

            {/* Mode Switch Tabs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                backgroundColor: 'var(--md-sys-color-surface-container-high)',
                borderRadius: 'var(--md-shape-full)',
                padding: '3px',
                marginBottom: '20px'
              }}
            >
              <button
                type="button"
                onClick={() => setMode('login')}
                style={{
                  padding: '8px',
                  borderRadius: 'var(--md-shape-full)',
                  border: 'none',
                  backgroundColor:
                    mode === 'login'
                      ? 'var(--md-sys-color-surface-container-lowest)'
                      : 'transparent',
                  fontWeight: mode === 'login' ? '700' : '500',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: mode === 'login' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                style={{
                  padding: '8px',
                  borderRadius: 'var(--md-shape-full)',
                  border: 'none',
                  backgroundColor:
                    mode === 'signup'
                      ? 'var(--md-sys-color-surface-container-lowest)'
                      : 'transparent',
                  fontWeight: mode === 'signup' ? '700' : '500',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: mode === 'signup' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                }}
              >
                New Customer
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              {mode === 'signup' && (
                <div>
                  <label
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      display: 'block',
                      marginBottom: '4px'
                    }}
                  >
                    Full Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ananya Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 'var(--md-shape-sm)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      fontSize: '13px'
                    }}
                  />
                </div>
              )}

              <div>
                <label
                  style={{
                    fontSize: '12px',
                    fontWeight: '600',
                    display: 'block',
                    marginBottom: '4px'
                  }}
                >
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 'var(--md-shape-sm)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    fontSize: '13px'
                  }}
                />
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      display: 'block',
                      marginBottom: '4px'
                    }}
                  >
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="For order receipts"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 'var(--md-shape-sm)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      fontSize: '13px'
                    }}
                  />
                </div>
              )}

              <button
                type="submit"
                style={{
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: 'var(--md-sys-color-on-primary)',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 'var(--md-shape-full)',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: 'pointer',
                  marginTop: '8px',
                  boxShadow: 'var(--md-elevation-1)'
                }}
              >
                {mode === 'login' ? 'Sign In to Profile' : 'Create Profile & Get Customer ID'}
              </button>
            </form>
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
