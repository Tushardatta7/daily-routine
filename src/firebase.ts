import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

// Values come from .env.local (local dev) or GitHub repository variables (deploy).
// A Firebase web config is not a secret: access is enforced by firestore.rules.
const config = {
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
}

/** False until Firebase is configured: the app then runs in this-device-only mode. */
export const cloudEnabled = Boolean(config.apiKey && config.projectId && config.appId)

const app = cloudEnabled ? initializeApp(config) : null
export const auth = app ? getAuth(app) : null
// Offline cache: marks made without internet are saved and synced later.
export const db = app ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }) : null
