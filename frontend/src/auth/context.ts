/** Typed authentication context shared by route guards and API hooks. */
import { createContext, useContext } from 'react';
import type { User, UserManager } from 'oidc-client-ts';

export interface AuthState {
  ready: boolean;
  user: User | null;
  manager: UserManager | null;
  error: string | null;
  testRole: string;
  setTestRole: (role: string) => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}
export const AuthContext = createContext<AuthState | null>(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider manquant');
  return value;
}
