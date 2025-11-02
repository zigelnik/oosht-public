import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from '../lib/firebaseConfig'; // Import db (Firestore instance)
import { doc, getDoc, DocumentData } from 'firebase/firestore'; // Import Firestore functions

interface UserProfile extends DocumentData {
  role?: string; // Make role optional in case the doc exists but field doesn't
  name?: string;
  email?: string;
  createdAt?: any;
  // Add other profile fields if needed, e.g., displayName: string;
}

interface AuthState {
  user: User | null;
  role: string | null; // Add role to the state
  profile: UserProfile | null; // Optional: store the full profile
  loading: boolean;
  isIncompleteAccount: boolean; // New: indicates if user has Auth but no Firestore doc
}

// Add module-level cache so that the auth state persists across page navigations. This prevents the
// short "loading" flash that occurs every time a new page mounts and calls the hook.
let cachedAuthState: AuthState | null = null;

export const useAuth = (): AuthState => {
  const [authState, setAuthState] = useState<AuthState>(
    cachedAuthState ?? {
      user: null,
      role: null,
      profile: null,
      loading: true, // Start in loading state only if we do not have cached data
      isIncompleteAccount: false,
    },
  );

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
              loading: false,
              isIncompleteAccount: false,
            });
            cachedAuthState = {
              user,
              role: userRole,
              profile: profileData,
              loading: false,
              isIncompleteAccount: false,
            };
          } else {
            // User doc doesn't exist in Firestore - incomplete account
            // console.warn("User document not found in Firestore for UID:", user.uid);
            setAuthState({ 
              user, 
              role: null, 
              profile: null, 
              loading: false,
              isIncompleteAccount: true 
            });
            cachedAuthState = {
              user,
              role: null,
              profile: null,
              loading: false,
              isIncompleteAccount: true,
            };
          }
        } catch (error) {
          // console.error("Error fetching user role:", error);
          // Handle error (e.g., Firestore permissions issue)
          setAuthState({ 
            user, 
            role: null, 
            profile: null, 
            loading: false,
            isIncompleteAccount: true // Assume incomplete on error
          });
          cachedAuthState = {
            user,
            role: null,
            profile: null,
            loading: false,
            isIncompleteAccount: true,
          };
        }
      } else {
        // User is signed out
        setAuthState({ 
          user: null, 
          role: null, 
          profile: null, 
          loading: false,
          isIncompleteAccount: false 
        });
        cachedAuthState = {
          user: null,
          role: null,
          profile: null,
          loading: false,
          isIncompleteAccount: false,
        };
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []); // Empty dependency array ensures this runs only once on mount

  return authState;
}; 