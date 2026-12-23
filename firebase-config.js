/**
 * Firebase Configuration for Flashcard Kế Toán
 * Config đã cập nhật từ Firebase Console
 * Project: nlkt-cff2e
 */

// Firebase SDK imports (ES Modules)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  GithubAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

// 🔧 ===== FIREBASE CONFIG - ĐÃ CẬP NHẬT =====
const firebaseConfig = {
  apiKey: "AIzaSyDLdgztE_Ph9iJZg47sp8CJgkIMNsschwI",
  authDomain: "nlkt-cff2e.firebaseapp.com",
  projectId: "nlkt-cff2e",
  storageBucket: "nlkt-cff2e.firebasestorage.app",
  messagingSenderId: "570584206369",
  appId: "1:570584206369:web:bc8f5eca5c678fbe122760",
  measurementId: "G-GY9RMMESXS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Enable analytics (optional)
if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
  import('https://www.gstatic.com/firebasejs/10.12.0/firebase-analytics.js')
    .then(({ getAnalytics }) => getAnalytics(app))
    .catch(console.warn);
}

// Auth Providers
const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

const githubProvider = new GithubAuthProvider();
githubProvider.addScope('user:email');

// Export all Firebase services
export const Firebase = {
  // Core
  app,
  auth,
  db,

  // Auth functions
  signInWithEmailAndPassword: (email, password) => signInWithEmailAndPassword(auth, email, password),
  createUserWithEmailAndPassword: (email, password) => createUserWithEmailAndPassword(auth, email, password),
  signInWithPopup: (provider) => signInWithPopup(auth, provider),
  signOut: () => signOut(auth),
  onAuthStateChanged: (callback) => onAuthStateChanged(auth, callback),
  updateProfile: (profile) => updateProfile(auth.currentUser, profile),

  // Providers
  googleProvider,
  githubProvider,

  // Firestore functions
  doc: (path, ...subpaths) => doc(db, path, ...subpaths),
  setDoc: (ref, data, options) => setDoc(ref, data, options),
  getDoc: (ref) => getDoc(ref),
  updateDoc: (ref, data) => updateDoc(ref, data),
  collection: (path, ...subpaths) => collection(db, path, ...subpaths),
  query: (...args) => query(...args),
  where: (field, op, value) => where(field, op, value),
  getDocs: (q) => getDocs(q),
  onSnapshot: (ref, callback) => onSnapshot(ref, callback),
  serverTimestamp: () => serverTimestamp(),

  // Helpers
  // Get user progress document reference
  userProgressRef: (uid, chapter = 'all') => doc(db, 'users', uid, 'progress', chapter),

  // Get user settings document reference
  userSettingsRef: (uid) => doc(db, 'users', uid, 'settings', 'preferences'),

  // Get user stats document reference
  userStatsRef: (uid) => doc(db, 'users', uid, 'stats', 'summary'),

  // Collection references
  userProgressCollection: (uid) => collection(db, 'users', uid, 'progress'),
  userSettingsCollection: (uid) => collection(db, 'users', uid, 'settings'),
  userStatsCollection: (uid) => collection(db, 'users', uid, 'stats')
};

// Also attach to window for non-module scripts (fallback)
if (typeof window !== 'undefined') {
  window.Firebase = Firebase;
}

export default Firebase;
