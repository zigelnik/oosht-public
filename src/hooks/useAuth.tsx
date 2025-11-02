import { useAuthContext, AuthState } from '@/context/AuthContext';

export const useAuth = (): AuthState => {
  return useAuthContext();
};

export type { AuthState } from '@/context/AuthContext';
