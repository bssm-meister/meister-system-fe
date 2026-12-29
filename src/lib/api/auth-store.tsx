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
import { endSession } from "../session-cleanup";
import { configureAuthClient, isTransientError, refreshAccessTokenSingleFlight } from "./client";
import { authApi } from "./endpoints/auth";
import type { AuthRole, RefreshTokens, UserProfile } from "./types";

const REFRESH_TOKEN_KEY = "meister_refresh_token";
/** 어느 계정으로 로그인했는지 다른 탭에 알리는 값 */
const SESSION_USER_KEY = "meister_session_user";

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

function writeSessionUser(userId: string | null) {
  try {
    if (userId) window.localStorage.setItem(SESSION_USER_KEY, userId);
    else window.localStorage.removeItem(SESSION_USER_KEY);
  } catch {
    // 스토리지 비활성 환경에서는 탭 간 동기화를 생략한다.
  }
}

export type AuthContextValue = {
  user: UserProfile | null;
  role: AuthRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<UserProfile>;
  /** destination은 로그아웃한 뒤 갈 곳이다. 이동은 보던 화면을 지키던 쪽(RoleGuard 등)이 한다. */
  logout: (destination?: string) => Promise<void>;
  /** 마지막 로그아웃이 정한 갈 곳 */
  signedOutPath: string;
  refreshUser: () => Promise<UserProfile | null>;
  /** 비밀번호를 바꾼 뒤처럼 서버가 새 토큰 쌍을 따로 내려 줄 때 갈아 끼운다. */
  adoptTokens: (tokens: { access_token?: string; refresh_token?: string }) => void;
  /** 로그인 기록은 있지만 서버에 닿지 못해 사용자를 확인하지 못한 상태 */
  connectionFailed: boolean;
  retryConnection: () => void;
  sessionExpired: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth는 AuthProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}

export { roleHomePath } from "@/lib/login-redirect";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const accessTokenRef = useRef<string | null>(null);
  const userRef = useRef<UserProfile | null>(null);
  /** 이 탭에서 마지막으로 쓴 사람. 로그인이 끝난 뒤에도 남겨 다른 사람이 이어받았는지 가린다. */
  const lastUserIdRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const hydratedRef = useRef(false);

  const [user, setUserState] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionFailed, setConnectionFailed] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [signedOutPath, setSignedOutPath] = useState("/");

  const setUser = useCallback((next: UserProfile | null) => {
    userRef.current = next;
    if (next) {
      const userId = next.uuid ?? next.id;
      if (lastUserIdRef.current && lastUserIdRef.current !== userId) endSession();
      lastUserIdRef.current = userId;
      writeSessionUser(userId);
    }
    if (mountedRef.current) setUserState(next);
  }, []);

  const clearTokens = useCallback(() => {
    accessTokenRef.current = null;
    writeStoredRefreshToken(null);
    writeSessionUser(null);
  }, []);

  const handleTokensRefreshed = useCallback((tokens: RefreshTokens) => {
    accessTokenRef.current = tokens.access_token;
    writeStoredRefreshToken(tokens.refresh_token);
  }, []);

  const handleSessionExpired = useCallback(() => {
    const hadSession = userRef.current !== null;
    clearTokens();
    setUser(null);
    if (hadSession && mountedRef.current) setSessionExpired(true);
  }, [clearTokens, setUser]);

  /** 저장된 리프레시 토큰으로 세션을 복원한다. 서버 장애면 토큰을 지우지 않고 다시 시도할 수 있게 둔다. */
  const restoreSession = useCallback(async () => {
    if (!readStoredRefreshToken()) {
      if (mountedRef.current) setIsLoading(false);
      return;
    }
    if (mountedRef.current) {
      setIsLoading(true);
      setConnectionFailed(false);
    }
    try {
      const accessToken = await refreshAccessTokenSingleFlight();
      if (!accessToken) return;
      const profile = await authApi.me();
      setUser(profile);
      if (mountedRef.current) setSessionExpired(false);
    } catch (err) {
      if (isTransientError(err)) {
        if (mountedRef.current) setConnectionFailed(true);
      } else {
        clearTokens();
        setUser(null);
      }
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, [clearTokens, setUser]);

  // 초기 마운트 시 client.ts 훅을 연결하고, 저장된 토큰이 있으면 조용히 세션을 복원한다.
  // 개발 모드에서는 effect가 두 번 실행되지만 복원은 한 번만 하므로, 중간 정리로 취소하지 않고 mountedRef만 본다.
  useEffect(() => {
    mountedRef.current = true;
    configureAuthClient({
      getAccessToken: () => accessTokenRef.current,
      getRefreshToken: readStoredRefreshToken,
      onTokensRefreshed: handleTokensRefreshed,
      onSessionExpired: handleSessionExpired,
    });
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      void Promise.resolve().then(restoreSession);
    }
    return () => {
      mountedRef.current = false;
    };
  }, [handleTokensRefreshed, handleSessionExpired, restoreSession]);

  // 다른 탭에서 로그아웃하거나 다른 계정으로 로그인하면 이 탭도 따라간다.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_USER_KEY && event.key !== null) return;
      const current = userRef.current;
      const currentId = current ? (current.uuid ?? current.id) : null;
      if (event.newValue === currentId) return;
      accessTokenRef.current = null;
      setUser(null);
      setSessionExpired(false);
      if (event.newValue) void restoreSession();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [restoreSession, setUser]);

  const login = useCallback(
    async (username: string, password: string): Promise<UserProfile> => {
      const tokens = await authApi.login({ username, password });
      handleTokensRefreshed(tokens);
      setSessionExpired(false);
      setConnectionFailed(false);
      setSignedOutPath("/");
      setUser(tokens.user);
      return tokens.user;
    },
    [handleTokensRefreshed, setUser],
  );

  const logout = useCallback(async (destination = "/") => {
    try {
      if (accessTokenRef.current) await authApi.logout(readStoredRefreshToken());
    } catch {
      // 이미 만료되었거나 네트워크 오류가 나도 클라이언트 세션은 항상 정리한다.
    } finally {
      clearTokens();
      setUser(null);
      endSession();
      if (mountedRef.current) {
        setSignedOutPath(destination);
        setSessionExpired(false);
        setConnectionFailed(false);
      }
    }
  }, [clearTokens, setUser]);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    if (!accessTokenRef.current && !readStoredRefreshToken()) {
      setUser(null);
      return null;
    }
    try {
      const profile = await authApi.me();
      setUser(profile);
      return profile;
    } catch {
      return null;
    }
  }, [setUser]);

  const adoptTokens = useCallback((tokens: { access_token?: string; refresh_token?: string }) => {
    // 새 액세스 토큰이 없으면 비워 두어 다음 요청에서 새 리프레시 토큰으로 갱신하게 한다.
    accessTokenRef.current = tokens.access_token ?? null;
    if (tokens.refresh_token) writeStoredRefreshToken(tokens.refresh_token);
  }, []);

  const retryConnection = useCallback(() => void restoreSession(), [restoreSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      signedOutPath,
      refreshUser,
      adoptTokens,
      connectionFailed,
      retryConnection,
      sessionExpired,
    }),
    [
      user,
      isLoading,
      login,
      logout,
      signedOutPath,
      refreshUser,
      adoptTokens,
      connectionFailed,
      retryConnection,
      sessionExpired,
    ],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
