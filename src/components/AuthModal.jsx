import React, { useState } from 'react';
import Icon from './Icon';
import AlertDialog from './AlertDialog';
import { signInWithGoogle, isFirebaseConfigured } from '../services/firebase';
import { findCustomerByEmailFromDb, findCustomerByPhoneFromDb } from '../services/firestoreService';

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
  // Stages: 'login_choice', 'phone_setup', 'profile'
  const [stage, setStage] = useState(currentUser ? 'profile' : 'login_choice');
  const [googleUser, setGoogleUser] = useState(null);
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Address editing inside profile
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

  if (!isOpen) return null;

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

  // Google Sign-In Handler
  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      let gName = '';
      let gEmail = '';
      let gPhoto = '';
      let gUid = '';

      if (isFirebaseConfigured) {
        const result = await signInWithGoogle();
        const user = result.user;
        gName = user.displayName || 'Customer';
        gEmail = user.email || '';
        gPhoto = user.photoURL || '';
        gUid = user.uid || '';
      } else {
        // Smooth dev fallback if Firebase keys aren't set in .env yet
        gName = 'Priya Sharma';
        gEmail = 'priya.sharma@gmail.com';
        gPhoto = '';
      }

      // Check if user already exists in Firestore or localStorage registry by email
      let existingUser = null;
      try {
        existingUser = await findCustomerByEmailFromDb(gEmail);
      } catch (err) {
        console.warn('Firestore customer email lookup failed, falling back to local cache', err);
      }

      if (!existingUser) {
        const allUsers = JSON.parse(localStorage.getItem('sarita_users_registry') || '{}');
        existingUser = Object.values(allUsers).find(
          (u) => u.email && u.email.toLowerCase() === gEmail.toLowerCase()
        );
      }

      if (existingUser && existingUser.phone) {
        // Already registered with phone number -> Direct login!
        const updatedCustomer = gUid
          ? { ...existingUser, authUid: gUid, email: gEmail || existingUser.email }
          : existingUser;
        await onLogin({ phone: existingUser.phone, customer: updatedCustomer });
        setIsLoading(false);
        setStage('profile');
        onClose();
      } else {
        // First-time Google user -> Mandatory Phone Number Collection!
        setGoogleUser({ name: gName, email: gEmail, photoURL: gPhoto, authUid: gUid });
        setIsLoading(false);
        setStage('phone_setup');
      }
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      setIsLoading(false);
      showAlert(
        'Sign In Notice',
        error?.code === 'auth/popup-closed-by-user'
          ? 'Sign in window was closed. Please try again.'
          : error?.message || 'Unable to connect to Google account.',
        'warning'
      );
    }
  };

  // Mandatory Phone Number Submission for New Google Users
  const handleCompleteGoogleProfile = async (e) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      showAlert(
        'Invalid Mobile Number',
        'Please enter a valid 10-digit Indian mobile number for order delivery.',
        'warning'
      );
      return;
    }

    setIsLoading(true);
    try {
      // Check if phone is already registered in Firestore or localStorage
      let existing = null;
      try {
        existing = await findCustomerByPhoneFromDb(cleanPhone);
      } catch (err) {
        console.warn('Firestore phone lookup failed, checking local registry', err);
      }

      if (!existing) {
        const allUsers = JSON.parse(localStorage.getItem('sarita_users_registry') || '{}');
        existing = allUsers[cleanPhone] || null;
      }

      if (existing) {
        // Merge Google info with existing phone record
        const merged = {
          ...existing,
          authUid: googleUser?.authUid || existing.authUid || '',
          email: googleUser?.email || existing.email,
          name: existing.name || googleUser?.name,
          photoURL: googleUser?.photoURL || existing.photoURL
        };
        await onSignup(merged);
      } else {
        // Create fresh user profile with Google verified name/email + Phone
        const newCustomer = {
          id: `CID-${Math.floor(1000 + Math.random() * 9000)}`,
          authUid: googleUser?.authUid || '',
          name: googleUser?.name || 'Customer',
          email: googleUser?.email || '',
          phone: cleanPhone,
          photoURL: googleUser?.photoURL || null,
          address: null
        };
        await onSignup(newCustomer);
      }

      setStage('profile');
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  // Address Save Handler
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
      className="sf-modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 350,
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
          maxWidth: '450px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--md-elevation-4)',
          position: 'relative'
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

        {/* 1. LOGGED IN PROFILE VIEW */}
        {currentUser ? (
          <div>
            {/* Header Badge */}
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '22px' }}
            >
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.name}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    if (e.currentTarget.nextSibling) {
                      e.currentTarget.nextSibling.style.display = 'flex';
                    }
                  }}
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: 'var(--md-shape-full)',
                    objectFit: 'cover'
                  }}
                />
              ) : null}
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: 'var(--md-shape-full)',
                  backgroundColor: 'var(--md-sys-color-primary-container)',
                  color: 'var(--md-sys-color-on-primary-container)',
                  display: currentUser.photoURL ? 'none' : 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-serif)',
                  fontSize: '22px',
                  fontWeight: '700'
                }}
              >
                {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <h2
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '20px',
                    fontWeight: '700',
                    lineHeight: 1.2
                  }}
                >
                  {currentUser.name}
                </h2>
                <div
                  style={{
                    fontSize: '12px',
                    color: 'var(--md-sys-color-outline)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginTop: '2px'
                  }}
                >
                  <span
                    style={{
                      backgroundColor: 'var(--md-sys-color-secondary-container)',
                      color: 'var(--md-sys-color-on-secondary-container)',
                      padding: '2px 8px',
                      borderRadius: 'var(--md-shape-full)',
                      fontWeight: '700',
                      fontSize: '11px'
                    }}
                  >
                    {currentUser.id}
                  </span>
                  <span>&bull; +91 {currentUser.phone}</span>
                </div>
                {currentUser.email && (
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--md-sys-color-outline)',
                      marginTop: '2px'
                    }}
                  >
                    {currentUser.email}
                  </div>
                )}
              </div>
            </div>

            {/* Address Management Box */}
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
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {isEditingAddress
                    ? 'Cancel'
                    : currentUser.address
                      ? 'Edit Address'
                      : '+ Add Address'}
                </button>
              </div>

              {isEditingAddress ? (
                <form
                  onSubmit={handleAddressSave}
                  style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
                >
                  <input
                    type="text"
                    placeholder="Flat / House No., Building, Street Area"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    required
                    style={{
                      padding: '9px 12px',
                      borderRadius: 'var(--md-shape-sm)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      fontSize: '12px'
                    }}
                  />
                  <div className="sf-form-grid-2">
                    <input
                      type="text"
                      placeholder="City / Town"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                      style={{
                        padding: '9px 12px',
                        borderRadius: 'var(--md-shape-sm)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        fontSize: '12px'
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Pincode (6 digits)"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      required
                      maxLength={6}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 'var(--md-shape-sm)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        fontSize: '12px'
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="State (e.g. Maharashtra, Karnataka)"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 'var(--md-shape-sm)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      fontSize: '12px'
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: 'var(--md-sys-color-on-primary)',
                      border: 'none',
                      padding: '10px',
                      borderRadius: 'var(--md-shape-full)',
                      fontWeight: '600',
                      fontSize: '12px',
                      cursor: 'pointer',
                      marginTop: '4px'
                    }}
                  >
                    Save Address for 1-Click Checkout
                  </button>
                </form>
              ) : currentUser.address ? (
                <div
                  style={{
                    fontSize: '13px',
                    lineHeight: 1.5,
                    color: 'var(--md-sys-color-on-surface-variant)'
                  }}
                >
                  <div>{currentUser.address.addressLine}</div>
                  <div>
                    {currentUser.address.city}, {currentUser.address.stateName}{' '}
                    <strong>{currentUser.address.pincode}</strong>
                  </div>
                </div>
              ) : (
                <p
                  style={{
                    fontSize: '12px',
                    color: 'var(--md-sys-color-outline)',
                    lineHeight: 1.4
                  }}
                >
                  No address saved yet. Save your delivery destination for instant 1-click checkout.
                </p>
              )}
            </div>

            {/* My Orders Shortcut */}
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
                setStage('login_choice');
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
        ) : stage === 'phone_setup' ? (
          /* 2. MANDATORY PHONE NUMBER SETUP FOR GOOGLE USER */
          <div>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div
                style={{
                  width: '46px',
                  height: '46px',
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
                Welcome, {googleUser?.name}!
              </h2>
              <p
                style={{
                  fontSize: '12px',
                  color: 'var(--md-sys-color-outline)',
                  marginTop: '4px'
                }}
              >
                Please confirm your mobile number to enable order deliveries and WhatsApp dispatch
                updates.
              </p>
            </div>

            <form
              onSubmit={handleCompleteGoogleProfile}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <div>
                <label
                  style={{
                    fontSize: '12px',
                    fontWeight: '600',
                    display: 'block',
                    marginBottom: '6px'
                  }}
                >
                  Delivery Mobile Number (Mandatory) *
                </label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    borderRadius: 'var(--md-shape-sm)',
                    overflow: 'hidden',
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)'
                  }}
                >
                  <span
                    style={{
                      padding: '11px 12px',
                      backgroundColor: 'var(--md-sys-color-surface-container-high)',
                      fontSize: '13px',
                      fontWeight: '700',
                      color: 'var(--md-sys-color-on-surface)',
                      borderRight: '1px solid var(--md-sys-color-outline-variant)'
                    }}
                  >
                    +91
                  </span>
                  <input
                    type="tel"
                    placeholder="Enter 10-digit number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    required
                    autoFocus
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      border: 'none',
                      outline: 'none',
                      fontSize: '14px',
                      letterSpacing: '1px',
                      fontWeight: '600'
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  borderRadius: 'var(--md-shape-sm)',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '11px',
                  color: 'var(--md-sys-color-outline)'
                }}
              >
                <Icon name="shield" size={14} color="var(--md-sys-color-primary)" />
                <span>
                  Your number is used strictly for delivery dispatch and order coordination.
                </span>
              </div>

              <button
                type="submit"
                disabled={phone.length < 10}
                style={{
                  backgroundColor:
                    phone.length >= 10
                      ? 'var(--md-sys-color-primary)'
                      : 'var(--md-sys-color-outline-variant)',
                  color: phone.length >= 10 ? '#ffffff' : 'var(--md-sys-color-outline)',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 'var(--md-shape-full)',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: phone.length >= 10 ? 'pointer' : 'not-allowed',
                  marginTop: '6px',
                  boxShadow: phone.length >= 10 ? 'var(--md-elevation-1)' : 'none'
                }}
              >
                Complete Profile & Continue
              </button>
            </form>
          </div>
        ) : (
          /* 3. PRIMARY LOGIN CHOICE (GOOGLE 1-TAP + OPTIONAL DIRECT MOBILE) */
          <div>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div
                style={{
                  width: '46px',
                  height: '46px',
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
                Sign In to Sarita Fashions
              </h2>
              <p
                style={{
                  fontSize: '12px',
                  color: 'var(--md-sys-color-outline)',
                  marginTop: '4px'
                }}
              >
                Access your orders, saved delivery addresses, and wishlist.
              </p>
            </div>

            {/* 1-Tap Google Sign-In Button */}
            <button
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: 'var(--md-shape-full)',
                backgroundColor: '#ffffff',
                color: '#3c4043',
                border: '1px solid #dadce0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                boxShadow: '0 1px 2px rgba(60,64,67,0.1)',
                transition: 'background-color 0.2s ease',
                marginBottom: '18px'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8f9fa')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
            >
              {/* Google 4-Color SVG Logo */}
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{isLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                justifyContent: 'center',
                fontSize: '11px',
                color: 'var(--md-sys-color-outline)'
              }}
            >
              <Icon name="shield" size={14} color="var(--md-sys-color-primary)" />
              <span>Fast 1-click verified login. Delivery phone verified upon first sign-in.</span>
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
