import React, { useState } from 'react';
import Icon from './Icon';

export default function UpiPaymentModal({
  isOpen,
  onClose,
  orderDetails,
  onPaymentSuccess,
  storeSettings
}) {
  const [copied, setCopied] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  if (!isOpen || !orderDetails) return null;

  // Dynamic boutique VPA / UPI ID configurable via Boutique Admin Dashboard or .env
  const upiId = (storeSettings?.upiId || import.meta.env.VITE_BOUTIQUE_UPI_ID || '').trim();
  const isUpiConfigured = upiId.includes('@');
  const merchantName = storeSettings?.merchantName || 'Sarita Fashions';
  const amount = orderDetails.totalAmount;
  const orderId = orderDetails.orderId;
  const customerId = orderDetails.customerId || 'GUEST';
  const customerName = orderDetails.customerName || 'Customer';

  // Transaction note under 50 characters for NPCI bank limits
  // e.g. "ORD-9842 CID-104 Ananya"
  const cleanCustomerName = customerName.split(' ')[0];
  const transactionNote = `${orderId} ${customerId} ${cleanCustomerName}`.slice(0, 48);

  // Standard NPCI UPI URI string
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    merchantName
  )}&am=${amount}&cu=INR&tn=${encodeURIComponent(transactionNote)}`;

  // High-reliability vector QR code generator endpoint
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(
    upiUri
  )}`;

  const handleCopyUPI = () => {
    navigator.clipboard?.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleConfirmPaid = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      onPaymentSuccess({
        orderId,
        method: 'UPI',
        utr: utrNumber.trim() || 'Verified by Customer',
        note: transactionNote,
        amount
      });
      onClose();
    }, 1200);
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
        backdropFilter: 'blur(6px)',
        zIndex: 450,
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
          maxWidth: '440px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: 'var(--md-elevation-4)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--md-sys-color-on-surface)'
          }}
        >
          <Icon name="close" size={20} />
        </button>

        {/* Header */}
        <span
          style={{
            fontSize: '11px',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '1.2px',
            color: 'var(--md-sys-color-primary)',
            marginBottom: '4px'
          }}
        >
          Scan &bull; Pay &bull; Complete
        </span>

        <h3
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '22px',
            fontWeight: '700',
            color: 'var(--md-sys-color-on-surface)'
          }}
        >
          Pay ₹{amount.toLocaleString('en-IN')} via UPI
        </h3>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'var(--md-sys-color-primary-container)',
            color: 'var(--md-sys-color-on-primary-container)',
            padding: '4px 12px',
            borderRadius: 'var(--md-shape-full)',
            fontSize: '11px',
            fontWeight: '700',
            marginTop: '6px',
            marginBottom: '16px'
          }}
        >
          <span>Order Ref: {orderId}</span>
          <span>&bull;</span>
          <span>{customerId}</span>
        </div>

        {!isUpiConfigured ? (
          <div
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              border: '1px solid var(--md-sys-color-outline-variant)',
              borderRadius: 'var(--md-shape-lg)',
              padding: '20px',
              marginTop: '8px',
              fontSize: '13px',
              color: 'var(--md-sys-color-on-surface-variant)',
              lineHeight: 1.5
            }}
          >
            <strong
              style={{
                display: 'block',
                marginBottom: '6px',
                color: 'var(--md-sys-color-primary)'
              }}
            >
              UPI Checkout Not Configured
            </strong>
            Set <code>VITE_BOUTIQUE_UPI_ID</code> in <code>.env</code> or configure your Boutique
            UPI ID inside <code>/admin</code> Settings.
          </div>
        ) : (
          <>
            {/* Dynamic QR Code Card */}
            <div
              style={{
                backgroundColor: '#ffffff',
                padding: '14px',
                borderRadius: 'var(--md-shape-lg)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                border: '1px solid var(--md-sys-color-outline-variant)',
                marginBottom: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center'
              }}
            >
              <img
                src={qrCodeUrl}
                alt="UPI QR Code"
                style={{ width: '210px', height: '210px', display: 'block', borderRadius: '4px' }}
              />

              <div
                style={{
                  fontSize: '11px',
                  fontWeight: '600',
                  color: '#444',
                  marginTop: '10px',
                  backgroundColor: '#f5f5f5',
                  padding: '4px 10px',
                  borderRadius: 'var(--md-shape-sm)',
                  width: '100%',
                  wordBreak: 'break-all'
                }}
              >
                Ref Note: {transactionNote}
              </div>
            </div>

            {/* Mobile Direct UPI Intent Button (1-Tap on phones) */}
            <a
              href={upiUri}
              style={{
                width: '100%',
                backgroundColor: '#1a73e8',
                color: '#ffffff',
                borderRadius: 'var(--md-shape-full)',
                padding: '12px',
                fontSize: '13px',
                fontWeight: '600',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                marginBottom: '12px',
                boxShadow: 'var(--md-elevation-1)'
              }}
            >
              <Icon name="spa" size={17} color="#ffffff" />
              <span>Tap to Pay on Mobile (GPay / PhonePe / Paytm)</span>
            </a>

            {/* UPI ID Copy Field */}
            <div
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: 'var(--md-sys-color-surface-container-high)',
                padding: '8px 14px',
                borderRadius: 'var(--md-shape-sm)',
                fontSize: '12px',
                marginBottom: '16px'
              }}
            >
              <span style={{ color: 'var(--md-sys-color-on-surface-variant)', fontWeight: '500' }}>
                UPI ID: <strong>{upiId}</strong>
              </span>
              <button
                onClick={handleCopyUPI}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--md-sys-color-primary)',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontSize: '11px'
                }}
              >
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            {/* UTR / Transaction Reference Input & Confirm Button */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input
                type="text"
                placeholder="Enter 12-digit UPI Ref / UTR No. (Optional)"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--md-shape-sm)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  fontSize: '12px',
                  textAlign: 'center'
                }}
              />

              <button
                onClick={handleConfirmPaid}
                disabled={isVerifying}
                style={{
                  width: '100%',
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
                  gap: '6px',
                  boxShadow: 'var(--md-elevation-1)'
                }}
              >
                <Icon name="check_circle" size={17} color="var(--md-sys-color-on-primary)" />
                <span>{isVerifying ? 'Confirming Order...' : 'I Have Paid / Confirm Order'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
