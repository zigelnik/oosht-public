import { createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebaseConfig";

export interface PendingUserData {
  name: string;
  email: string;
  password?: string;
  authMethod: 'email' | 'google';
  googleUser?: {
    uid: string;
    email: string;
    displayName: string;
    photoURL: string;
  };
}

export const getPendingUserData = (): PendingUserData | null => {
  if (typeof window === 'undefined') return null;
  
  const authMethod = localStorage.getItem('pendingAuthMethod') as 'email' | 'google' | null;
  if (!authMethod) return null;
  
  const name = localStorage.getItem('pendingUserName') || '';
  const email = localStorage.getItem('pendingUserEmail') || '';
  
  if (authMethod === 'email') {
    const password = localStorage.getItem('pendingUserPassword') || '';
    return {
      name,
      email,
      password,
      authMethod: 'email'
    };
  } else if (authMethod === 'google') {
    const googleUserData = localStorage.getItem('pendingGoogleUser');
    const googleUser = googleUserData ? JSON.parse(googleUserData) : null;
    return {
      name,
      email,
      authMethod: 'google',
      googleUser
    };
  }
  
  return null;
};

export const createAccountAfterOnboarding = async (): Promise<{ success: boolean; user?: any; error?: string }> => {
  const pendingData = getPendingUserData();
  
  if (!pendingData) {
    return { success: false, error: 'No pending user data found' };
  }
  
  try {
    let user;
    
    if (pendingData.authMethod === 'email') {
      if (!pendingData.password) {
        return { success: false, error: 'Password is required for email signup' };
      }
      
      // Create Firebase Auth account with email/password
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        pendingData.email, 
        pendingData.password
      );
      user = userCredential.user;
      
    } else if (pendingData.authMethod === 'google') {
      // For Google users, they're already authenticated, just get the current user
      user = auth.currentUser;
      
      if (!user && pendingData.googleUser) {
        // If somehow not authenticated, re-authenticate with Google
        const googleProvider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, googleProvider);
        user = result.user;
      }
    }
    
    if (!user) {
      return { success: false, error: 'Failed to create or authenticate user' };
    }
    
    // Create Firestore user document
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, {
      name: pendingData.name,
      email: pendingData.email,
      role: 'eventManager',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    
    // Clear localStorage
    clearPendingUserData();
    
    return { success: true, user };
    
  } catch (error: any) {
    // console.error('Error creating account after onboarding:', error);
    
    // Handle specific Firebase errors
    if (error.code === 'auth/email-already-in-use') {
      return { success: false, error: 'Email is already in use by another account' };
    } else if (error.code === 'auth/weak-password') {
      return { success: false, error: 'Password is too weak' };
    } else if (error.code === 'auth/invalid-email') {
      return { success: false, error: 'Invalid email address' };
    }
    
    return { success: false, error: error.message || 'Failed to create account' };
  }
};

export const clearPendingUserData = () => {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('pendingUserName');
  localStorage.removeItem('pendingUserEmail');
  localStorage.removeItem('pendingUserPassword');
  localStorage.removeItem('pendingAuthMethod');
  localStorage.removeItem('pendingGoogleUser');
};

export const hasPendingUserData = (): boolean => {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('pendingAuthMethod');
}; 