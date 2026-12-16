import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'
import {
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const missingConfig = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key)

if (missingConfig.length) {
  throw new Error(`Missing Firebase environment settings: ${missingConfig.join(', ')}`)
}

const app = initializeApp(firebaseConfig)

// App Check proves requests come from YOUR website, not a script or a copied API key.
// It switches on only when VITE_RECAPTCHA_SITE_KEY is set (see README → Security).
const appCheckKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY

if (appCheckKey) {
  if (import.meta.env.DEV) {
    // Prints a debug token in the browser console; register it in Firebase Console → App Check.
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
  }

  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckKey),
    isTokenAutoRefreshEnabled: true,
  })
}

// initializeAuth WITHOUT the popup resolver: getAuth() would make phones (Android, iPhone, Safari)
// download Google's sign-in iframe and scripts on EVERY page load. The resolver is now passed
// only when someone actually clicks "Continue with Google" (see AuthContext).
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
})
export const db = getFirestore(app)

export const googleProvider = new GoogleAuthProvider()

googleProvider.setCustomParameters({
  prompt: 'select_account',
})