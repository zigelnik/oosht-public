import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from '../lib/firebaseConfig'; // Import db (Firestore instance)
import { doc, getDoc, DocumentData } from 'firebase/firestore'; // Import Firestore functions

interface UserProfile extends DocumentData {
  role?: string; // Make role optional in case the doc exists but field doesn't
  // Add other profile fields if needed, e.g., displayName: string;
}

interface AuthState {
  user: User | null;
  role: string | null; // Add role to the state
  profile: UserProfile | null; // Optional: store the full profile
  loading: boolean;
}

export const useAuth = (): AuthState => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    role: null,
    profile: null,
    loading: true, // Start in loading state
  });

  useEffect(() => {
    // Listen for authentication state changes
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // User is signed in, fetch their profile/role from Firestore
        try {
          const userDocRef = doc(db, 'users', user.uid); // Reference the user's document
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const profileData = userDoc.data() as UserProfile;
            const userRole = profileData.role || null; // Get role, default to null if not present
            setAuthState({
              user,
              role: userRole,
              profile: profileData,
              loading: false
            });
          } else {
            // User doc doesn't exist in Firestore (handle as needed)
            console.warn("User document not found in Firestore for UID:", user.uid);
            setAuthState({ user, role: null, profile: null, loading: false });
          }
        } catch (error) {
          console.error("Error fetching user role:", error);
          // Handle error (e.g., Firestore permissions issue)
          setAuthState({ user, role: null, profile: null, loading: false });
        }
      } else {
        // User is signed out
        setAuthState({ user: null, role: null, profile: null, loading: false });
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []); // Empty dependency array ensures this runs only once on mount

  return authState;
}; 