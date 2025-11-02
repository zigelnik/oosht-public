import { ReactNode, createContext, useContext, useEffect, useState } from 'react';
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
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({
          user: null,
          role: null,
          profile: null,
          loading: false,
          isIncompleteAccount: false,
        });
        return;
      }

      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const profileData = userDoc.data() as UserProfile;
          const userRole = profileData.role ?? null;
          setState({
            user,
            role: userRole,
            profile: profileData,
            loading: false,
            isIncompleteAccount: false,
          });
        } else {
          setState({
            user,
            role: null,
            profile: null,
            loading: false,
            isIncompleteAccount: true,
          });
        }
      } catch (error) {
        setState({
          user,
          role: null,
          profile: null,
          loading: false,
          isIncompleteAccount: true,
        });
      }
    });

    return () => unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
};

export const useAuthContext = (): AuthState => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }

  return context;
};
