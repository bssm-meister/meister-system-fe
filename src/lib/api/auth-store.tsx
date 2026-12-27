"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { configureAuthClient, refreshAccessTokenSingleFlight } from "./client";
import { authApi } from "./endpoints/auth";
import type { AuthRole, RefreshTokens, UserProfile } from "./types";

const REFRESH_TOKEN_KEY = "meister_refresh_token";

function readStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return (
      window.localStorage.getItem(REFRESH_TOKEN_KEY) ??
      window.sessionStorage.getItem(REFRESH_TOKEN_KEY)
    );
  } catch {
    return null;
  }
}

function writeStoredRefreshToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } else {
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    try {
      if (token) {
        window.sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
      } else {
        window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
      }
    } catch {
      // 스토리지 비활성 환경에서는 메모리 세션만 유지한다.
    }
  }
}

export type AuthContextValue = {
  user: UserProfile | null;
  role: AuthRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserProfile | null>;
  getAccessToken: () => string | null;
  sessionExpired: boolean;
  dismissSessionExpired: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth는 AuthProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}

export function roleHomePath(role: AuthRole): string {
  switch (role) {
    case "student":
      return "/student";
    case "teacher":
      return "/teacher";
    case "admin":
      return "/admin";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const accessTokenRef = useRef<string | null>(null);
  const hadSessionRef = useRef(false);
  const mountedRef = useRef(true);
  const hydratedRef = useRef(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const clearTokens = useCallback(() => {
    accessTokenRef.current = null;
    writeStoredRefreshToken(null);
  }, []);

  const handleTokensRefreshed = useCallback((tokens: RefreshTokens) => {
    accessTokenRef.current = tokens.access_token;
    writeStoredRefreshToken(tokens.refresh_token);
  }, []);

  const handleSessionExpired = useCallback(() => {
    clearTokens();
    if (!mountedRef.current) return;
    setUser(null);
    if (hadSessionRef.current) {
      hadSessionRef.current = false;
      setSessionExpired(true);
    }
  }, [clearTokens]);

  const getAccessToken = useCallback(() => accessTokenRef.current, []);

  // client.ts 훅을 항상 최신 콜백으로 유지한다.
  useEffect(() => {
    mountedRef.current = true;
    configureAuthClient({
      getAccessToken,
      getRefreshToken: readStoredRefreshToken,
      onTokensRefreshed: handleTokensRefreshed,
      onSessionExpired: handleSessionExpired,
    });
    return () => {
      mountedRef.current = false;
    };
  }, [getAccessToken, handleTokensRefreshed, handleSessionExpired]);

  // 초기 마운트 시 저장된 리프레시 토큰이 있으면 조용히 세션을 복원한다.
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    configureAuthClient({
      getAccessToken,
      getRefreshToken: readStoredRefreshToken,
      onTokensRefreshed: handleTokensRefreshed,
      onSessionExpired: handleSessionExpired,
    });

    const storedRefresh = readStoredRefreshToken();
    let cancelled = false;

    void (async () => {
      if (!storedRefresh) {
        if (!cancelled && mountedRef.current) {
          setIsLoading(false);
        }
        return;
      }
      try {
        const newAccessToken = await refreshAccessTokenSingleFlight();
        if (!newAccessToken) {
          clearTokens();
          return;
        }
        const profile = await authApi.me();
        if (!cancelled && mountedRef.current) {
          hadSessionRef.current = true;
          setUser(profile);
          setSessionExpired(false);
        }
      } catch {
        clearTokens();
        if (!cancelled && mountedRef.current) {
          setUser(null);
        }
      } finally {
        if (!cancelled && mountedRef.current) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clearTokens, getAccessToken, handleSessionExpired, handleTokensRefreshed]);

  const login = useCallback(async (username: string, password: string): Promise<UserProfile> => {
    const tokens = await authApi.login({ username, password });
    accessTokenRef.current = tokens.access_token;
    writeStoredRefreshToken(tokens.refresh_token);
    hadSessionRef.current = true;
    setSessionExpired(false);
    setUser(tokens.user);
    return tokens.user;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = readStoredRefreshToken();
    const hasAccess = Boolean(accessTokenRef.current);
    hadSessionRef.current = false;
    try {
      if (hasAccess) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // 이미 만료되었거나 네트워크 오류가 나도 클라이언트 세션은 항상 정리한다.
    } finally {
      clearTokens();
      if (mountedRef.current) {
        setUser(null);
        setSessionExpired(false);
      }
    }
  }, [clearTokens]);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    if (!accessTokenRef.current && !readStoredRefreshToken()) {
      setUser(null);
      return null;
    }
    try {
      const profile = await authApi.me();
      if (mountedRef.current) {
        hadSessionRef.current = true;
        setUser(profile);
      }
      return profile;
    } catch {
      return null;
    }
  }, []);

  const dismissSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshUser,
      getAccessToken,
      sessionExpired,
      dismissSessionExpired,
    }),
    [
      user,
      isLoading,
      login,
      logout,
      refreshUser,
      getAccessToken,
      sessionExpired,
      dismissSessionExpired,
    ],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
