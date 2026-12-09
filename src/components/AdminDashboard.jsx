import React, { useState } from 'react';
import Icon from './Icon';
import AlertDialog from './AlertDialog';
import { TRACKING_STAGES } from '../data/orderStages';
import {
  getAllowedAdminEmails,
  isAdminAuthConfigured,
  resolveAdminEmail,
  signInAdmin,
  signOutAdmin
} from '../services/firebase';
import {
  isCloudinaryConfigured,
  toOptimizedCloudinaryUrl,
  uploadImageToCloudinary
} from '../services/cloudinaryService';
import { analyzeProductWithAi, compressImageForAi } from '../services/aiProductService';
import { STORE_CHARGE_FIELDS, resolveFeePolicy } from '../config/storeConfig';

const INITIAL_NEW_PRODUCT = {
  name: '',
  tagline: '',
  category: 'Sarees',
  fabric: '',
  craft: '',
  color: '',
  price: '',
  originalPrice: '',
  badge: 'New Arrival',
  sizeType: 'auto',
  blouseInfo: 'Includes matching unstitched blouse piece',
  care: 'Dry clean only.',
  imageUrl: '',
  images: [],
  description: ''
};

function ProductPhotoManager({
  images = [],
  urlInput = '',
  onUrlInputChange,
  onAddUrl,
  onUploadFiles,
  onRemoveImage,
  isUploading,
  cloudinaryReady
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        backgroundColor: 'var(--md-sys-color-surface-container-low)',
        padding: '12px',
        borderRadius: 'var(--md-shape-md)',
        border: '1px solid var(--md-sys-color-outline-variant)'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: '700' }}>
          Product Photos ({images.length})
        </span>
        <label
          style={{
            backgroundColor: cloudinaryReady
              ? 'var(--md-sys-color-primary-container)'
              : 'var(--md-sys-color-surface-container-highest)',
            color: cloudinaryReady
              ? 'var(--md-sys-color-on-primary-container)'
              : 'var(--md-sys-color-outline)',
            padding: '6px 12px',
            borderRadius: 'var(--md-shape-full)',
            fontSize: '11px',
            fontWeight: '700',
            cursor: isUploading ? 'wait' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Icon name="add" size={14} />
          <span>{isUploading ? 'Uploading...' : 'Upload Photo (Cloudinary)'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={isUploading}
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length > 0) onUploadFiles(files);
              e.target.value = '';
            }}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {!cloudinaryReady && (
        <div style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
          Set <code>VITE_CLOUDINARY_CLOUD_NAME</code> &amp;{' '}
          <code>VITE_CLOUDINARY_UPLOAD_PRESET</code> to enable direct gallery upload, or paste an
          HTTPS image URL below.
        </div>
      )}

      {images.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {images.map((imgUrl, idx) => (
            <div
              key={`${imgUrl}-${idx}`}
              style={{
                position: 'relative',
                width: '56px',
                height: '70px',
                borderRadius: 'var(--md-shape-sm)',
                overflow: 'hidden',
                border: '1px solid var(--md-sys-color-outline-variant)',
                backgroundColor: 'var(--md-sys-color-surface)'
              }}
            >
              <img
                src={imgUrl}
                alt={`Product preview ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <button
                type="button"
                onClick={() => onRemoveImage(idx)}
                title="Remove photo"
                style={{
                  position: 'absolute',
                  top: '2px',
                  right: '2px',
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'rgba(0,0,0,0.72)',
                  color: '#ffffff',
                  fontSize: '11px',
                  lineHeight: 1,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <input
          type="url"
          placeholder="Or paste HTTPS image URL (e.g. https://res.cloudinary.com/...)"
          value={urlInput}
          onChange={(e) => onUrlInputChange(e.target.value)}
          style={{
            flex: '1 1 200px',
            minWidth: 0,
            padding: '8px 10px',
            borderRadius: 'var(--md-shape-sm)',
            border: '1px solid var(--md-sys-color-outline-variant)',
            fontSize: '12px',
            backgroundColor: 'var(--md-sys-color-surface-container-lowest)'
          }}
        />
        <button
          type="button"
          onClick={onAddUrl}
          style={{
            padding: '8px 14px',
            borderRadius: 'var(--md-shape-full)',
            border: '1px solid var(--md-sys-color-outline-variant)',
            backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
            fontSize: '12px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Add URL
        </button>
      </div>
    </div>
  );
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'dashboard' },
  { id: 'orders', label: 'Orders & Dispatch', icon: 'package' },
  { id: 'catalog', label: 'Catalog & Stock', icon: 'bag' },
  { id: 'customers', label: 'Customers', icon: 'user' },
  { id: 'settings', label: 'UPI & Store Settings', icon: 'settings' }
];

export default function AdminDashboard({
  onBackToStore,
  orders = [],
  onUpdateOrder,
  products = [],
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  storeSettings,
  onSaveStoreSettings,
  customers = [],
  dbStatus = 'offline',
  dbError = '',
  adminUser = null,
  isAdminAuthenticated = false,
  authLoading = false,
  onShowToast
}) {
  const adminConfigured = isAdminAuthConfigured();
  const allowedEmails = getAllowedAdminEmails();
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Orders workspace state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('All');
  const [editingOrderDrafts, setEditingOrderDrafts] = useState({});

  // Catalog workspace state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProduct, setNewProduct] = useState(INITIAL_NEW_PRODUCT);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productDraft, setProductDraft] = useState({});
  const [isUploadingNewImages, setIsUploadingNewImages] = useState(false);
  const [isUploadingEditImages, setIsUploadingEditImages] = useState(false);
  const cloudinaryReady = isCloudinaryConfigured();

  // AI Smart Auto-Fill state for Add New Outfit
  const [aiMode, setAiMode] = useState('photo');
  const [aiLinkUrl, setAiLinkUrl] = useState('');
  const [aiCaptionHint, setAiCaptionHint] = useState('');
  const [aiPhotoFile, setAiPhotoFile] = useState(null);
  const [aiPhotoPreview, setAiPhotoPreview] = useState('');
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [aiStatusMeta, setAiStatusMeta] = useState(null);

  // Store settings draft state
  const [settingsDraft, setSettingsDraft] = useState(storeSettings);

  // Themed confirmation dialog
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

  const handleAdminSignIn = async (e) => {
    e.preventDefault();
    if (!adminConfigured) {
      setAuthError(
        'Firebase Admin Auth is not configured. Set VITE_ADMIN_EMAIL and VITE_FIREBASE_* in .env.'
      );
      return;
    }
    if (!usernameInput.trim() || !passwordInput) {
      setAuthError('Please enter your Admin username/email and password.');
      return;
    }

    setIsSigningIn(true);
    setAuthError('');
    try {
      await signInAdmin(usernameInput, passwordInput);
      setPasswordInput('');
      if (onShowToast) onShowToast('Signed in to Sarita Fashions Admin');
    } catch (error) {
      console.error('Admin Sign-In Error:', error);
      const code = error?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError('Invalid admin username/email or password.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Enable Email/Password sign-in in Firebase Console -> Authentication -> Sign-in method.'
        );
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many failed attempts. Please wait a moment and try again.');
      } else {
        setAuthError(error?.message || 'Unable to verify Admin credentials.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleAdminSignOut = async () => {
    try {
      await signOutAdmin();
      setPasswordInput('');
      setAuthError('');
      if (onShowToast) onShowToast('Signed out of Admin');
    } catch (error) {
      console.error('Admin Sign-Out Error:', error);
    }
  };

  // Aggregate KPI metrics
  const totalRevenue = orders
    .filter((o) => o.trackingStage !== 'Cancelled')
    .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const unverifiedUpiOrders = orders.filter(
    (o) => o.paymentMethod === 'UPI' && !o.paymentVerified && o.trackingStage !== 'Cancelled'
  );
  const activeOrders = orders.filter(
    (o) => o.trackingStage !== 'Delivered' && o.trackingStage !== 'Cancelled'
  );
  const inStockCount = products.filter((p) => p.inStock !== false).length;

  // Filtered Orders
  const filteredOrders = orders.filter((order) => {
    const query = orderSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      order.orderId?.toLowerCase().includes(query) ||
      order.customerName?.toLowerCase().includes(query) ||
      order.customerPhone?.includes(query) ||
      order.customerId?.toLowerCase().includes(query);

    if (!matchesSearch) return false;
    if (orderFilter === 'Unverified UPI') {
      return order.paymentMethod === 'UPI' && !order.paymentVerified;
    }
    if (orderFilter === 'COD') return order.paymentMethod === 'COD';
    if (orderFilter === 'Active') {
      return order.trackingStage !== 'Delivered' && order.trackingStage !== 'Cancelled';
    }
    if (orderFilter === 'Delivered') return order.trackingStage === 'Delivered';
    if (orderFilter === 'Cancelled') return order.trackingStage === 'Cancelled';
    return true;
  });

  const getOrderDraft = (order) =>
    editingOrderDrafts[order.orderId] || {
      trackingStage: order.trackingStage || 'Order Confirmed',
      courierName: order.courierName || '',
      trackingNumber: order.trackingNumber || ''
    };

  const updateOrderDraftField = (orderId, order, field, value) => {
    const current = getOrderDraft(order);
    setEditingOrderDrafts((prev) => ({
      ...prev,
      [orderId]: { ...current, [field]: value }
    }));
  };

  const handleSaveOrderTracking = (order) => {
    const draft = getOrderDraft(order);
    onUpdateOrder(order.orderId, {
      trackingStage: draft.trackingStage,
      status: draft.trackingStage,
      courierName: draft.courierName.trim(),
      trackingNumber: draft.trackingNumber.trim(),
      lastUpdated: new Date().toISOString()
    });
    if (onShowToast) {
      onShowToast(`Tracking updated for #${order.orderId}: ${draft.trackingStage}`);
    }
  };

  const handleTogglePaymentVerified = (order) => {
    const nextVerified = !order.paymentVerified;
    onUpdateOrder(order.orderId, {
      paymentVerified: nextVerified,
      paymentStatus: nextVerified ? 'Verified by Boutique' : 'Paid via UPI (Awaiting Check)'
    });
    if (onShowToast) {
      onShowToast(
        nextVerified
          ? `Payment verified for #${order.orderId}`
          : `Payment marked unverified for #${order.orderId}`
      );
    }
  };

  // Catalog handlers
  const handleUploadFiles = async (files, onUploadedUrls, setBusy) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const url = await uploadImageToCloudinary(file);
        uploaded.push(url);
      }
      onUploadedUrls(uploaded);
      if (onShowToast) {
        onShowToast(
          uploaded.length === 1
            ? 'Photo uploaded to Cloudinary!'
            : `${uploaded.length} photos uploaded to Cloudinary!`
        );
      }
    } catch (error) {
      showAlert('Photo Upload Failed', error?.message || 'Could not upload photo.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleStartEditProduct = (product) => {
    setEditingProductId(product.id);
    setProductDraft({
      price: product.price,
      originalPrice: product.originalPrice,
      badge: product.badge || '',
      sizeType: product.sizeType || 'auto',
      images: Array.isArray(product.images) ? [...product.images] : [],
      imageUrlInput: ''
    });
  };

  const handleSaveProductEdit = (productId) => {
    const parsedPrice = Number(productDraft.price);
    const parsedOriginal = Number(productDraft.originalPrice);
    if (!parsedPrice || parsedPrice <= 0) {
      showAlert('Invalid Price', 'Please enter a valid selling price.', 'warning');
      return;
    }
    const extraUrl = (productDraft.imageUrlInput || '').trim();
    const updatedImages = [
      ...(productDraft.images || []),
      ...(extraUrl ? [toOptimizedCloudinaryUrl(extraUrl)] : [])
    ].filter(Boolean);
    if (updatedImages.length === 0) {
      showAlert('Product Photo Required', 'Keep or upload at least one product photo.', 'warning');
      return;
    }
    onUpdateProduct(productId, {
      price: parsedPrice,
      originalPrice: parsedOriginal >= parsedPrice ? parsedOriginal : parsedPrice,
      badge: productDraft.badge.trim(),
      sizeType:
        productDraft.sizeType === 'standard' || productDraft.sizeType === 'free'
          ? productDraft.sizeType
          : 'auto',
      images: updatedImages
    });
    setEditingProductId(null);
    if (onShowToast) onShowToast('Product updated cleanly');
  };

  const handleCreateProduct = (e) => {
    e.preventDefault();
    const price = Number(newProduct.price);
    const originalPrice = Number(newProduct.originalPrice) || Math.round(price * 1.25);

    if (!newProduct.name.trim() || !price || price <= 0) {
      showAlert('Missing Details', 'Please enter a product name and valid price.', 'warning');
      return;
    }

    const extraUrl = newProduct.imageUrl.trim();
    const productImages = [
      ...(newProduct.images || []),
      ...(extraUrl ? [toOptimizedCloudinaryUrl(extraUrl)] : [])
    ].filter(Boolean);
    if (productImages.length === 0) {
      showAlert(
        'Product Photo Required',
        'Please upload at least one photo via Cloudinary or paste an HTTPS image URL.',
        'warning'
      );
      return;
    }

    const created = {
      id: `item-${Date.now().toString().slice(-4)}`,
      name: newProduct.name.trim(),
      tagline: newProduct.tagline.trim() || 'Handpicked boutique festive piece',
      price,
      originalPrice: originalPrice >= price ? originalPrice : price,
      category: newProduct.category,
      fabric: newProduct.fabric.trim() || 'Pure Handloom Silk',
      craft: newProduct.craft.trim() || 'Artisanal Weave',
      color: newProduct.color.trim() || 'Classic Rose',
      badge: newProduct.badge.trim() || 'New Arrival',
      sizeType:
        newProduct.sizeType === 'standard' || newProduct.sizeType === 'free'
          ? newProduct.sizeType
          : undefined,
      rating: 5.0,
      reviewsCount: 1,
      images: productImages,
      description:
        newProduct.description.trim() ||
        'Crafted with meticulous attention to drape, border detailing, and boutique finishing.',
      blouseInfo: newProduct.blouseInfo.trim() || 'Includes matching unstitched blouse piece',
      drapeLength: '5.5 meters + 0.8m blouse piece',
      care: newProduct.care.trim() || 'Dry clean only.',
      inStock: true
    };

    onAddProduct(created);
    setNewProduct(INITIAL_NEW_PRODUCT);
    setAiLinkUrl('');
    setAiCaptionHint('');
    setAiPhotoFile(null);
    setAiPhotoPreview('');
    setAiStatusMeta(null);
    setShowAddForm(false);
    if (onShowToast) onShowToast(`Added "${created.name}" to catalog`);
  };

  const handleSelectAiPhoto = async (file) => {
    if (!file) return;
    setAiPhotoFile(file);
    setAiStatusMeta(null);
    try {
      const previewUrl = await compressImageForAi(file, 900, 0.8);
      setAiPhotoPreview(previewUrl);
    } catch (error) {
      showAlert('Invalid Photo', error?.message || 'Could not read image.', 'warning');
    }
  };

  const handleRunAiAutoFill = async () => {
    const existingImages = newProduct.images || [];
    const fallbackUrl = newProduct.imageUrl.trim() || existingImages[0] || '';
    const trimmedLink = aiLinkUrl.trim();
    const trimmedCaption = aiCaptionHint.trim();

    if (aiMode === 'photo' && !aiPhotoFile && !fallbackUrl && !trimmedCaption) {
      showAlert(
        'Photo or Notes Needed',
        'Upload an outfit photo, paste a photo URL, or enter a short note first.',
        'warning'
      );
      return;
    }

    if (aiMode === 'link' && !trimmedLink && !trimmedCaption && !aiPhotoFile) {
      showAlert(
        'Link or Caption Needed',
        'Paste a product URL (or screenshot/caption fallback) to auto-fill details.',
        'warning'
      );
      return;
    }

    setIsAnalyzingAi(true);
    setAiStatusMeta(null);

    try {
      const compressedBase64 = aiPhotoFile ? await compressImageForAi(aiPhotoFile) : aiPhotoPreview;

      // Upload selected local photo to Cloudinary in parallel when configured
      const cloudinaryUploadPromise =
        aiPhotoFile && cloudinaryReady
          ? uploadImageToCloudinary(aiPhotoFile).catch(() => null)
          : Promise.resolve(null);

      const [aiRes, uploadedCdnUrl] = await Promise.all([
        analyzeProductWithAi({
          mode: aiMode,
          imageBase64: compressedBase64 || '',
          imageUrl: aiMode === 'photo' && !compressedBase64 ? fallbackUrl : '',
          productUrl: aiMode === 'link' ? trimmedLink : '',
          captionHint: trimmedCaption,
          mirrorToCloudinary: true
        }),
        cloudinaryUploadPromise
      ]);

      if (aiRes?.blockedBySite && !aiRes?.ok) {
        setAiStatusMeta({ blockedBySite: true, error: aiRes.error });
        return;
      }

      const extracted = aiRes.product || {};
      const incomingUrls = [
        ...(uploadedCdnUrl ? [uploadedCdnUrl] : []),
        ...(Array.isArray(aiRes.extractedImages) ? aiRes.extractedImages : [])
      ].filter(Boolean);

      setNewProduct((prev) => {
        const mergedImages = Array.from(new Set([...incomingUrls, ...(prev.images || [])]));
        return {
          ...prev,
          name: extracted.name || prev.name,
          tagline: extracted.tagline || prev.tagline,
          category: extracted.category || prev.category,
          fabric: extracted.fabric || prev.fabric,
          craft: extracted.craft || prev.craft,
          color: extracted.color || prev.color,
          badge: extracted.badge || prev.badge,
          description: extracted.description || prev.description,
          blouseInfo: extracted.blouseInfo || prev.blouseInfo,
          care: extracted.care || prev.care,
          price: extracted.price ? String(extracted.price) : prev.price,
          originalPrice: extracted.originalPrice
            ? String(extracted.originalPrice)
            : prev.originalPrice,
          images: mergedImages
        };
      });

      setAiStatusMeta({
        ok: true,
        providerUsed: aiRes.providerUsed,
        modelUsed: aiRes.modelUsed,
        mirroredCount: aiRes.mirroredCount || 0
      });

      if (onShowToast) {
        onShowToast(`Auto-filled outfit details via ${aiRes.providerUsed}`);
      }
    } catch (error) {
      showAlert(
        'AI Auto-Fill Error',
        error?.message || 'Could not auto-fill product details.',
        'warning'
      );
    } finally {
      setIsAnalyzingAi(false);
    }
  };

  const handleSettingsSubmit = (e) => {
    e.preventDefault();
    if (!settingsDraft.upiId?.includes('@')) {
      showAlert(
        'Invalid UPI ID',
        'Please enter a valid UPI VPA address (e.g. name@okaxis or name@ybl).',
        'warning'
      );
      return;
    }
    const cleanPhone = (settingsDraft.whatsappPhone || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      showAlert(
        'Invalid WhatsApp Number',
        'Please enter a valid 10-digit or 12-digit WhatsApp number.',
        'warning'
      );
      return;
    }

    const normalizedCharges = {};
    for (const field of STORE_CHARGE_FIELDS) {
      const mode = ['not_set', 'free', 'paid'].includes(settingsDraft[field.modeKey])
        ? settingsDraft[field.modeKey]
        : 'not_set';
      const parsedAmount = Math.round(Number(settingsDraft[field.amountKey]) || 0);
      if (mode === 'paid' && parsedAmount <= 0) {
        showAlert(
          `Invalid ${field.overviewLabel}`,
          `Please enter a fee greater than ₹0 for "${field.overviewLabel}" or switch it to Not Set / Free.`,
          'warning'
        );
        return;
      }
      normalizedCharges[field.modeKey] = mode;
      normalizedCharges[field.amountKey] = mode === 'paid' ? parsedAmount : 0;
    }

    onSaveStoreSettings({
      upiId: settingsDraft.upiId.trim(),
      merchantName: settingsDraft.merchantName.trim() || 'Sarita Fashions',
      whatsappPhone: cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone,
      ...normalizedCharges
    });
    if (onShowToast) onShowToast('Boutique UPI & Store settings saved!');
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 'var(--md-shape-sm)',
    border: '1px solid var(--md-sys-color-outline-variant)',
    fontSize: '13px',
    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
    color: 'var(--md-sys-color-on-surface)'
  };

  const isPreviewUpiValid = (settingsDraft.upiId || '').trim().includes('@');
  const previewUpiUri = isPreviewUpiValid
    ? `upi://pay?pa=${encodeURIComponent(settingsDraft.upiId.trim())}&pn=${encodeURIComponent(
        settingsDraft.merchantName || 'Sarita Fashions'
      )}&am=100&cu=INR&tn=${encodeURIComponent('TEST-QR Sarita Fashions')}`
    : '';

  // FULL-PAGE ADMIN AUTHENTICATION SCREEN
  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--md-sys-color-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px'
        }}
      >
        <div
          style={{ textAlign: 'center', color: 'var(--md-sys-color-outline)', fontSize: '14px' }}
        >
          Checking Boutique Admin session...
        </div>
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    const resolvedPreview =
      usernameInput.trim() && !usernameInput.includes('@') ? resolveAdminEmail(usernameInput) : '';

    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--md-sys-color-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '430px',
            backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
            borderRadius: 'var(--md-shape-xl)',
            border: '1px solid var(--md-sys-color-outline-variant)',
            padding: '32px 24px',
            boxShadow: 'var(--md-elevation-3)',
            textAlign: 'center'
          }}
        >
          <img
            src="/images/logo.png"
            alt="Sarita Fashions Logo"
            style={{
              width: '60px',
              height: '60px',
              borderRadius: 'var(--md-shape-full)',
              objectFit: 'cover',
              border: '1px solid var(--md-sys-color-outline-variant)',
              boxShadow: 'var(--md-elevation-1)',
              marginBottom: '14px'
            }}
          />

          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '24px',
              fontWeight: '700',
              color: 'var(--md-sys-color-on-surface)',
              marginBottom: '6px'
            }}
          >
            Sarita Fashions Admin
          </h1>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--md-sys-color-outline)',
              marginBottom: '20px',
              lineHeight: 1.5
            }}
          >
            Sign in with your Boutique Admin credentials to manage orders, verify UPI transfers, and
            update catalog inventory.
          </p>

          {adminUser?.email && (
            <div
              style={{
                backgroundColor: '#fff8e1',
                border: '1px solid #ffe082',
                borderRadius: 'var(--md-shape-md)',
                padding: '10px 12px',
                fontSize: '12px',
                color: '#8d6e00',
                marginBottom: '16px',
                textAlign: 'left',
                lineHeight: 1.45
              }}
            >
              Currently signed in on storefront as <strong>{adminUser.email}</strong> (customer
              account). Sign in with your Admin credentials below to switch session.
            </div>
          )}

          {adminConfigured ? (
            <form
              onSubmit={handleAdminSignIn}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                textAlign: 'left'
              }}
            >
              <div>
                <label
                  style={{
                    fontSize: '12px',
                    fontWeight: '600',
                    display: 'block',
                    marginBottom: '6px',
                    color: 'var(--md-sys-color-on-surface)'
                  }}
                >
                  Admin Username or Email
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  placeholder={allowedEmails[0] || 'admin or admin@saritafashions.com'}
                  value={usernameInput}
                  onChange={(e) => {
                    setUsernameInput(e.target.value);
                    setAuthError('');
                  }}
                  autoFocus
                  style={inputStyle}
                />
                {resolvedPreview && (
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--md-sys-color-outline)',
                      marginTop: '4px'
                    }}
                  >
                    Signing in as <code>{resolvedPreview}</code>
                  </div>
                )}
              </div>

              <div>
                <label
                  style={{
                    fontSize: '12px',
                    fontWeight: '600',
                    display: 'block',
                    marginBottom: '6px',
                    color: 'var(--md-sys-color-on-surface)'
                  }}
                >
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter Admin Password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setAuthError('');
                    }}
                    style={{ ...inputStyle, paddingRight: '58px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      fontSize: '11px',
                      fontWeight: '700',
                      color: 'var(--md-sys-color-primary)',
                      cursor: 'pointer',
                      padding: '4px 6px'
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {authError && (
                <div
                  style={{
                    fontSize: '12px',
                    color: '#c62828',
                    fontWeight: '600',
                    backgroundColor: '#ffebee',
                    padding: '9px 12px',
                    borderRadius: 'var(--md-shape-sm)',
                    border: '1px solid #ffcdd2'
                  }}
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSigningIn}
                style={{
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '13px',
                  borderRadius: 'var(--md-shape-full)',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: isSigningIn ? 'not-allowed' : 'pointer',
                  opacity: isSigningIn ? 0.75 : 1,
                  boxShadow: 'var(--md-elevation-1)',
                  marginTop: '4px'
                }}
              >
                {isSigningIn ? 'Verifying Credentials...' : 'Sign In to Admin'}
              </button>
            </form>
          ) : (
            <div
              style={{
                backgroundColor: '#fff8e1',
                border: '1px solid #ffe082',
                padding: '14px',
                borderRadius: 'var(--md-shape-md)',
                fontSize: '12px',
                color: '#8d6e00',
                lineHeight: 1.5,
                textAlign: 'left'
              }}
            >
              <strong>Admin Authentication Not Configured</strong>
              <div style={{ marginTop: '4px' }}>
                Add <code>VITE_ADMIN_EMAIL</code> and Firebase config keys to your <code>.env</code>{' '}
                or Netlify Environment Variables, then create that user in Firebase Console &rarr;
                Authentication &rarr; Users.
              </div>
            </div>
          )}

          <button
            onClick={onBackToStore}
            style={{
              marginTop: '18px',
              background: 'none',
              border: 'none',
              color: 'var(--md-sys-color-primary)',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Icon name="arrow_left" size={15} color="var(--md-sys-color-primary)" />
            <span>Back to Sarita Fashions</span>
          </button>
        </div>
      </div>
    );
  }

  // FULL-PAGE AUTHENTICATED ADMIN WORKSPACE
  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="admin-shell">
      {/* Persistent Left Sidebar */}
      <aside className="admin-sidebar">
        {/* Brand Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '4px 6px' }}>
          <img
            src="/images/logo.png"
            alt="Sarita Fashions Logo"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--md-shape-full)',
              objectFit: 'cover',
              border: '1px solid var(--md-sys-color-outline-variant)',
              flexShrink: 0
            }}
          />
          <div>
            <div
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '16px',
                fontWeight: '700',
                color: 'var(--md-sys-color-primary)',
                lineHeight: 1.15
              }}
            >
              Sarita Fashions
            </div>
            <div
              style={{
                fontSize: '10px',
                textTransform: 'uppercase',
                letterSpacing: '1.6px',
                color: 'var(--md-sys-color-outline)',
                fontWeight: '700'
              }}
            >
              Boutique Admin
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="admin-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'settings') setSettingsDraft(storeSettings);
                  setActiveTab(item.id);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: 'var(--md-shape-full)',
                  border: 'none',
                  backgroundColor: isActive
                    ? 'var(--md-sys-color-primary-container)'
                    : 'transparent',
                  color: isActive
                    ? 'var(--md-sys-color-on-primary-container)'
                    : 'var(--md-sys-color-on-surface-variant)',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '13px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  textAlign: 'left',
                  transition: 'all 0.15s ease'
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'orders' && orders.length > 0 && (
                  <span
                    style={{
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: '700',
                      padding: '2px 7px',
                      borderRadius: 'var(--md-shape-full)'
                    }}
                  >
                    {orders.length}
                  </span>
                )}
                {item.id === 'customers' && customers.length > 0 && (
                  <span
                    style={{
                      backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                      color: 'var(--md-sys-color-on-surface)',
                      fontSize: '10px',
                      fontWeight: '700',
                      padding: '2px 7px',
                      borderRadius: 'var(--md-shape-full)'
                    }}
                  >
                    {customers.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility Actions */}
        <div className="admin-utility-actions">
          <button
            onClick={onBackToStore}
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--md-shape-full)',
              border: '1px solid var(--md-sys-color-outline-variant)',
              backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
              color: 'var(--md-sys-color-on-surface)',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px'
            }}
          >
            <Icon name="arrow_left" size={15} />
            <span>Back to Storefront</span>
          </button>

          <button
            onClick={handleAdminSignOut}
            style={{
              padding: '9px 14px',
              borderRadius: 'var(--md-shape-full)',
              border: 'none',
              backgroundColor: 'transparent',
              color: 'var(--md-sys-color-outline)',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px'
            }}
          >
            <Icon name="logout" size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        {/* Top Bar */}
        <header
          className="admin-header"
          style={{
            borderBottom: '1px solid var(--md-sys-color-outline-variant)',
            backgroundColor: 'rgba(255, 248, 248, 0.92)',
            backdropFilter: 'blur(12px)',
            position: 'sticky',
            top: 0,
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '22px',
                fontWeight: '700',
                margin: 0
              }}
            >
              {activeNavMeta?.label}
            </h1>
            <span style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
              Sarita Fashions Operations &bull; Route: <code>/admin</code>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              title={dbError || 'Cloud Firestore sync status'}
              style={{
                backgroundColor:
                  dbStatus === 'live'
                    ? '#e8f5e9'
                    : dbStatus === 'error'
                      ? '#ffebee'
                      : 'var(--md-sys-color-surface-container-high)',
                color:
                  dbStatus === 'live'
                    ? '#1b5e20'
                    : dbStatus === 'error'
                      ? '#c62828'
                      : 'var(--md-sys-color-on-surface-variant)',
                padding: '5px 11px',
                borderRadius: 'var(--md-shape-full)',
                fontSize: '11px',
                fontWeight: '700'
              }}
            >
              {dbStatus === 'live'
                ? '● Firestore Cloud Live'
                : dbStatus === 'connecting'
                  ? '○ Connecting Firestore...'
                  : dbStatus === 'error'
                    ? '⚠ Firestore Rules / Sync Error'
                    : '○ Local Mode'}
            </span>

            <span
              style={{
                backgroundColor: storeSettings.upiId ? '#e8f5e9' : '#fff8e1',
                color: storeSettings.upiId ? '#1b5e20' : '#8d6e00',
                padding: '5px 12px',
                borderRadius: 'var(--md-shape-full)',
                fontSize: '11px',
                fontWeight: '700'
              }}
            >
              {storeSettings.upiId
                ? `● UPI Active: ${storeSettings.upiId}`
                : '○ UPI Not Configured'}
            </span>
          </div>
        </header>

        {/* Workspace Container */}
        <main className="admin-content">
          {dbStatus === 'error' && dbError && (
            <div
              style={{
                backgroundColor: '#ffebee',
                color: '#b71c1c',
                border: '1px solid #ffcdd2',
                borderRadius: 'var(--md-shape-md)',
                padding: '12px 16px',
                marginBottom: '18px',
                fontSize: '12px',
                lineHeight: 1.5
              }}
            >
              <strong>Cloud Firestore Notice:</strong> {dbError} — Enable Cloud Firestore and
              publish rules in Firebase Console (see <code>firestore.rules</code> in your project).
            </div>
          )}
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Executive Metrics Grid */}
              <div className="admin-metrics-grid">
                <div
                  className="admin-metric-card"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    borderRadius: 'var(--md-shape-lg)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    boxShadow: 'var(--md-elevation-1)'
                  }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
                    Gross Order Revenue
                  </div>
                  <div
                    className="admin-metric-value"
                    style={{
                      color: 'var(--md-sys-color-primary)'
                    }}
                  >
                    ₹{totalRevenue.toLocaleString('en-IN')}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--md-sys-color-outline)',
                      marginTop: '4px'
                    }}
                  >
                    Across {orders.length} total orders
                  </div>
                </div>

                <div
                  className="admin-metric-card"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    borderRadius: 'var(--md-shape-lg)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    boxShadow: 'var(--md-elevation-1)'
                  }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
                    Active Fulfillments
                  </div>
                  <div className="admin-metric-value">{activeOrders.length}</div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--md-sys-color-outline)',
                      marginTop: '4px'
                    }}
                  >
                    Confirmed, stitching or in transit
                  </div>
                </div>

                <div
                  className="admin-metric-card"
                  style={{
                    backgroundColor:
                      unverifiedUpiOrders.length > 0
                        ? '#fff8e1'
                        : 'var(--md-sys-color-surface-container-lowest)',
                    borderRadius: 'var(--md-shape-lg)',
                    border: `1px solid ${unverifiedUpiOrders.length > 0 ? '#ffe082' : 'var(--md-sys-color-outline-variant)'}`,
                    boxShadow: 'var(--md-elevation-1)'
                  }}
                >
                  <div
                    style={{
                      fontSize: '12px',
                      color:
                        unverifiedUpiOrders.length > 0 ? '#8d6e00' : 'var(--md-sys-color-outline)'
                    }}
                  >
                    UPI Pending Verification
                  </div>
                  <div
                    className="admin-metric-value"
                    style={{
                      color:
                        unverifiedUpiOrders.length > 0
                          ? '#e65100'
                          : 'var(--md-sys-color-on-surface)'
                    }}
                  >
                    {unverifiedUpiOrders.length}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--md-sys-color-outline)',
                      marginTop: '4px'
                    }}
                  >
                    Check bank app &amp; confirm UTR
                  </div>
                </div>

                <div
                  className="admin-metric-card"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    borderRadius: 'var(--md-shape-lg)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    boxShadow: 'var(--md-elevation-1)'
                  }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
                    Live Catalog Pieces
                  </div>
                  <div className="admin-metric-value">
                    {inStockCount} / {products.length}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--md-sys-color-outline)',
                      marginTop: '4px'
                    }}
                  >
                    Currently in stock on storefront
                  </div>
                </div>
              </div>

              {/* Quick Operational Panels */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
                  gap: '20px'
                }}
              >
                {/* Recent / Pending Orders Card */}
                <div
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-low)',
                    padding: '20px',
                    borderRadius: 'var(--md-shape-lg)',
                    border: '1px solid var(--md-sys-color-outline-variant)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '14px'
                    }}
                  >
                    <h3 style={{ fontSize: '15px', fontWeight: '700', margin: 0 }}>
                      Recent Orders Queue
                    </h3>
                    <button
                      onClick={() => setActiveTab('orders')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--md-sys-color-primary)',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      Manage All &rarr;
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <p
                      style={{ fontSize: '13px', color: 'var(--md-sys-color-outline)', margin: 0 }}
                    >
                      No orders placed on this browser yet. Place a test order from the storefront
                      bag to see live management controls here.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {orders.slice(0, 4).map((o) => (
                        <div
                          key={o.orderId}
                          style={{
                            backgroundColor: 'var(--md-sys-color-surface)',
                            padding: '10px 12px',
                            borderRadius: 'var(--md-shape-md)',
                            border: '1px solid var(--md-sys-color-outline-variant)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '12px'
                          }}
                        >
                          <div>
                            <strong style={{ color: 'var(--md-sys-color-primary)' }}>
                              #{o.orderId}
                            </strong>{' '}
                            &bull; {o.customerName}
                            <div style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                              {o.trackingStage || 'Order Confirmed'} &bull; {o.paymentMethod}
                            </div>
                          </div>
                          <strong>₹{Number(o.totalAmount).toLocaleString('en-IN')}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Store Quick Configuration Card */}
                <div
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-low)',
                    padding: '20px',
                    borderRadius: 'var(--md-shape-lg)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px'
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', margin: '0 0 10px 0' }}>
                      Active Store &amp; UPI Config
                    </h3>
                    <div
                      style={{
                        fontSize: '13px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div>
                        <span style={{ color: 'var(--md-sys-color-outline)' }}>UPI VPA:</span>{' '}
                        <strong>{storeSettings.upiId || 'Not configured'}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--md-sys-color-outline)' }}>Merchant Name:</span>{' '}
                        <strong>{storeSettings.merchantName}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--md-sys-color-outline)' }}>
                          Stylist WhatsApp:
                        </span>{' '}
                        <strong>
                          {storeSettings.whatsappPhone
                            ? `+${storeSettings.whatsappPhone}`
                            : 'Not configured'}
                        </strong>
                      </div>
                      {STORE_CHARGE_FIELDS.map((field) => {
                        const policy = resolveFeePolicy(
                          storeSettings[field.modeKey],
                          storeSettings[field.amountKey]
                        );
                        return (
                          <div key={field.key}>
                            <span style={{ color: 'var(--md-sys-color-outline)' }}>
                              {field.overviewLabel}:
                            </span>{' '}
                            <strong
                              style={{
                                color: policy.mode === 'free' ? '#188038' : 'inherit'
                              }}
                            >
                              {policy.mode === 'free'
                                ? field.freeBadge
                                : policy.mode === 'paid'
                                  ? `₹${policy.fee.toLocaleString('en-IN')}`
                                  : 'Not Set (Hidden)'}
                            </strong>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSettingsDraft(storeSettings);
                      setActiveTab('settings');
                    }}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 'var(--md-shape-full)',
                      border: 'none',
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      width: 'fit-content'
                    }}
                  >
                    Update UPI / Store Settings
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS & DISPATCH */}
          {activeTab === 'orders' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: 'var(--md-sys-color-surface-container-high)',
                    borderRadius: 'var(--md-shape-full)',
                    padding: '8px 16px',
                    flex: '1 1 260px',
                    maxWidth: '380px'
                  }}
                >
                  <Icon name="search" size={16} color="var(--md-sys-color-outline)" />
                  <input
                    type="text"
                    placeholder="Search Order ID, name, phone, CID..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      outline: 'none',
                      fontSize: '13px',
                      paddingLeft: '8px',
                      width: '100%'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {['All', 'Unverified UPI', 'COD', 'Active', 'Delivered', 'Cancelled'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setOrderFilter(f)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 'var(--md-shape-full)',
                        border:
                          orderFilter === f
                            ? 'none'
                            : '1px solid var(--md-sys-color-outline-variant)',
                        backgroundColor:
                          orderFilter === f
                            ? 'var(--md-sys-color-primary)'
                            : 'var(--md-sys-color-surface-container-lowest)',
                        color:
                          orderFilter === f ? '#ffffff' : 'var(--md-sys-color-on-surface-variant)',
                        fontSize: '12px',
                        fontWeight: orderFilter === f ? '600' : '500',
                        cursor: 'pointer'
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '60px 20px',
                    backgroundColor: 'var(--md-sys-color-surface-container-low)',
                    borderRadius: 'var(--md-shape-lg)',
                    color: 'var(--md-sys-color-outline)'
                  }}
                >
                  <Icon name="package" size={44} color="var(--md-sys-color-outline)" />
                  <h4 style={{ margin: '12px 0 4px 0', color: 'var(--md-sys-color-on-surface)' }}>
                    No Matching Orders
                  </h4>
                  <p style={{ fontSize: '13px', margin: 0 }}>
                    Customer orders placed via UPI or Cash on Delivery will appear here.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {filteredOrders.map((order) => {
                    const draft = getOrderDraft(order);
                    return (
                      <div
                        key={order.orderId}
                        style={{
                          backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                          borderRadius: 'var(--md-shape-lg)',
                          border: '1px solid var(--md-sys-color-outline-variant)',
                          padding: '20px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '14px',
                          boxShadow: 'var(--md-elevation-1)'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '12px',
                            borderBottom: '1px dashed var(--md-sys-color-outline-variant)',
                            paddingBottom: '12px'
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <strong
                                style={{ fontSize: '16px', color: 'var(--md-sys-color-primary)' }}
                              >
                                #{order.orderId}
                              </strong>
                              <span
                                style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}
                              >
                                {order.date
                                  ? new Date(order.date).toLocaleString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })
                                  : 'Recent'}
                              </span>
                            </div>
                            <div style={{ fontSize: '13px', marginTop: '5px' }}>
                              <strong>{order.customerName}</strong> ({order.customerId || 'GUEST'})
                              &bull; +91 {order.customerPhone}
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--md-sys-color-on-surface-variant)',
                                marginTop: '3px'
                              }}
                            >
                              Deliver to: {order.address}
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '18px', fontWeight: '700' }}>
                              ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--md-sys-color-outline)',
                                marginBottom: '8px'
                              }}
                            >
                              Mode: <strong>{order.paymentMethod}</strong>
                              {order.utr ? ` (${order.utr})` : ''}
                            </div>
                            {order.paymentMethod === 'UPI' && (
                              <button
                                onClick={() => handleTogglePaymentVerified(order)}
                                style={{
                                  padding: '5px 12px',
                                  borderRadius: 'var(--md-shape-full)',
                                  border: 'none',
                                  backgroundColor: order.paymentVerified ? '#e8f5e9' : '#fff3e0',
                                  color: order.paymentVerified ? '#1b5e20' : '#e65100',
                                  fontSize: '12px',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px'
                                }}
                              >
                                <Icon
                                  name={order.paymentVerified ? 'check_circle' : 'shield'}
                                  size={14}
                                />
                                <span>
                                  {order.paymentVerified ? 'UPI Verified' : 'Confirm UPI Received'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div
                          style={{
                            fontSize: '13px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '5px'
                          }}
                        >
                          {order.items?.map((item, idx) => {
                            const qty = Math.max(1, Number(item.quantity) || 1);
                            return (
                              <div
                                key={idx}
                                style={{ display: 'flex', justifyContent: 'space-between' }}
                              >
                                <span>
                                  &bull; {qty > 1 ? `${qty} × ` : ''}
                                  {item.name} ({item.selectedSize || 'Free Size'})
                                  {item.addons?.stitchedBlouse ? ' (+Custom Blouse)' : ''}
                                  {item.addons?.fallPico ? ' (+Fall & Pico)' : ''}
                                </span>
                                <strong>
                                  ₹{(Number(item.price) * qty).toLocaleString('en-IN')}
                                </strong>
                              </div>
                            );
                          })}
                          {order.note && (
                            <div style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
                              UPI Tracking Note: <code>{order.note}</code>
                            </div>
                          )}
                        </div>

                        <div
                          style={{
                            backgroundColor: 'var(--md-sys-color-surface-container-low)',
                            padding: '14px',
                            borderRadius: 'var(--md-shape-md)',
                            border: '1px solid var(--md-sys-color-outline-variant)',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))',
                            gap: '12px',
                            alignItems: 'end'
                          }}
                        >
                          <div>
                            <label
                              style={{
                                fontSize: '11px',
                                fontWeight: '700',
                                display: 'block',
                                marginBottom: '4px'
                              }}
                            >
                              Fulfillment Stage
                            </label>
                            <select
                              value={draft.trackingStage}
                              onChange={(e) =>
                                updateOrderDraftField(
                                  order.orderId,
                                  order,
                                  'trackingStage',
                                  e.target.value
                                )
                              }
                              style={inputStyle}
                            >
                              {TRACKING_STAGES.map((stage) => (
                                <option key={stage} value={stage}>
                                  {stage}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              style={{
                                fontSize: '11px',
                                fontWeight: '700',
                                display: 'block',
                                marginBottom: '4px'
                              }}
                            >
                              Courier Partner
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Delhivery, BlueDart"
                              value={draft.courierName}
                              onChange={(e) =>
                                updateOrderDraftField(
                                  order.orderId,
                                  order,
                                  'courierName',
                                  e.target.value
                                )
                              }
                              style={inputStyle}
                            />
                          </div>

                          <div>
                            <label
                              style={{
                                fontSize: '11px',
                                fontWeight: '700',
                                display: 'block',
                                marginBottom: '4px'
                              }}
                            >
                              Tracking / AWB Code
                            </label>
                            <input
                              type="text"
                              placeholder="Enter AWB number"
                              value={draft.trackingNumber}
                              onChange={(e) =>
                                updateOrderDraftField(
                                  order.orderId,
                                  order,
                                  'trackingNumber',
                                  e.target.value
                                )
                              }
                              style={inputStyle}
                            />
                          </div>

                          <button
                            onClick={() => handleSaveOrderTracking(order)}
                            style={{
                              backgroundColor: 'var(--md-sys-color-primary)',
                              color: '#ffffff',
                              border: 'none',
                              padding: '10px 16px',
                              borderRadius: 'var(--md-shape-full)',
                              fontWeight: '600',
                              fontSize: '12px',
                              cursor: 'pointer'
                            }}
                          >
                            Save Tracking
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CATALOG & STOCK */}
          {activeTab === 'catalog' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>
                    Catalog &amp; Stock Control
                  </h2>
                  <span style={{ fontSize: '13px', color: 'var(--md-sys-color-outline)' }}>
                    Toggle Sold Out badges, adjust pricing, or add new couture pieces.
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    style={{
                      padding: '9px 18px',
                      borderRadius: 'var(--md-shape-full)',
                      border: 'none',
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Icon name={showAddForm ? 'close' : 'add'} size={15} color="#ffffff" />
                    <span>{showAddForm ? 'Cancel' : 'Add New Outfit'}</span>
                  </button>
                </div>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleCreateProduct}
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    padding: '20px',
                    borderRadius: 'var(--md-shape-lg)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                    gap: '12px',
                    boxShadow: 'var(--md-elevation-1)'
                  }}
                >
                  {/* AI Smart Auto-Fill Card (Photo or Link: Groq -> OpenRouter -> Gemini) */}
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      backgroundColor: 'var(--md-sys-color-surface-container-low)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      borderRadius: 'var(--md-shape-md)',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Icon name="sparkles" size={17} color="var(--md-sys-color-primary)" />
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: '700' }}>
                            AI Smart Auto-Fill
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--md-sys-color-outline)' }}>
                            Groq &rarr; OpenRouter &rarr; Gemini &bull; Photo or Product Link
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        {[
                          { id: 'photo', label: 'From Photo', icon: 'sparkles' },
                          { id: 'link', label: 'From Link', icon: 'link' }
                        ].map((tab) => {
                          const active = aiMode === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setAiMode(tab.id);
                                setAiStatusMeta(null);
                              }}
                              style={{
                                padding: '6px 12px',
                                borderRadius: 'var(--md-shape-full)',
                                border: active
                                  ? 'none'
                                  : '1px solid var(--md-sys-color-outline-variant)',
                                backgroundColor: active
                                  ? 'var(--md-sys-color-primary)'
                                  : 'var(--md-sys-color-surface-container-lowest)',
                                color: active ? '#ffffff' : 'var(--md-sys-color-on-surface)',
                                fontSize: '11px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                            >
                              <Icon name={tab.icon} size={13} />
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {aiMode === 'photo' ? (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '10px'
                        }}
                      >
                        <label
                          style={{
                            padding: '8px 14px',
                            borderRadius: 'var(--md-shape-full)',
                            border: '1px solid var(--md-sys-color-outline-variant)',
                            backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <Icon name="add" size={14} />
                          <span>{aiPhotoFile ? aiPhotoFile.name : 'Choose Saree Photo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleSelectAiPhoto(e.target.files?.[0])}
                            style={{ display: 'none' }}
                          />
                        </label>

                        {aiPhotoPreview && (
                          <img
                            src={aiPhotoPreview}
                            alt="AI preview"
                            style={{
                              width: '38px',
                              height: '46px',
                              objectFit: 'cover',
                              borderRadius: 'var(--md-shape-xs)',
                              border: '1px solid var(--md-sys-color-outline-variant)'
                            }}
                          />
                        )}

                        <input
                          type="text"
                          placeholder="Optional price/note hint (e.g. Pure Kanjivaram ₹7990)"
                          value={aiCaptionHint}
                          onChange={(e) => setAiCaptionHint(e.target.value)}
                          style={{ ...inputStyle, flex: '1 1 210px', minWidth: 0 }}
                        />
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <input
                          type="url"
                          placeholder="Paste Amazon, Flipkart, Meesho, Instagram, or Boutique product URL..."
                          value={aiLinkUrl}
                          onChange={(e) => setAiLinkUrl(e.target.value)}
                          style={inputStyle}
                        />
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '8px',
                            alignItems: 'center'
                          }}
                        >
                          <input
                            type="text"
                            placeholder="Fallback: paste Instagram/Meesho caption or price note (optional)"
                            value={aiCaptionHint}
                            onChange={(e) => setAiCaptionHint(e.target.value)}
                            style={{ ...inputStyle, flex: '1 1 220px', minWidth: 0 }}
                          />
                          <label
                            style={{
                              padding: '8px 12px',
                              borderRadius: 'var(--md-shape-full)',
                              border: '1px solid var(--md-sys-color-outline-variant)',
                              backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                              fontSize: '11px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {aiPhotoFile ? 'Screenshot Attached' : '+ Screenshot Fallback'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSelectAiPhoto(e.target.files?.[0])}
                              style={{ display: 'none' }}
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {aiStatusMeta?.blockedBySite && (
                      <div
                        style={{
                          fontSize: '12px',
                          backgroundColor: '#fff8e1',
                          color: '#8d6e00',
                          border: '1px solid #ffe082',
                          borderRadius: 'var(--md-shape-sm)',
                          padding: '9px 12px',
                          lineHeight: 1.45
                        }}
                      >
                        <strong>Link Restricted:</strong> {aiStatusMeta.error}
                      </div>
                    )}

                    {aiStatusMeta?.ok && (
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#1b5e20',
                          backgroundColor: '#e8f5e9',
                          borderRadius: 'var(--md-shape-sm)',
                          padding: '7px 10px',
                          fontWeight: '600'
                        }}
                      >
                        Auto-filled via {aiStatusMeta.providerUsed} ({aiStatusMeta.modelUsed})
                        {aiStatusMeta.mirroredCount > 0
                          ? ` • Mirrored ${aiStatusMeta.mirroredCount} photo(s) to Cloudinary`
                          : ''}
                        . Review below and hit Publish.
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        disabled={isAnalyzingAi}
                        onClick={handleRunAiAutoFill}
                        style={{
                          backgroundColor: 'var(--md-sys-color-primary-container)',
                          color: 'var(--md-sys-color-on-primary-container)',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: 'var(--md-shape-full)',
                          fontSize: '12px',
                          fontWeight: '700',
                          cursor: isAnalyzingAi ? 'wait' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <Icon name="sparkles" size={14} />
                        <span>
                          {isAnalyzingAi
                            ? 'Analyzing with AI...'
                            : aiMode === 'link'
                              ? 'Auto-Fill from Link'
                              : 'Auto-Fill from Photo'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Outfit Name *"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    required
                    style={inputStyle}
                  />
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="Sarees">Sarees</option>
                    <option value="Lehenga Sarees">Lehenga Sarees</option>
                    <option value="Suits & Dresses">Suits &amp; Dresses</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Selling Price (₹) *"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    required
                    style={inputStyle}
                  />
                  <input
                    type="number"
                    placeholder="Original MRP (₹)"
                    value={newProduct.originalPrice}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, originalPrice: e.target.value })
                    }
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    placeholder="Fabric (e.g. Banarasi Silk)"
                    value={newProduct.fabric}
                    onChange={(e) => setNewProduct({ ...newProduct, fabric: e.target.value })}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    placeholder="Craft (e.g. Zari Brocade)"
                    value={newProduct.craft}
                    onChange={(e) => setNewProduct({ ...newProduct, craft: e.target.value })}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    placeholder="Color (e.g. Rose Gold)"
                    value={newProduct.color}
                    onChange={(e) => setNewProduct({ ...newProduct, color: e.target.value })}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    placeholder="Badge (e.g. New Arrival)"
                    value={newProduct.badge}
                    onChange={(e) => setNewProduct({ ...newProduct, badge: e.target.value })}
                    style={inputStyle}
                  />
                  <select
                    value={newProduct.sizeType || 'auto'}
                    onChange={(e) => setNewProduct({ ...newProduct, sizeType: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="auto">Sizing: Auto (Sarees Free / Suits XS–XXL)</option>
                    <option value="standard">Sizing: Standard (XS – XXL)</option>
                    <option value="free">Sizing: Free Size Only</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Tagline"
                    value={newProduct.tagline}
                    onChange={(e) => setNewProduct({ ...newProduct, tagline: e.target.value })}
                    style={{ ...inputStyle, gridColumn: '1 / -1' }}
                  />
                  <input
                    type="text"
                    placeholder="Blouse / Stitching Note"
                    value={newProduct.blouseInfo}
                    onChange={(e) => setNewProduct({ ...newProduct, blouseInfo: e.target.value })}
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    placeholder="Garment Care Note"
                    value={newProduct.care}
                    onChange={(e) => setNewProduct({ ...newProduct, care: e.target.value })}
                    style={inputStyle}
                  />
                  <textarea
                    rows={3}
                    placeholder="Product Description (drape, border detailing, occasions...)"
                    value={newProduct.description}
                    onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                    style={{ ...inputStyle, gridColumn: '1 / -1', resize: 'vertical' }}
                  />
                  <div style={{ gridColumn: '1 / -1' }}>
                    <ProductPhotoManager
                      images={newProduct.images || []}
                      urlInput={newProduct.imageUrl}
                      onUrlInputChange={(val) => setNewProduct({ ...newProduct, imageUrl: val })}
                      onAddUrl={() => {
                        const clean = newProduct.imageUrl.trim();
                        if (!clean) return;
                        setNewProduct((prev) => ({
                          ...prev,
                          images: [...(prev.images || []), toOptimizedCloudinaryUrl(clean)],
                          imageUrl: ''
                        }));
                      }}
                      onUploadFiles={(files) =>
                        handleUploadFiles(
                          files,
                          (urls) =>
                            setNewProduct((prev) => ({
                              ...prev,
                              images: [...(prev.images || []), ...urls]
                            })),
                          setIsUploadingNewImages
                        )
                      }
                      onRemoveImage={(idx) =>
                        setNewProduct((prev) => ({
                          ...prev,
                          images: (prev.images || []).filter((_, i) => i !== idx)
                        }))
                      }
                      isUploading={isUploadingNewImages}
                      cloudinaryReady={cloudinaryReady}
                    />
                  </div>
                  <button
                    type="submit"
                    style={{
                      gridColumn: '1 / -1',
                      backgroundColor: 'var(--md-sys-color-primary)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '11px',
                      borderRadius: 'var(--md-shape-full)',
                      fontWeight: '600',
                      fontSize: '13px',
                      cursor: 'pointer'
                    }}
                  >
                    Publish Outfit to Storefront
                  </button>
                </form>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {products.map((product) => {
                  const isEditing = editingProductId === product.id;
                  const inStock = product.inStock !== false;
                  return (
                    <div
                      key={product.id}
                      style={{
                        backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                        borderRadius: 'var(--md-shape-md)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        padding: '14px 18px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '14px'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          flex: '1 1 280px'
                        }}
                      >
                        <img
                          src={product.images?.[0]}
                          alt={product.name}
                          style={{
                            width: '54px',
                            height: '68px',
                            objectFit: 'cover',
                            objectPosition: 'center top',
                            borderRadius: 'var(--md-shape-sm)'
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: '700', fontSize: '15px' }}>{product.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
                            {product.category} &bull; {product.fabric}
                          </div>
                          {!isEditing && (
                            <div style={{ fontSize: '13px', marginTop: '4px' }}>
                              <strong style={{ color: 'var(--md-sys-color-primary)' }}>
                                ₹{Number(product.price).toLocaleString('en-IN')}
                              </strong>{' '}
                              <span
                                style={{
                                  textDecoration: 'line-through',
                                  color: 'var(--md-sys-color-outline)',
                                  fontSize: '12px'
                                }}
                              >
                                ₹{Number(product.originalPrice).toLocaleString('en-IN')}
                              </span>
                              {product.badge && (
                                <span
                                  style={{
                                    marginLeft: '8px',
                                    fontSize: '10px',
                                    backgroundColor: 'var(--md-sys-color-primary-container)',
                                    color: 'var(--md-sys-color-on-primary-container)',
                                    padding: '2px 8px',
                                    borderRadius: 'var(--md-shape-full)',
                                    fontWeight: '700'
                                  }}
                                >
                                  {product.badge}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div
                          style={{
                            width: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            marginTop: '4px'
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              gap: '8px',
                              flexWrap: 'wrap',
                              alignItems: 'center'
                            }}
                          >
                            <input
                              type="number"
                              value={productDraft.price}
                              onChange={(e) =>
                                setProductDraft({ ...productDraft, price: e.target.value })
                              }
                              placeholder="Price"
                              style={{ ...inputStyle, width: '100px' }}
                            />
                            <input
                              type="number"
                              value={productDraft.originalPrice}
                              onChange={(e) =>
                                setProductDraft({
                                  ...productDraft,
                                  originalPrice: e.target.value
                                })
                              }
                              placeholder="MRP"
                              style={{ ...inputStyle, width: '100px' }}
                            />
                            <input
                              type="text"
                              value={productDraft.badge}
                              onChange={(e) =>
                                setProductDraft({ ...productDraft, badge: e.target.value })
                              }
                              placeholder="Badge"
                              style={{ ...inputStyle, width: '130px' }}
                            />
                            <select
                              value={productDraft.sizeType || 'auto'}
                              onChange={(e) =>
                                setProductDraft({ ...productDraft, sizeType: e.target.value })
                              }
                              style={{ ...inputStyle, width: '185px' }}
                            >
                              <option value="auto">Sizing: Auto</option>
                              <option value="standard">Sizing: XS–XXL</option>
                              <option value="free">Sizing: Free Size</option>
                            </select>
                          </div>

                          <ProductPhotoManager
                            images={productDraft.images || []}
                            urlInput={productDraft.imageUrlInput || ''}
                            onUrlInputChange={(val) =>
                              setProductDraft({ ...productDraft, imageUrlInput: val })
                            }
                            onAddUrl={() => {
                              const clean = (productDraft.imageUrlInput || '').trim();
                              if (!clean) return;
                              setProductDraft((prev) => ({
                                ...prev,
                                images: [...(prev.images || []), toOptimizedCloudinaryUrl(clean)],
                                imageUrlInput: ''
                              }));
                            }}
                            onUploadFiles={(files) =>
                              handleUploadFiles(
                                files,
                                (urls) =>
                                  setProductDraft((prev) => ({
                                    ...prev,
                                    images: [...(prev.images || []), ...urls]
                                  })),
                                setIsUploadingEditImages
                              )
                            }
                            onRemoveImage={(idx) =>
                              setProductDraft((prev) => ({
                                ...prev,
                                images: (prev.images || []).filter((_, i) => i !== idx)
                              }))
                            }
                            isUploading={isUploadingEditImages}
                            cloudinaryReady={cloudinaryReady}
                          />

                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => handleSaveProductEdit(product.id)}
                              style={{
                                padding: '8px 16px',
                                borderRadius: 'var(--md-shape-full)',
                                border: 'none',
                                backgroundColor: 'var(--md-sys-color-primary)',
                                color: '#ffffff',
                                fontSize: '12px',
                                fontWeight: '600',
                                cursor: 'pointer'
                              }}
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProductId(null)}
                              style={{
                                padding: '8px 14px',
                                borderRadius: 'var(--md-shape-full)',
                                border: '1px solid var(--md-sys-color-outline-variant)',
                                backgroundColor: 'transparent',
                                fontSize: '12px',
                                cursor: 'pointer'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            flexWrap: 'wrap'
                          }}
                        >
                          <button
                            onClick={() => handleStartEditProduct(product)}
                            style={{
                              padding: '7px 14px',
                              borderRadius: 'var(--md-shape-full)',
                              border: '1px solid var(--md-sys-color-outline-variant)',
                              backgroundColor: 'transparent',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px'
                            }}
                          >
                            <Icon name="edit" size={14} />
                            <span>Edit Price &amp; Photos</span>
                          </button>

                          <button
                            onClick={() => {
                              onUpdateProduct(product.id, { inStock: !inStock });
                              if (onShowToast) {
                                onShowToast(
                                  `${product.name} marked as ${!inStock ? 'In Stock' : 'Sold Out'}`
                                );
                              }
                            }}
                            style={{
                              padding: '7px 14px',
                              borderRadius: 'var(--md-shape-full)',
                              border: 'none',
                              backgroundColor: inStock ? '#e8f5e9' : '#ffebee',
                              color: inStock ? '#1b5e20' : '#c62828',
                              fontSize: '12px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {inStock ? '● In Stock' : '○ Sold Out'}
                          </button>

                          <button
                            onClick={() =>
                              showAlert(
                                'Delete Outfit?',
                                `Permanently remove "${product.name}" from Cloud Firestore?`,
                                'warning',
                                () => {
                                  if (onDeleteProduct) onDeleteProduct(product.id);
                                  if (onShowToast) onShowToast(`Removed "${product.name}"`);
                                }
                              )
                            }
                            style={{
                              padding: '7px 12px',
                              borderRadius: 'var(--md-shape-full)',
                              border: '1px solid #ffcdd2',
                              backgroundColor: '#fff5f5',
                              color: '#c62828',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: CUSTOMERS DIRECTORY (FIRESTORE) */}
          {activeTab === 'customers' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>
                  Registered Customers ({customers.length})
                </h2>
                <span style={{ fontSize: '13px', color: 'var(--md-sys-color-outline)' }}>
                  Synced profiles, saved delivery addresses, active bags &amp; wishlists from
                  Firestore.
                </span>
              </div>

              {customers.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '50px 20px',
                    backgroundColor: 'var(--md-sys-color-surface-container-low)',
                    borderRadius: 'var(--md-shape-lg)',
                    color: 'var(--md-sys-color-outline)'
                  }}
                >
                  <Icon name="user" size={40} color="var(--md-sys-color-outline)" />
                  <h4 style={{ margin: '12px 0 4px 0', color: 'var(--md-sys-color-on-surface)' }}>
                    No Registered Customers Yet
                  </h4>
                  <p style={{ fontSize: '13px', margin: 0 }}>
                    Shoppers who sign in via Google on the storefront will appear here live.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {customers.map((cust) => {
                    const custOrders = orders.filter(
                      (o) =>
                        o.customerPhoneNormalized === cust.phone ||
                        o.customerId === cust.id ||
                        (cust.email &&
                          o.customerEmail &&
                          o.customerEmail.toLowerCase() === cust.email.toLowerCase())
                    );
                    const totalSpend = custOrders
                      .filter((o) => o.trackingStage !== 'Cancelled')
                      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

                    return (
                      <div
                        key={cust.phone}
                        style={{
                          backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                          borderRadius: 'var(--md-shape-lg)',
                          border: '1px solid var(--md-sys-color-outline-variant)',
                          padding: '16px 18px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px'
                        }}
                      >
                        <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ fontSize: '15px' }}>{cust.name || 'Customer'}</strong>
                            {cust.id && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  backgroundColor: 'var(--md-sys-color-primary-container)',
                                  color: 'var(--md-sys-color-on-primary-container)',
                                  padding: '2px 8px',
                                  borderRadius: 'var(--md-shape-full)'
                                }}
                              >
                                {cust.id}
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: 'var(--md-sys-color-outline)',
                              marginTop: '3px'
                            }}
                          >
                            +91 {cust.phone}
                            {cust.email ? ` • ${cust.email}` : ''}
                          </div>
                          {cust.address?.addressLine && (
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--md-sys-color-on-surface-variant)',
                                marginTop: '4px'
                              }}
                            >
                              Address: {cust.address.addressLine}, {cust.address.city} -{' '}
                              {cust.address.pincode}
                            </div>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            gap: '10px',
                            flexWrap: 'wrap',
                            fontSize: '12px'
                          }}
                        >
                          <span
                            style={{
                              backgroundColor: 'var(--md-sys-color-surface-container)',
                              padding: '5px 10px',
                              borderRadius: 'var(--md-shape-sm)',
                              fontWeight: '600'
                            }}
                          >
                            {custOrders.length} Orders &bull; ₹{totalSpend.toLocaleString('en-IN')}
                          </span>
                          <span
                            style={{
                              backgroundColor: 'var(--md-sys-color-surface-container)',
                              padding: '5px 10px',
                              borderRadius: 'var(--md-shape-sm)'
                            }}
                          >
                            Bag: {Array.isArray(cust.cart) ? cust.cart.length : 0} &bull; Saved:{' '}
                            {Array.isArray(cust.wishlist) ? cust.wishlist.length : 0}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: STORE & UPI SETTINGS */}
          {activeTab === 'settings' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: '24px',
                alignItems: 'start'
              }}
            >
              <form
                onSubmit={handleSettingsSubmit}
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                  padding: '24px',
                  borderRadius: 'var(--md-shape-lg)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  boxShadow: 'var(--md-elevation-1)'
                }}
              >
                <div>
                  <h2 style={{ fontSize: '17px', fontWeight: '700', margin: '0 0 4px 0' }}>
                    Dynamic UPI &amp; Contact Settings
                  </h2>
                  <p style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)', margin: 0 }}>
                    Changes here update checkout QR codes and WhatsApp stylist links immediately.
                  </p>
                </div>

                <div>
                  <label
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      display: 'block',
                      marginBottom: '6px'
                    }}
                  >
                    Boutique UPI ID (VPA) *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. yourname@okicici or boutique@ybl"
                    value={settingsDraft.upiId || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, upiId: e.target.value })}
                    required
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      display: 'block',
                      marginBottom: '6px'
                    }}
                  >
                    Merchant Display Name (Shown in GPay / PhonePe)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sarita Fashions"
                    value={settingsDraft.merchantName || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, merchantName: e.target.value })
                    }
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      display: 'block',
                      marginBottom: '6px'
                    }}
                  >
                    Stylist WhatsApp Number (With 91 country code)
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. 91XXXXXXXXXX"
                    value={settingsDraft.whatsappPhone || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, whatsappPhone: e.target.value })
                    }
                    style={inputStyle}
                  />
                </div>

                {STORE_CHARGE_FIELDS.map((field) => {
                  const selectedMode = settingsDraft[field.modeKey] || 'not_set';
                  return (
                    <div key={field.key}>
                      <label
                        style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          display: 'block',
                          marginBottom: '6px'
                        }}
                      >
                        {field.label}
                      </label>
                      <select
                        value={selectedMode}
                        onChange={(e) => {
                          const nextMode = e.target.value;
                          setSettingsDraft({
                            ...settingsDraft,
                            [field.modeKey]: nextMode,
                            [field.amountKey]:
                              nextMode === 'paid' ? settingsDraft[field.amountKey] || '' : 0
                          });
                        }}
                        style={inputStyle}
                      >
                        <option value="not_set">{field.notSetOption}</option>
                        <option value="free">{field.freeOption}</option>
                        <option value="paid">{field.paidOption}</option>
                      </select>
                      <p
                        style={{
                          fontSize: '11px',
                          color: 'var(--md-sys-color-outline)',
                          margin: '5px 0 0 0'
                        }}
                      >
                        {field.helperText}
                      </p>

                      {selectedMode === 'paid' && (
                        <div style={{ marginTop: '10px' }}>
                          <label
                            style={{
                              fontSize: '12px',
                              fontWeight: '600',
                              display: 'block',
                              marginBottom: '6px'
                            }}
                          >
                            {field.amountLabel}
                          </label>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            placeholder={field.placeholder}
                            value={settingsDraft[field.amountKey] || ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                [field.amountKey]: e.target.value
                              })
                            }
                            style={inputStyle}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="submit"
                  style={{
                    backgroundColor: 'var(--md-sys-color-primary)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '12px 22px',
                    borderRadius: 'var(--md-shape-full)',
                    fontWeight: '600',
                    fontSize: '13px',
                    cursor: 'pointer',
                    width: 'fit-content'
                  }}
                >
                  Save Store Settings
                </button>
              </form>

              {/* Live Test UPI QR Verification Card */}
              <div
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  padding: '24px',
                  borderRadius: 'var(--md-shape-lg)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    color: 'var(--md-sys-color-primary)'
                  }}
                >
                  Live UPI QR Preview (Test ₹100)
                </span>
                {isPreviewUpiValid ? (
                  <>
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        padding: '12px',
                        borderRadius: 'var(--md-shape-md)',
                        border: '1px solid var(--md-sys-color-outline-variant)'
                      }}
                    >
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&data=${encodeURIComponent(
                          previewUpiUri
                        )}`}
                        alt="Live UPI QR Test"
                        style={{ width: '170px', height: '170px', display: 'block' }}
                      />
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--md-sys-color-on-surface-variant)'
                      }}
                    >
                      Scan with GPay / PhonePe to verify payee name shows:{' '}
                      <strong>{settingsDraft.merchantName || 'Sarita Fashions'}</strong>
                    </div>
                  </>
                ) : (
                  <p
                    style={{
                      fontSize: '12px',
                      color: 'var(--md-sys-color-outline)',
                      margin: '16px 0'
                    }}
                  >
                    Enter a valid UPI ID (e.g. <code>yourname@bank</code>) to generate a live test
                    QR preview.
                  </p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast Notification on Admin Page */}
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
