import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import WishlistModal from './components/WishlistModal';
import AuthModal from './components/AuthModal';
import OrderSuccessModal from './components/OrderSuccessModal';
import OrdersDrawer from './components/OrdersDrawer';
import AdminDashboard from './components/AdminDashboard';
import Icon from './components/Icon';
import { getDefaultStoreSettings, buildWhatsAppUrl } from './config/storeConfig';
import {
  getCartItemKey,
  getDefaultSizeForProduct,
  getItemQuantity,
  getTotalCartUnits
} from './utils/fashionHelpers';
import {
  isAdminUser,
  isFirebaseConfigured,
  signOutAdmin,
  subscribeToAuthState
} from './services/firebase';
import {
  deleteProductFromDb,
  ensureInitialStoreSettingsSeeded,
  findCustomerByPhoneFromDb,
  isFirestoreAvailable,
  normalizeIndianPhone,
  saveOrderToDb,
  saveProductToDb,
  saveStoreSettingsToDb,
  subscribeToCustomerOrders,
  subscribeToCustomers,
  subscribeToOrders,
  subscribeToProducts,
  subscribeToStoreSettings,
  syncCustomerBagAndWishlistToDb,
  updateOrderInDb,
  updateProductInDb,
  upsertCustomerToDb
} from './services/firestoreService';

const DEFAULT_STORE_SETTINGS = getDefaultStoreSettings();

const mergeUniqueById = (baseItems, incomingItems) => {
  const seen = new Set();
  const merged = [];
  [...(incomingItems || []), ...(baseItems || [])].forEach((item) => {
    if (item?.id && !seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  });
  return merged;
};

const isAdminPathname = () => window.location.pathname.replace(/\/+$/, '') === '/admin';

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isAdminRoute, setIsAdminRoute] = useState(isAdminPathname);

  // Sync browser back/forward navigation between `/` and `/admin` and update tab title
  useEffect(() => {
    const handlePopState = () => setIsAdminRoute(isAdminPathname());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = isAdminRoute
      ? 'Sarita Fashions Admin | Boutique Operations'
      : 'Sarita Fashions | Ethnic Couture';
  }, [isAdminRoute]);

  const navigateToStore = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load initial cart and wishlist from browser localStorage (default to empty [])
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('sarita_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('sarita_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeProduct, setActiveProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [successOrder, setSuccessOrder] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Dynamic Catalog Products (loaded from Cloud Firestore + cached locally)
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('sarita_products');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCatalogLoading, setIsCatalogLoading] = useState(() => isFirestoreAvailable());

  useEffect(() => {
    try {
      localStorage.setItem('sarita_products', JSON.stringify(products));
    } catch (e) {
      console.error('Failed to sync products', e);
    }
  }, [products]);

  // Dynamic Store UPI & Concierge Settings (persisted in localStorage)
  const [storeSettings, setStoreSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('sarita_store_settings');
      return saved ? { ...DEFAULT_STORE_SETTINGS, ...JSON.parse(saved) } : DEFAULT_STORE_SETTINGS;
    } catch {
      return DEFAULT_STORE_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sarita_store_settings', JSON.stringify(storeSettings));
    } catch (e) {
      console.error('Failed to sync store settings', e);
    }
  }, [storeSettings]);

  // Orders history (synced live with Firestore + cached in localStorage)
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('sarita_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Order IDs created on this device so guest shoppers can still track their own orders live
  const [myOrderIds, setMyOrderIds] = useState(() => {
    try {
      const saved = localStorage.getItem('sarita_my_order_ids');
      if (saved) return JSON.parse(saved);
      const legacyOrders = JSON.parse(localStorage.getItem('sarita_orders') || '[]');
      return legacyOrders.map((o) => o.orderId).filter(Boolean);
    } catch {
      return [];
    }
  });

  // Registered customer profiles (subscribed live for Admin CRM view)
  const [customers, setCustomers] = useState([]);

  // Cloud database connection status
  const [dbStatus, setDbStatus] = useState(() =>
    isFirestoreAvailable() ? 'connecting' : 'offline'
  );
  const [dbError, setDbError] = useState('');

  // Firebase Auth state (used for Admin authentication & verified customer queries)
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return undefined;
    }
    return subscribeToAuthState((user) => {
      setFirebaseUser(user);
      setAuthLoading(false);
    });
  }, []);

  const isAdminAuthenticated = isAdminUser(firebaseUser);

  // Sync orders to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sarita_orders', JSON.stringify(orders));
    } catch (e) {
      console.error('Failed to sync orders', e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('sarita_my_order_ids', JSON.stringify(myOrderIds));
    } catch (e) {
      console.error('Failed to sync my order IDs', e);
    }
  }, [myOrderIds]);

  // Seed initial store settings once authenticated as Admin
  useEffect(() => {
    if (!isFirestoreAvailable() || !isAdminAuthenticated) {
      return;
    }
    ensureInitialStoreSettingsSeeded(DEFAULT_STORE_SETTINGS).catch((err) => {
      console.warn('Could not seed default store settings:', err);
    });
  }, [isAdminAuthenticated]);

  // Subscribe to public storefront catalog & store settings from Firestore
  useEffect(() => {
    if (!isFirestoreAvailable()) {
      return undefined;
    }

    let cancelled = false;
    const handleDbError = (err) => {
      if (cancelled) return;
      console.error('Firestore sync error:', err);
      setDbStatus('error');
      setDbError(err?.message || 'Unable to sync with Cloud Firestore.');
      setIsCatalogLoading(false);
    };

    const unsubProducts = subscribeToProducts((cloudProducts) => {
      if (cancelled) return;
      setDbStatus('live');
      setDbError('');
      setProducts(cloudProducts);
      setIsCatalogLoading(false);
    }, handleDbError);

    const unsubSettings = subscribeToStoreSettings((cloudSettings) => {
      if (cancelled) return;
      setDbStatus('live');
      setDbError('');
      setStoreSettings({ ...DEFAULT_STORE_SETTINGS, ...cloudSettings });
    }, handleDbError);

    return () => {
      cancelled = true;
      unsubProducts();
      unsubSettings();
    };
  }, []);

  // Subscribe to Admin-wide orders/customers when authenticated as Admin,
  // or scoped customer orders only on Storefront.
  useEffect(() => {
    if (!isFirestoreAvailable()) {
      return undefined;
    }

    let cancelled = false;
    if (isAdminRoute && isAdminAuthenticated) {
      const unsubAllOrders = subscribeToOrders(
        (cloudOrders) => {
          if (cancelled) return;
          setDbStatus('live');
          setDbError('');
          setOrders(cloudOrders);
        },
        (err) => {
          if (cancelled) return;
          console.error('Firestore orders sync error:', err);
          setDbStatus('error');
          setDbError(err?.message || 'Unable to sync orders with Cloud Firestore.');
        }
      );

      const unsubAllCustomers = subscribeToCustomers(
        (cloudCustomers) => {
          if (!cancelled) setCustomers(cloudCustomers);
        },
        (err) => {
          console.warn('Firestore customers subscription issue:', err);
        }
      );

      return () => {
        cancelled = true;
        unsubAllOrders();
        unsubAllCustomers();
      };
    }

    const activeCustomerEmail =
      firebaseUser?.email && !isAdminAuthenticated ? firebaseUser.email : '';
    const unsubMyOrders = subscribeToCustomerOrders(
      { orderIds: myOrderIds, customerEmail: activeCustomerEmail },
      (scopedOrders) => {
        if (!cancelled) setOrders(scopedOrders);
      }
    );

    return () => {
      cancelled = true;
      unsubMyOrders();
    };
  }, [isAdminRoute, isAdminAuthenticated, myOrderIds, firebaseUser?.email]);

  // Handle new order placed (from UPI or COD)
  const handleOrderCompleted = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev.filter((o) => o.orderId !== newOrder.orderId)]);
    setMyOrderIds((prev) => (prev.includes(newOrder.orderId) ? prev : [newOrder.orderId, ...prev]));
    setSuccessOrder(newOrder);
    saveOrderToDb(newOrder).catch((err) => {
      console.error('Failed to save order to Firestore', err);
      showToast('Order saved locally; cloud sync pending');
    });
  };

  // Admin: update order tracking or UPI verification
  const handleUpdateOrder = (orderId, updates) => {
    setOrders((prev) =>
      prev.map((order) => (order.orderId === orderId ? { ...order, ...updates } : order))
    );
    updateOrderInDb(orderId, updates).catch((err) => {
      console.error('Failed to update order in Firestore', err);
      showToast('Could not sync order update to cloud');
    });
  };

  // Admin: store settings save
  const handleSaveStoreSettings = (nextSettings) => {
    setStoreSettings(nextSettings);
    saveStoreSettingsToDb(nextSettings).catch((err) => {
      console.error('Failed to save store settings to Firestore', err);
      showToast('Could not sync store settings to cloud');
    });
  };

  // Admin: catalog handlers
  const handleUpdateProduct = (productId, updates) => {
    setProducts((prev) =>
      prev.map((product) => (product.id === productId ? { ...product, ...updates } : product))
    );
    updateProductInDb(productId, updates).catch((err) => {
      console.error('Failed to update product in Firestore', err);
      showToast('Could not sync product update to cloud');
    });
  };

  const handleAddProduct = (newProduct) => {
    const productWithOrder = { ...newProduct, sortOrder: -Date.now() };
    setProducts((prev) => [productWithOrder, ...prev]);
    saveProductToDb(productWithOrder).catch((err) => {
      console.error('Failed to add product to Firestore', err);
      showToast('Could not save new product to cloud');
    });
  };

  const handleDeleteProduct = (productId) => {
    setProducts((prev) => prev.filter((product) => product.id !== productId));
    deleteProductFromDb(productId).catch((err) => {
      console.error('Failed to delete product from Firestore', err);
      showToast('Could not delete product from cloud');
    });
  };

  // Current logged in user (persisted in localStorage)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sarita_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Persist user profile to localStorage
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('sarita_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('sarita_user');
      }
    } catch (e) {
      console.error('Failed to sync sarita_user', e);
    }
  }, [currentUser]);

  const saveUserToLocalRegistry = (userData) => {
    try {
      const cleanPhone = normalizeIndianPhone(userData?.phone);
      if (!cleanPhone) return;
      const allUsers = JSON.parse(localStorage.getItem('sarita_users_registry') || '{}');
      allUsers[cleanPhone] = userData;
      localStorage.setItem('sarita_users_registry', JSON.stringify(allUsers));
    } catch (e) {
      console.error('Failed to save to users registry', e);
    }
  };

  // Restore saved cloud bag/wishlist when a signed-in user loads
  useEffect(() => {
    const cleanPhone = normalizeIndianPhone(currentUser?.phone);
    if (!cleanPhone || !isFirestoreAvailable()) return;

    let cancelled = false;
    findCustomerByPhoneFromDb(cleanPhone)
      .then((cloudUser) => {
        if (cancelled || !cloudUser) return;
        if (Array.isArray(cloudUser.wishlist) && cloudUser.wishlist.length > 0) {
          setWishlist((prev) => mergeUniqueById(prev, cloudUser.wishlist));
        }
        if (Array.isArray(cloudUser.cart) && cloudUser.cart.length > 0) {
          setCartItems((prev) => (prev.length === 0 ? cloudUser.cart : prev));
        }
        if (cloudUser.address) {
          setCurrentUser((prev) =>
            prev && !prev.address ? { ...prev, address: cloudUser.address } : prev
          );
        }
      })
      .catch((err) => console.warn('Could not sync signed-in customer data from Firestore', err));

    return () => {
      cancelled = true;
    };
  }, [currentUser?.phone]);

  const handleSignup = async (userData) => {
    setCurrentUser(userData);
    saveUserToLocalRegistry(userData);
    try {
      await upsertCustomerToDb({
        ...userData,
        cart: cartItems,
        wishlist
      });
    } catch (e) {
      console.error('Failed to save customer profile to Firestore', e);
    }
    showToast(`Welcome ${userData.name}! Customer ID: ${userData.id}`);
  };

  const handleLogin = async ({ phone, customer }) => {
    const cleanPhone = normalizeIndianPhone(phone);
    let existingUser = customer || null;

    if (!existingUser && cleanPhone) {
      try {
        existingUser = await findCustomerByPhoneFromDb(cleanPhone);
      } catch (e) {
        console.warn('Firestore login lookup failed, falling back to local cache', e);
      }
    }

    if (!existingUser) {
      try {
        const allUsers = JSON.parse(localStorage.getItem('sarita_users_registry') || '{}');
        if (allUsers[cleanPhone]) {
          existingUser = allUsers[cleanPhone];
        }
      } catch (e) {
        console.error('Failed to read users registry', e);
      }
    }

    if (!existingUser) {
      return { success: false, message: 'Number not registered. Please create a new profile.' };
    }

    setCurrentUser(existingUser);
    saveUserToLocalRegistry(existingUser);
    if (Array.isArray(existingUser.wishlist) && existingUser.wishlist.length > 0) {
      setWishlist((prev) => mergeUniqueById(prev, existingUser.wishlist));
    }
    if (
      Array.isArray(existingUser.cart) &&
      existingUser.cart.length > 0 &&
      cartItems.length === 0
    ) {
      setCartItems(existingUser.cart);
    }
    showToast(`Welcome back, ${existingUser.name}!`);
    return { success: true };
  };

  const handleLogout = () => {
    setCurrentUser(null);
    if (!isAdminAuthenticated) {
      signOutAdmin().catch(() => {});
    }
    showToast('Logged out successfully');
  };

  const handleSaveAddress = async (address) => {
    if (currentUser) {
      const updated = { ...currentUser, address };
      setCurrentUser(updated);
      saveUserToLocalRegistry(updated);
      try {
        await upsertCustomerToDb(updated);
      } catch (e) {
        console.error('Failed to update address in Firestore', e);
      }
      showToast('Delivery address saved successfully');
    }
  };

  // Persist cart to localStorage & Firestore customer profile on change
  useEffect(() => {
    try {
      localStorage.setItem('sarita_cart', JSON.stringify(cartItems));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
    if (currentUser?.phone) {
      syncCustomerBagAndWishlistToDb(currentUser.phone, {
        cart: cartItems,
        wishlist,
        authUid: firebaseUser?.uid || currentUser?.authUid
      }).catch(() => {});
    }
  }, [cartItems, currentUser?.phone, currentUser?.authUid, firebaseUser?.uid, wishlist]);

  // Persist wishlist to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem('sarita_wishlist', JSON.stringify(wishlist));
    } catch (e) {
      console.error('Failed to save wishlist to localStorage', e);
    }
  }, [wishlist]);

  const categories = ['All', 'Sarees', 'Lehenga Sarees', 'Suits & Dresses'];

  // Toast notification helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Toggle Wishlist
  const handleToggleWishlist = (product) => {
    if (wishlist.some((item) => item.id === product.id)) {
      setWishlist((prev) => prev.filter((item) => item.id !== product.id));
      showToast(`Removed from wishlist: ${product.name}`);
    } else {
      setWishlist((prev) => [...prev, product]);
      showToast(`Added to wishlist: ${product.name}`);
    }
  };

  // Filtering products
  const filteredProducts = products.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.fabric.toLowerCase().includes(query) ||
      item.color.toLowerCase().includes(query) ||
      item.craft.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  const handleAddToCart = (product, options = {}) => {
    const normalizedItem = {
      ...product,
      selectedSize: product.selectedSize || getDefaultSizeForProduct(product),
      quantity: getItemQuantity(product)
    };
    const incomingKey = getCartItemKey(normalizedItem);

    setCartItems((prev) => {
      const existingIdx = prev.findIndex((item) => getCartItemKey(item) === incomingKey);
      if (existingIdx !== -1) {
        return prev.map((item, idx) =>
          idx === existingIdx
            ? { ...item, quantity: getItemQuantity(item) + normalizedItem.quantity }
            : item
        );
      }
      return [...prev, normalizedItem];
    });

    showToast(`Added to bag: ${product.name} (${normalizedItem.selectedSize})`);
    if (options.openCart) {
      setIsCartOpen(true);
    }
  };

  const handleUpdateCartQuantity = (index, delta) => {
    setCartItems((prev) =>
      prev
        .map((item, i) => {
          if (i !== index) return item;
          const nextQty = getItemQuantity(item) + delta;
          return nextQty <= 0 ? null : { ...item, quantity: nextQty };
        })
        .filter(Boolean)
    );
  };

  const handleRemoveItem = (index) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
    showToast('Item removed from shopping bag');
  };

  const toastBanner = toastMessage ? (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: '#320c16',
        color: '#ffd9de',
        padding: '10px 20px',
        borderRadius: 'var(--md-shape-full)',
        fontSize: '13px',
        fontWeight: '600',
        boxShadow: 'var(--md-elevation-3)',
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}
    >
      <Icon name="check_circle" size={18} color="#ffd9de" />
      <span>{toastMessage}</span>
    </div>
  ) : null;

  // Filter orders visible to the current shopper (never expose other shoppers' orders)
  const normalizedCurrentPhone = normalizeIndianPhone(currentUser?.phone);
  const customerOrders = orders.filter((order) => {
    if (myOrderIds.includes(order.orderId)) return true;
    if (!currentUser) return false;
    if (
      normalizedCurrentPhone &&
      normalizeIndianPhone(order.customerPhone) === normalizedCurrentPhone
    ) {
      return true;
    }
    if (currentUser.id && order.customerId === currentUser.id) return true;
    if (
      currentUser.email &&
      order.customerEmail &&
      order.customerEmail.toLowerCase() === currentUser.email.toLowerCase()
    ) {
      return true;
    }
    return false;
  });

  // Dedicated full-page Admin workspace at `/admin`
  if (isAdminRoute) {
    return (
      <>
        {toastBanner}
        <AdminDashboard
          onBackToStore={navigateToStore}
          orders={orders}
          onUpdateOrder={handleUpdateOrder}
          products={products}
          onUpdateProduct={handleUpdateProduct}
          onAddProduct={handleAddProduct}
          onDeleteProduct={handleDeleteProduct}
          storeSettings={storeSettings}
          onSaveStoreSettings={handleSaveStoreSettings}
          customers={customers}
          dbStatus={dbStatus}
          dbError={dbError}
          adminUser={firebaseUser}
          isAdminAuthenticated={isAdminAuthenticated}
          authLoading={authLoading}
          onShowToast={showToast}
        />
      </>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {toastBanner}

      {/* Material You Navigation Header */}
      <Header
        cartCount={getTotalCartUnits(cartItems)}
        onOpenCart={() => setIsCartOpen(true)}
        activeCategory={selectedCategory}
        onCategorySelect={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        wishlistCount={wishlist.length}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* Catalog & Filter Section */}
      <main id="catalog-grid" className="sf-main-catalog">
        {/* Category Pills Navigation (Option A: Clean sub-header row) */}
        <div className="sf-filter-bar">
          {/* Main Category Tabs */}
          <div className="sf-category-pills">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 'var(--md-shape-full)',
                    border: isActive ? 'none' : '1px solid var(--md-sys-color-outline-variant)',
                    backgroundColor: isActive
                      ? 'var(--md-sys-color-primary)'
                      : 'var(--md-sys-color-surface-container-high)',
                    color: isActive ? '#ffffff' : 'var(--md-sys-color-on-surface)',
                    fontSize: '13px',
                    fontWeight: isActive ? '600' : '500',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: isActive ? 'var(--md-elevation-1)' : 'none'
                  }}
                >
                  {isActive && <Icon name="check" size={14} color="#ffffff" />}
                  {cat === 'All' ? 'All Collection' : cat}
                </button>
              );
            })}
          </div>

          {/* Results Counter / Active Search Indicator */}
          <div style={{ fontSize: '13px', color: 'var(--md-sys-color-outline)' }}>
            Showing <strong>{filteredProducts.length}</strong> pieces{' '}
            {searchQuery && (
              <span>
                matching "<strong>{searchQuery}</strong>"{' '}
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--md-sys-color-primary)',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '12px',
                    padding: 0,
                    marginLeft: '4px'
                  }}
                >
                  (Clear)
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Section Header */}
        <div
          style={{
            marginBottom: '16px'
          }}
        >
          <h2 className="sf-catalog-title">
            {selectedCategory === 'All' ? 'Curated Festive & Bridal Edit' : selectedCategory}
          </h2>
        </div>

        {/* Product Cards Grid */}
        {isCatalogLoading && products.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              borderRadius: 'var(--md-shape-lg)',
              color: 'var(--md-sys-color-outline)'
            }}
          >
            <h3 style={{ fontSize: '18px', color: 'var(--md-sys-color-on-surface)' }}>
              Loading boutique collection...
            </h3>
            <p style={{ fontSize: '13px', marginTop: '6px' }}>
              Fetching latest curated pieces from Sarita Fashions.
            </p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              borderRadius: 'var(--md-shape-lg)'
            }}
          >
            <Icon
              name={products.length === 0 ? 'bag' : 'manage_search'}
              size={48}
              color="var(--md-sys-color-outline)"
              style={{ marginBottom: '8px' }}
            />
            <h3 style={{ fontSize: '18px', marginTop: '12px' }}>
              {products.length === 0 ? 'Collection coming soon' : 'No outfits found'}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--md-sys-color-outline)', marginTop: '4px' }}>
              {products.length === 0
                ? 'Our curated pieces will appear here once published from boutique admin.'
                : 'Try searching for a different keyword or reset your filter.'}
            </p>
            {products.length > 0 && (
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                style={{
                  marginTop: '16px',
                  padding: '8px 20px',
                  borderRadius: 'var(--md-shape-full)',
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '13px'
                }}
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="sf-catalog-grid">
            {filteredProducts.map((product) => {
              const cartQty = cartItems
                .filter((item) => item.id === product.id)
                .reduce((sum, item) => sum + getItemQuantity(item), 0);
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQuantity={cartQty}
                  onQuickView={setActiveProduct}
                  onAddToCart={handleAddToCart}
                  onOpenCart={() => setIsCartOpen(true)}
                  isWishlisted={wishlist.some((w) => w.id === product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  storeSettings={storeSettings}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="sf-footer">
        <div className="sf-footer-grid">
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '10px'
              }}
            >
              <img
                src="/images/logo.png"
                alt="Sarita Fashions Logo"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: 'var(--md-shape-full)',
                  objectFit: 'cover',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  flexShrink: 0
                }}
              />
              <h3
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '20px',
                  color: 'var(--md-sys-color-primary)',
                  margin: 0
                }}
              >
                SARITA FASHIONS
              </h3>
            </div>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--md-sys-color-on-surface-variant)',
                lineHeight: 1.6
              }}
            >
              Celebrating Indian heritage with timeless draping, artisanal handloom weaves, and
              bespoke silhouette tailoring.
            </p>
          </div>

          <div>
            <h4
              style={{
                fontSize: '14px',
                fontWeight: '700',
                marginBottom: '10px',
                color: 'var(--md-sys-color-on-surface)'
              }}
            >
              Custom Stitching & Add-ons
            </h4>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--md-sys-color-on-surface-variant)',
                lineHeight: 1.6,
                marginBottom: '10px'
              }}
            >
              Every saree order can be paired with bespoke blouse tailoring, tassels, fall & pico
              edge stitching.
            </p>
            <div style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>
              Tailored by master artisans in 2–3 business days.
            </div>
          </div>

          <div>
            <h4
              style={{
                fontSize: '14px',
                fontWeight: '700',
                marginBottom: '10px',
                color: 'var(--md-sys-color-on-surface)'
              }}
            >
              Contact Us & Concierge
            </h4>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--md-sys-color-on-surface-variant)',
                lineHeight: 1.6,
                marginBottom: '12px'
              }}
            >
              Need assistance with blouse sizing, color matching, or bridal orders? Speak directly
              with our boutique stylists:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(() => {
                const conciergeWaUrl = buildWhatsAppUrl(
                  storeSettings.whatsappPhone,
                  'Hello Sarita Fashions, I have a query regarding an order or collection'
                );
                if (!conciergeWaUrl) return null;
                return (
                  <a
                    href={conciergeWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      color: '#075e54',
                      backgroundColor: '#e6f7ec',
                      border: '1px solid #c2e9d2',
                      padding: '7px 14px',
                      borderRadius: 'var(--md-shape-full)',
                      fontSize: '12px',
                      fontWeight: '600',
                      textDecoration: 'none',
                      width: 'fit-content'
                    }}
                  >
                    <Icon name="whatsapp" size={15} color="#25D366" />
                    <span>WhatsApp Stylist Concierge</span>
                  </a>
                );
              })()}
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--md-sys-color-outline)',
                  marginTop: '2px'
                }}
              >
                Mon – Sat: 10:00 AM – 8:00 PM IST
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            maxWidth: '1280px',
            margin: '32px auto 0 auto',
            paddingTop: '20px',
            borderTop: '1px solid var(--md-sys-color-outline-variant)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            textAlign: 'center',
            fontSize: '12px',
            color: 'var(--md-sys-color-outline)'
          }}
        >
          <div>&copy; {new Date().getFullYear()} Sarita Fashions. All Rights Reserved.</div>
          <div>
            Designed and Developed by{' '}
            <a
              href="https://ninadpatil3.netlify.app/"
              target="_blank"
              rel="noreferrer"
              style={{
                color: 'var(--md-sys-color-primary)',
                fontWeight: '600',
                textDecoration: 'none',
                borderBottom: '1px dotted var(--md-sys-color-primary)'
              }}
            >
              Ninad Patil
            </a>
          </div>
        </div>
      </footer>

      {/* Quick View / Customization Modal */}
      <ProductModal
        key={activeProduct?.id || 'none'}
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
        cartItems={cartItems}
        onOpenCart={() => setIsCartOpen(true)}
        storeSettings={storeSettings}
      />

      {/* Shopping Bag Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCartItems([])}
        currentUser={currentUser}
        onOpenAuth={() => {
          setIsCartOpen(false);
          setIsAuthOpen(true);
        }}
        onOrderCompleted={handleOrderCompleted}
        storeSettings={storeSettings}
      />

      {/* Wishlist Modal */}
      <WishlistModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlist={wishlist}
        onAddToCart={handleAddToCart}
        onRemoveFromWishlist={(id) => setWishlist((prev) => prev.filter((i) => i.id !== id))}
      />

      {/* Customer Auth / Profile Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentUser={currentUser}
        onLogin={handleLogin}
        onSignup={handleSignup}
        onLogout={handleLogout}
        onSaveAddress={handleSaveAddress}
        orders={customerOrders}
        onOpenOrders={() => {
          setIsAuthOpen(false);
          setIsOrdersOpen(true);
        }}
      />

      {/* Order Success Confirmation Screen */}
      <OrderSuccessModal
        isOpen={Boolean(successOrder)}
        order={successOrder}
        onClose={() => setSuccessOrder(null)}
        onViewOrders={() => {
          setSuccessOrder(null);
          setIsOrdersOpen(true);
        }}
        storeSettings={storeSettings}
      />

      {/* "My Orders" Tracker Drawer */}
      <OrdersDrawer
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        orders={customerOrders}
        storeSettings={storeSettings}
        onShopNow={() => {
          setIsOrdersOpen(false);
          document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />
    </div>
  );
}
