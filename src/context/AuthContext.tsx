import { ReactNode, createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { DocumentData, doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebaseConfig';

export interface UserProfile extends DocumentData {
  role?: string;
  name?: string;
  email?: string;
  createdAt?: unknown;
}

export interface AuthState {
  user: User | null;
  role: string | null;
  profile: UserProfile | null;
  loading: boolean;
  isIncompleteAccount: boolean;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    role: null,
    profile: null,
    loading: true,
    isIncompleteAccount: false,
    refreshAuth: async () => {},
  });

  const refreshAuthState = useCallback(async (user: User | null) => {
    if (!user) {
      setState(prev => ({
        ...prev,
        user: null,
        role: null,
        profile: null,
        loading: false,
        isIncompleteAccount: false,
      }));
      return;
    }

    try {
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const profileData = userDoc.data() as UserProfile;
        const userRole = profileData.role ?? null;
        setState(prev => ({
          ...prev,
          user,
          role: userRole,
          profile: profileData,
          loading: false,
          isIncompleteAccount: false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          user,
          role: null,
          profile: null,
          loading: false,
          isIncompleteAccount: true,
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        user,
        role: null,
        profile: null,
        loading: false,
        isIncompleteAccount: true,
      }));
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      await refreshAuthState(user);
    });

    // Set refresh function
    setState(prev => ({
      ...prev,
      refreshAuth: async () => {
        await refreshAuthState(auth.currentUser);
      },
    }));

    return () => unsubscribe();
  }, [refreshAuthState]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
};

export const useAuthContext = (): AuthState => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }

  return context;
};
