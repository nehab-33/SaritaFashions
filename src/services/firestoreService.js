import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const PRODUCTS_COLLECTION = 'products';
const ORDERS_COLLECTION = 'orders';
const CUSTOMERS_COLLECTION = 'customers';
const SETTINGS_COLLECTION = 'settings';
const STORE_SETTINGS_DOC_ID = 'store';

export function isFirestoreAvailable() {
  return Boolean(isFirebaseConfigured && db);
}

/**
 * Recursively removes undefined fields because Firestore rejects explicit undefined values.
 */
function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined).map((item) => stripUndefined(item));
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const cleaned = {};
    Object.entries(value).forEach(([key, val]) => {
      if (val !== undefined) {
        cleaned[key] = stripUndefined(val);
      }
    });
    return cleaned;
  }
  return value;
}

export function normalizeIndianPhone(phone) {
  return String(phone || '')
    .replace(/\D/g, '')
    .slice(-10);
}

// ============================================================================
// 1. CATALOG PRODUCTS
// ============================================================================

export async function ensureInitialProductsSeeded(defaultProducts) {
  if (!isFirestoreAvailable() || !Array.isArray(defaultProducts) || defaultProducts.length === 0) {
    return;
  }
  const productsRef = collection(db, PRODUCTS_COLLECTION);
  const existing = await getDocs(query(productsRef, limit(1)));
  if (!existing.empty) return;

  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  defaultProducts.forEach((product, idx) => {
    const docRef = doc(db, PRODUCTS_COLLECTION, product.id);
    batch.set(
      docRef,
      stripUndefined({
        ...product,
        sortOrder: idx,
        createdAt: nowIso,
        updatedAt: nowIso
      })
    );
  });
  await batch.commit();
}

export function subscribeToProducts(onUpdate, onError) {
  if (!isFirestoreAvailable()) return () => {};
  return onSnapshot(
    collection(db, PRODUCTS_COLLECTION),
    (snapshot) => {
      if (snapshot.empty) {
        onUpdate([]);
        return;
      }
      const items = snapshot.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999));
      onUpdate(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveProductToDb(product) {
  if (!isFirestoreAvailable() || !product?.id) return;
  const nowIso = new Date().toISOString();
  await setDoc(
    doc(db, PRODUCTS_COLLECTION, product.id),
    stripUndefined({
      ...product,
      sortOrder: product.sortOrder ?? -Date.now(),
      createdAt: product.createdAt || nowIso,
      updatedAt: nowIso
    }),
    { merge: true }
  );
}

export async function updateProductInDb(productId, updates) {
  if (!isFirestoreAvailable() || !productId) return;
  await setDoc(
    doc(db, PRODUCTS_COLLECTION, productId),
    stripUndefined({
      ...updates,
      updatedAt: new Date().toISOString()
    }),
    { merge: true }
  );
}

export async function resetProductsInDb(defaultProducts) {
  if (!isFirestoreAvailable() || !Array.isArray(defaultProducts)) return;
  const snapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
  const defaultIds = new Set(defaultProducts.map((p) => p.id));
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();

  snapshot.docs.forEach((d) => {
    if (!defaultIds.has(d.id)) {
      batch.delete(d.ref);
    }
  });

  defaultProducts.forEach((product, idx) => {
    batch.set(
      doc(db, PRODUCTS_COLLECTION, product.id),
      stripUndefined({
        ...product,
        sortOrder: idx,
        updatedAt: nowIso
      })
    );
  });

  await batch.commit();
}

// ============================================================================
// 2. STORE SETTINGS (UPI, MERCHANT NAME, STYLIST WHATSAPP)
// ============================================================================

export async function ensureInitialStoreSettingsSeeded(defaultSettings) {
  if (!isFirestoreAvailable()) return;
  const settingsRef = doc(db, SETTINGS_COLLECTION, STORE_SETTINGS_DOC_ID);
  const snap = await getDoc(settingsRef);
  if (!snap.exists()) {
    await setDoc(
      settingsRef,
      stripUndefined({
        ...defaultSettings,
        updatedAt: new Date().toISOString()
      })
    );
  }
}

export function subscribeToStoreSettings(onUpdate, onError) {
  if (!isFirestoreAvailable()) return () => {};
  return onSnapshot(
    doc(db, SETTINGS_COLLECTION, STORE_SETTINGS_DOC_ID),
    (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(snapshot.data());
      }
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveStoreSettingsToDb(settings) {
  if (!isFirestoreAvailable()) return;
  await setDoc(
    doc(db, SETTINGS_COLLECTION, STORE_SETTINGS_DOC_ID),
    stripUndefined({
      ...settings,
      updatedAt: new Date().toISOString()
    }),
    { merge: true }
  );
}

// ============================================================================
// 3. ORDERS & DISPATCH TRACKING
// ============================================================================

export function subscribeToOrders(onUpdate, onError) {
  if (!isFirestoreAvailable()) return () => {};
  const ordersQuery = query(collection(db, ORDERS_COLLECTION), orderBy('date', 'desc'));
  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), orderId: d.id }));
      onUpdate(list);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

/**
 * Subscribes only to the current shopper's orders (device order IDs via doc `get` +
 * signed-in customer email query) so storefront works cleanly under strict Firestore rules.
 */
export function subscribeToCustomerOrders({ orderIds = [], customerEmail = '' }, onUpdate) {
  if (!isFirestoreAvailable()) return () => {};

  const orderMap = new Map();
  const emitMerged = () => {
    const merged = Array.from(orderMap.values()).sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    );
    onUpdate(merged);
  };

  const unsubscribers = [];

  orderIds
    .filter(Boolean)
    .slice(0, 25)
    .forEach((orderId) => {
      const unsubDoc = onSnapshot(
        doc(db, ORDERS_COLLECTION, orderId),
        (snap) => {
          if (snap.exists()) {
            orderMap.set(snap.id, { ...snap.data(), orderId: snap.id });
            emitMerged();
          }
        },
        () => {}
      );
      unsubscribers.push(unsubDoc);
    });

  if (customerEmail) {
    const emailQuery = query(
      collection(db, ORDERS_COLLECTION),
      where('customerEmail', '==', customerEmail)
    );
    const unsubEmail = onSnapshot(
      emailQuery,
      (snapshot) => {
        snapshot.docs.forEach((d) => {
          orderMap.set(d.id, { ...d.data(), orderId: d.id });
        });
        emitMerged();
      },
      () => {}
    );
    unsubscribers.push(unsubEmail);
  }

  return () => {
    unsubscribers.forEach((fn) => fn());
  };
}

export async function saveOrderToDb(order) {
  if (!isFirestoreAvailable() || !order?.orderId) return;
  const nowIso = new Date().toISOString();
  await setDoc(
    doc(db, ORDERS_COLLECTION, order.orderId),
    stripUndefined({
      ...order,
      customerPhoneNormalized: normalizeIndianPhone(order.customerPhone),
      createdAt: order.date || nowIso,
      lastUpdated: nowIso
    }),
    { merge: true }
  );
}

export async function updateOrderInDb(orderId, updates) {
  if (!isFirestoreAvailable() || !orderId) return;
  await setDoc(
    doc(db, ORDERS_COLLECTION, orderId),
    stripUndefined({
      ...updates,
      lastUpdated: new Date().toISOString()
    }),
    { merge: true }
  );
}

// ============================================================================
// 4. CUSTOMERS (PROFILES, SAVED ADDRESSES, BAG & WISHLIST)
// ============================================================================

export async function upsertCustomerToDb(userData) {
  const cleanPhone = normalizeIndianPhone(userData?.phone);
  if (!isFirestoreAvailable() || cleanPhone.length < 10) return;
  const nowIso = new Date().toISOString();
  const emailLower = userData.email ? String(userData.email).trim().toLowerCase() : undefined;
  await setDoc(
    doc(db, CUSTOMERS_COLLECTION, cleanPhone),
    stripUndefined({
      ...userData,
      phone: cleanPhone,
      emailLower,
      createdAt: userData.createdAt || nowIso,
      updatedAt: nowIso
    }),
    { merge: true }
  );
}

export async function syncCustomerBagAndWishlistToDb(phone, { cart, wishlist, authUid }) {
  const cleanPhone = normalizeIndianPhone(phone);
  if (!isFirestoreAvailable() || cleanPhone.length < 10) return;
  await setDoc(
    doc(db, CUSTOMERS_COLLECTION, cleanPhone),
    stripUndefined({
      authUid,
      cart,
      wishlist,
      updatedAt: new Date().toISOString()
    }),
    { merge: true }
  );
}

export async function findCustomerByPhoneFromDb(phone) {
  const cleanPhone = normalizeIndianPhone(phone);
  if (!isFirestoreAvailable() || cleanPhone.length < 10) return null;
  const snap = await getDoc(doc(db, CUSTOMERS_COLLECTION, cleanPhone));
  return snap.exists() ? { ...snap.data(), phone: snap.id } : null;
}

export async function findCustomerByEmailFromDb(email) {
  const cleanEmail = String(email || '')
    .trim()
    .toLowerCase();
  if (!isFirestoreAvailable() || !cleanEmail) return null;

  const q = query(
    collection(db, CUSTOMERS_COLLECTION),
    where('emailLower', '==', cleanEmail),
    limit(1)
  );
  const snap = await getDocs(q);
  if (!snap.empty) {
    const first = snap.docs[0];
    return { ...first.data(), phone: first.id };
  }
  return null;
}

export function subscribeToCustomers(onUpdate, onError) {
  if (!isFirestoreAvailable()) return () => {};
  return onSnapshot(
    collection(db, CUSTOMERS_COLLECTION),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({ ...d.data(), phone: d.id }))
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
      onUpdate(list);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}
