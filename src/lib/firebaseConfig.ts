// src/lib/firebaseConfig.ts
import { initializeApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";
import { getApps } from "firebase/app";

// Replace these with your Firebase config values from the Firebase Console
const firebaseConfig = {
    apiKey: "AIzaSyBRK2PJRDrU_RfIO1D5yX7ID5tJK3FOr94",
    authDomain: "event-live-feed-dd16c.firebaseapp.com",
    projectId: "event-live-feed-dd16c",
    storageBucket: "event-live-feed-dd16c.firebasestorage.app",
    messagingSenderId: "315399857701",
    appId: "1:315399857701:web:6fa42527f570d31312c1cc"
};

let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
export const storage: FirebaseStorage = getStorage(app);
