/**
 * Own the OIDC session, event subscriptions and query-cache isolation when identities
 * or test roles change.
 */
import { useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { UserManager, WebStorageStateStore } from 'oidc-client-ts';
import type { User } from 'oidc-client-ts';
import { useQueryClient } from '@tanstack/react-query';
import { request } from '../api/client';
import { AuthContext } from './context';

interface AuthConfig {
  enabled: boolean;
  authority: string;
  client_id: string;
  scope: string;
}
let managerTask: Promise<UserManager | null> | undefined;
function loadManager() {
  managerTask ??= request<AuthConfig>('/auth/config').then((config) =>
    config.enabled
      ? new UserManager({
          authority: config.authority,
          client_id: config.client_id,
          scope: config.scope,
          redirect_uri: `${window.location.origin}/auth/callback`,
          post_logout_redirect_uri: `${window.location.origin}/`,
          response_type: 'code',
          automaticSilentRenew: true,
          loadUserInfo: false,
          userStore: new WebStorageStateStore({ store: window.sessionStorage }),
          stateStore: new WebStorageStateStore({
            store: window.sessionStorage,
          }),
        })
      : null,
  );
  return managerTask;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const cache = useQueryClient();
  const [manager, setManager] = useState<UserManager | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testRole, setTestRoleState] = useState(() => {
    const saved = window.sessionStorage.getItem('si-etudes-test-role') ?? '';
    if (saved === 'CHEF_BE') {
      window.sessionStorage.setItem('si-etudes-test-role', 'PILOTE_LOCAL');
      return 'PILOTE_LOCAL';
    }
    return saved;
  });
  function setTestRole(role: string) {
    if (role) window.sessionStorage.setItem('si-etudes-test-role', role);
    else window.sessionStorage.removeItem('si-etudes-test-role');
    setTestRoleState(role);
    // Cached projections belong to the previous effective role, including external views.
    cache.clear();
  }
  useEffect(() => {
    // The shared OIDC initialization can finish after unmount (including StrictMode).
    // Ignore late results and detach only this provider’s event subscriptions.
    let alive = true;
    let cleanup: (() => void) | undefined;
    void loadManager()
      .then(async (value) => {
        if (!alive) return;
        setManager(value);
        if (value) {
          let currentUser: User | null = null;
          const loaded = (next: User) => {
            // Refreshing a token must not unmount workspaces or discard drafts.
            if (currentUser?.profile.sub !== next.profile.sub) cache.clear();
            currentUser = next;
            setUser(next);
          };
          const cleared = () => {
            currentUser = null;
            cache.clear();
            setUser(null);
          };
          value.events.addUserLoaded(loaded);
          value.events.addUserUnloaded(cleared);
          value.events.addAccessTokenExpired(cleared);
          cleanup = () => {
            value.events.removeUserLoaded(loaded);
            value.events.removeUserUnloaded(cleared);
            value.events.removeAccessTokenExpired(cleared);
          };
          const stored = await value.getUser();
          if (alive) {
            currentUser = stored && !stored.expired ? stored : null;
            setUser(currentUser);
          }
        }
      })
      .catch(() => {
        if (alive) setError('Le service de connexion est indisponible.');
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
      cleanup?.();
    };
  }, [cache]);
  async function signIn() {
    try {
      setError(null);
      await manager?.signinRedirect();
    } catch {
      setError('La connexion a échoué. Réessayez ultérieurement.');
    }
  }
  async function signOut() {
    cache.clear();
    setTestRole('');
    await manager?.removeUser();
    try {
      await manager?.signoutRedirect();
    } catch {
      window.location.assign('/');
    }
  }
  return (
    <AuthContext.Provider
      value={{
        ready,
        user,
        manager,
        error,
        testRole,
        setTestRole,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
