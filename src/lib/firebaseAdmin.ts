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
      // Get private key and handle different formats
      let privateKey = process.env.FIREBASE_PRIVATE_KEY;
      
      if (!privateKey) {
        throw new Error('FIREBASE_PRIVATE_KEY is not set');
      }
      
      // Handle escaped newlines (from environment variables)
      // This handles both \\n (double backslash) and \n (single backslash)
      privateKey = privateKey.replace(/\\n/g, '\n');
      
      // Validate private key format
      if (!privateKey.includes('BEGIN PRIVATE KEY')) {
        // console.warn('⚠️ Private key may be malformed - missing BEGIN PRIVATE KEY header');
      }
      
      // Initialize with service account credentials
      adminApp = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey,
        }),
      });
      
      adminDb = getFirestore(adminApp);
      // console.log('✅ Firebase Admin initialized successfully');
    } catch (error: any) {
      // console.error('❌ Error initializing Firebase Admin:', error);
      
      // Provide helpful error messages
      if (error.message?.includes('DECODER')) {
        // console.error('💡 Tip: Check your FIREBASE_PRIVATE_KEY format in environment variables');
        // console.error('💡 Make sure it includes the full key with BEGIN/END markers');
        // console.error('💡 In Vercel, paste the key WITHOUT surrounding quotes');
      }
      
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

