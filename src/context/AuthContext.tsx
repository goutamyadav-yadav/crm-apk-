import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiJson, getToken, setToken } from '../services/api';
import {
  isCompanyOwnerUser,
  usesPlatformConsole,
  workspaceLandingScreen,
} from '../lib/nav-access';
import type { WorkspaceScreenName } from '../lib/workspace-nav';
import type {
  AuthMeResponse,
  AuthUser,
  CompanyPublic,
  EffectiveAccess,
  LoginResponse,
  SubscriptionSummary,
} from '../lib/types';

type AuthContextValue = {
  user: AuthUser | null;
  company: CompanyPublic | null;
  subscription: SubscriptionSummary | null;
  loading: boolean;
  effectiveNav: string[];
  effectiveActions: string[];
  isPlatformOwner: boolean;
  isCompanyAdmin: boolean;
  isSuperAdmin: boolean;
  hasAction: (action: string) => boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
};

export type LoginResult = {
  isPlatformOwner: boolean;
  needsBilling: boolean;
  landingScreen: WorkspaceScreenName;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeUser(raw: AuthUser): AuthUser {
  return {
    ...raw,
    id: String(raw.id),
    companyId: raw.companyId ? String(raw.companyId) : null,
  };
}

const SESSION_BOOT_TIMEOUT_MS = 5_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [company, setCompany] = useState<CompanyPublic | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionSummary | null>(
    null,
  );
  const [effectiveNav, setEffectiveNav] = useState<string[]>(['profile']);
  const [effectiveActions, setEffectiveActions] = useState<string[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isCompanyAdmin, setIsCompanyAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const applyAccess = useCallback((access: EffectiveAccess | undefined) => {
    if (!access) {
      setEffectiveNav(['profile']);
      setEffectiveActions([]);
      setIsSuperAdmin(false);
      setIsCompanyAdmin(false);
      return;
    }
    setEffectiveNav(access.nav?.length ? access.nav : ['profile']);
    setEffectiveActions(access.actions ?? []);
    setIsSuperAdmin(Boolean(access.isSuperAdmin));
    setIsCompanyAdmin(Boolean(access.isAdmin || access.isSuperAdmin));
  }, []);

  const applySession = useCallback(
    (me: {
      user: AuthUser;
      access?: EffectiveAccess;
      company: CompanyPublic | null;
      subscription: SubscriptionSummary | null;
    }) => {
      setUser(normalizeUser(me.user));
      setCompany(me.company);
      setSubscription(me.subscription);
      applyAccess(me.access);
    },
    [applyAccess],
  );

  const refreshUser = useCallback(async () => {
    const me = await apiJson<AuthMeResponse>('/auth/me');
    applySession(me);
  }, [applySession]);

  const refreshPermissions = useCallback(async () => {
    if (usesPlatformConsole(user?.role, user?.companyId)) return;
    try {
      const access = await apiJson<EffectiveAccess>('/permissions/me');
      applyAccess(access);
    } catch {
      setEffectiveNav(['profile']);
      setEffectiveActions([]);
      setIsSuperAdmin(false);
    }
  }, [user?.role, user?.companyId, applyAccess]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const token = await getToken();
        if (!token) return;

        await Promise.race([
          refreshUser(),
          new Promise<never>((_, reject) => {
            setTimeout(
              () => reject(new Error('Session check timed out')),
              SESSION_BOOT_TIMEOUT_MS,
            );
          }),
        ]);
      } catch {
        await setToken(null);
        if (!cancelled) {
          setUser(null);
          setCompany(null);
          setSubscription(null);
          setEffectiveNav(['profile']);
          setEffectiveActions([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const res = await apiJson<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        timeoutMs: 30_000,
      });
      await setToken(res.accessToken);
      const u = normalizeUser(res.user);
      applySession({
        user: u,
        access: res.access,
        company: res.company,
        subscription: res.subscription,
      });

      const platform = usesPlatformConsole(u.role, u.companyId);
      const nav = res.access?.nav ?? ['profile'];
      const needsBilling =
        !platform &&
        isCompanyOwnerUser(u, res.company) &&
        Boolean(res.subscription) &&
        !res.subscription!.isActive &&
        nav.includes('billing');

      return {
        isPlatformOwner: platform,
        needsBilling,
        landingScreen: workspaceLandingScreen(nav),
      };
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await setToken(null);
    setUser(null);
    setCompany(null);
    setSubscription(null);
    setEffectiveNav(['profile']);
    setEffectiveActions([]);
    setIsSuperAdmin(false);
  }, []);

  const hasAction = useCallback(
    (action: string) => effectiveActions.includes(action),
    [effectiveActions],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      company,
      subscription,
      loading,
      effectiveNav,
      effectiveActions,
      isPlatformOwner: usesPlatformConsole(user?.role, user?.companyId),
      isCompanyAdmin,
      isSuperAdmin,
      hasAction,
      login,
      logout,
      refreshUser,
      refreshPermissions,
    }),
    [
      user,
      company,
      subscription,
      loading,
      effectiveNav,
      effectiveActions,
      isCompanyAdmin,
      isSuperAdmin,
      hasAction,
      login,
      logout,
      refreshUser,
      refreshPermissions,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
