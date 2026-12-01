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
import { PRODUCTS } from './data/products';
import { getDefaultStoreSettings, buildWhatsAppUrl } from './config/storeConfig';

const DEFAULT_STORE_SETTINGS = getDefaultStoreSettings();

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
      ? 'AURA Admin | Boutique Operations'
      : 'AURA | Luxury Saree & Ethnic Couture';
  }, [isAdminRoute]);

  const navigateToStore = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Load initial cart and wishlist from browser localStorage (default to empty [])
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_wishlist');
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

  // Dynamic Catalog Products (persisted in localStorage, controlled via Admin Dashboard)
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_products');
      return saved ? JSON.parse(saved) : PRODUCTS;
    } catch {
      return PRODUCTS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('aura_products', JSON.stringify(products));
    } catch (e) {
      console.error('Failed to sync products', e);
    }
  }, [products]);

  // Dynamic Store UPI & Concierge Settings (persisted in localStorage)
  const [storeSettings, setStoreSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_store_settings');
      return saved ? { ...DEFAULT_STORE_SETTINGS, ...JSON.parse(saved) } : DEFAULT_STORE_SETTINGS;
    } catch {
      return DEFAULT_STORE_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('aura_store_settings', JSON.stringify(storeSettings));
    } catch (e) {
      console.error('Failed to sync store settings', e);
    }
  }, [storeSettings]);

  // Orders history (persisted in localStorage)
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync orders to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('aura_orders', JSON.stringify(orders));
    } catch (e) {
      console.error('Failed to sync orders', e);
    }
  }, [orders]);

  // Handle new order placed (from UPI or COD)
  const handleOrderCompleted = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);
    setSuccessOrder(newOrder);
  };

  // Admin: update order tracking or UPI verification
  const handleUpdateOrder = (orderId, updates) => {
    setOrders((prev) =>
      prev.map((order) => (order.orderId === orderId ? { ...order, ...updates } : order))
    );
  };

  // Admin: catalog handlers
  const handleUpdateProduct = (productId, updates) => {
    setProducts((prev) =>
      prev.map((product) => (product.id === productId ? { ...product, ...updates } : product))
    );
  };

  const handleAddProduct = (newProduct) => {
    setProducts((prev) => [newProduct, ...prev]);
  };

  const handleResetProducts = () => {
    setProducts(PRODUCTS);
  };

  // Current logged in user (persisted in localStorage)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Persist user profile to localStorage
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('aura_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('aura_user');
      }
    } catch (e) {
      console.error('Failed to sync aura_user', e);
    }
  }, [currentUser]);

  const handleSignup = (userData) => {
    setCurrentUser(userData);
    // Save to users directory in localStorage
    try {
      const allUsers = JSON.parse(localStorage.getItem('aura_users_registry') || '{}');
      allUsers[userData.phone] = userData;
      localStorage.setItem('aura_users_registry', JSON.stringify(allUsers));
    } catch (e) {
      console.error('Failed to save to users registry', e);
    }
    showToast(`Welcome ${userData.name}! Customer ID: ${userData.id}`);
  };

  const handleLogin = ({ phone }) => {
    // Look up existing user by phone from localStorage registry
    let existingUser = null;
    try {
      const allUsers = JSON.parse(localStorage.getItem('aura_users_registry') || '{}');
      if (allUsers[phone]) {
        existingUser = allUsers[phone];
      }
    } catch (e) {
      console.error('Failed to read users registry', e);
    }

    if (!existingUser) {
      return { success: false, message: 'Number not registered. Please create a new profile.' };
    }

    setCurrentUser(existingUser);
    showToast(`Welcome back, ${existingUser.name}!`);
    return { success: true };
  };

  const handleLogout = () => {
    setCurrentUser(null);
    showToast('Logged out successfully');
  };

  const handleSaveAddress = (address) => {
    if (currentUser) {
      const updated = { ...currentUser, address };
      setCurrentUser(updated);
      try {
        const allUsers = JSON.parse(localStorage.getItem('aura_users_registry') || '{}');
        allUsers[currentUser.phone] = updated;
        localStorage.setItem('aura_users_registry', JSON.stringify(allUsers));
      } catch (e) {
        console.error('Failed to update address in registry', e);
      }
      showToast('Delivery address saved successfully');
    }
  };

  // Persist cart to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem('aura_cart', JSON.stringify(cartItems));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cartItems]);

  // Persist wishlist to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem('aura_wishlist', JSON.stringify(wishlist));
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

  const handleAddToCart = (product) => {
    setCartItems((prev) => [...prev, product]);
    showToast(`Added to bag: ${product.name}`);
    setIsCartOpen(true);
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
          onResetProducts={handleResetProducts}
          storeSettings={storeSettings}
          onSaveStoreSettings={setStoreSettings}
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
        cartCount={cartItems.length}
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
      <main
        id="catalog-grid"
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '24px 20px',
          flexGrow: 1,
          width: '100%'
        }}
      >
        {/* Category Pills Navigation (Option A: Clean sub-header row) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '24px',
            paddingBottom: '16px',
            borderBottom: '1px solid var(--md-sys-color-outline-variant)'
          }}
        >
          {/* Main Category Tabs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '2px',
              maxWidth: '100%'
            }}
          >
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
            marginBottom: '20px'
          }}
        >
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: '700' }}>
            {selectedCategory === 'All' ? 'Curated Festive & Bridal Edit' : selectedCategory}
          </h2>
        </div>

        {/* Product Cards Grid */}
        {filteredProducts.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              borderRadius: 'var(--md-shape-lg)'
            }}
          >
            <Icon
              name="manage_search"
              size={48}
              color="var(--md-sys-color-outline)"
              style={{ marginBottom: '8px' }}
            />
            <h3 style={{ fontSize: '18px', marginTop: '12px' }}>No outfits found</h3>
            <p style={{ fontSize: '13px', color: 'var(--md-sys-color-outline)', marginTop: '4px' }}>
              Try searching for a different keyword or reset your filter.
            </p>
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
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '24px'
            }}
          >
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setActiveProduct}
                onAddToCart={handleAddToCart}
                isWishlisted={wishlist.some((w) => w.id === product.id)}
                onToggleWishlist={handleToggleWishlist}
                storeSettings={storeSettings}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer
        style={{
          backgroundColor: 'var(--md-sys-color-surface-container-highest)',
          borderTop: '1px solid var(--md-sys-color-outline-variant)',
          padding: '40px 20px 24px 20px',
          marginTop: '60px'
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '32px'
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '10px'
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: 'var(--md-shape-full)',
                  backgroundColor: 'var(--md-sys-color-primary)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Icon name="lotus" size={14} color="#ffffff" />
              </div>
              <h3
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '20px',
                  color: 'var(--md-sys-color-primary)',
                  margin: 0
                }}
              >
                AURA BOUTIQUE
              </h3>
            </div>
            <p
              style={{
                fontSize: '13px',
                color: 'var(--md-sys-color-on-surface-variant)',
                lineHeight: 1.6,
                marginBottom: '12px'
              }}
            >
              Celebrating Indian heritage with timeless draping, artisanal handloom weaves, and
              bespoke silhouette tailoring.
            </p>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: 'var(--md-sys-color-outline)'
              }}
            >
              <Icon name="shield" size={15} color="var(--md-sys-color-primary)" />
              <span>100% Certified Authentic Weaves</span>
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
                  'Hello Aura Boutique, I have a query regarding an order or collection'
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
          <div>&copy; {new Date().getFullYear()} AURA Boutique Couture. All Rights Reserved.</div>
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
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
        storeSettings={storeSettings}
      />

      {/* Shopping Bag Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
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
        orders={orders}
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
        orders={orders}
        storeSettings={storeSettings}
        onShopNow={() => {
          setIsOrdersOpen(false);
          document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />
    </div>
  );
}
