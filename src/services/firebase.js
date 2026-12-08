import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration from environment variables (Netlify compatible)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

// Check if Firebase keys are actively configured
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY' &&
  firebaseConfig.projectId
);

// Initialize Firebase App, Auth & Firestore
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = isFirebaseConfigured ? getFirestore(app) : null;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getAllowedAdminEmails() {
  return String(import.meta.env.VITE_ADMIN_EMAIL || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminAuthConfigured() {
  return isFirebaseConfigured && getAllowedAdminEmails().length > 0;
}

export function resolveAdminEmail(usernameOrEmail) {
  const input = String(usernameOrEmail || '')
    .trim()
    .toLowerCase();
  if (!input) return '';
  if (input.includes('@')) return input;
  const primaryAdmin = getAllowedAdminEmails()[0] || '';
  const domain = primaryAdmin.includes('@') ? primaryAdmin.split('@')[1] : 'saritafashions.com';
  return `${input}@${domain}`;
}

export function isAdminUser(firebaseUser) {
  const email = firebaseUser?.email?.toLowerCase() || '';
  if (!email) return false;
  return getAllowedAdminEmails().includes(email);
}

/**
 * Trigger Google Sign-In popup (100% Free Forever via Google OAuth)
 */
export async function signInWithGoogle() {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase credentials not configured in .env');
  }
  return await signInWithPopup(auth, googleProvider);
}

/**
 * Sign in to /admin using Firebase Auth (username or email + password)
 */
export async function signInAdmin(usernameOrEmail, password) {
  if (!isAdminAuthConfigured()) {
    throw new Error('Admin authentication is not configured in environment variables.');
  }
  const email = resolveAdminEmail(usernameOrEmail);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  if (!isAdminUser(credential.user)) {
    await signOut(auth);
    throw new Error('This account is not authorized for Sarita Fashions Admin access.');
  }
  return credential.user;
}

export async function signOutAdmin() {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuthState(callback) {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
}

/**
 * Returns the current Firebase Auth ID token for authenticating serverless admin endpoints.
 */
export async function getAdminIdToken() {
  if (!auth?.currentUser) {
    throw new Error('Admin session expired. Please sign in again.');
  }
  return await auth.currentUser.getIdToken();
}
