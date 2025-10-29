/**
 * Firebase Admin SDK Configuration
 * 
 * Used for server-side operations that need to bypass security rules
 */

import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

let adminApp: App;
let adminDb: Firestore;

/**
 * Initialize Firebase Admin SDK
 * Uses service account credentials from environment variables
 */
export function initializeAdmin() {
  if (getApps().length === 0) {
    try {
      // Initialize with service account credentials
      adminApp = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
      });
      
      adminDb = getFirestore(adminApp);
      console.log('✅ Firebase Admin initialized');
    } catch (error) {
      console.error('❌ Error initializing Firebase Admin:', error);
      throw error;
    }
  } else {
    adminApp = getApps()[0];
    adminDb = getFirestore(adminApp);
  }
}

/**
 * Get Admin Firestore instance
 * Initializes if not already initialized
 */
export function getAdminDb(): Firestore {
  if (!adminDb) {
    initializeAdmin();
  }
  return adminDb;
}

/**
 * Get Admin App instance
 */
export function getAdminApp(): App {
  if (!adminApp) {
    initializeAdmin();
  }
  return adminApp;
}

