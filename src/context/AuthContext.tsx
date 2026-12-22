import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, firebaseLogOut, signInWithGoogle } from '../lib/firebase';
import api, {
  clearAuthStorage,
  getActiveBearerToken,
  getAuthToken,
  setAuthToken,
} from '../services/api';

export interface UserProfile {
  id: number;
  full_name: string;
  registration_no: string;
  email: string;
  role: string;
  daily_limit: number;
  daily_used: number;
  daily_remaining: number | null;
  created_at: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  loginWithGoogle: () => Promise<UserProfile>;
  register: (payload: {
    full_name: string;
    registration_no: string;
    email: string;
    password: string;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isValidUserRecord(data: unknown): data is UserProfile {
  const rec = data as Partial<UserProfile> | null;
  return Boolean(rec && typeof rec === 'object' && rec.id && rec.email);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const authModeRef = useRef<'none' | 'local' | 'firebase'>('none');

  const clearAuth = useCallback(() => {
    clearAuthStorage();
    authModeRef.current = 'none';
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = await getActiveBearerToken();
    if (!activeToken) {
      clearAuth();
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (!isValidUserRecord(data)) {
        clearAuth();
        return null;
      }
      setToken(activeToken);
      setUser(data);
      return data;
    } catch {
      clearAuth();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          const { data } = await api.get('/auth/me', {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          if (isValidUserRecord(data)) {
            authModeRef.current = 'firebase';
            setToken(idToken);
            setUser(data);
          } else {
            clearAuth();
          }
        } catch {
          clearAuth();
        } finally {
          setLoading(false);
        }
        return;
      }

      // When no Firebase user is active, preserve an active university email/password session
      if (authModeRef.current === 'local' && getAuthToken()) {
        setLoading(false);
        return;
      }

      clearAuth();
      setLoading(false);
    });

    return () => unsubscribe();
  }, [clearAuth]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuth();
      setLoading(false);
    };
    window.addEventListener('lecturemind:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('lecturemind:unauthorized', handleUnauthorized);
  }, [clearAuth]);

  const login = async (email: string, password: string) => {
    if (auth.currentUser) {
      try {
        await firebaseLogOut();
      } catch {
        // Ignore sign-out failure when switching auth mode
      }
    }
    clearAuth();
    const { data } = await api.post('/auth/login', { email, password });
    if (!data?.access_token || !isValidUserRecord(data?.user)) {
      throw new Error('Authentication response was incomplete.');
    }
    authModeRef.current = 'local';
    setAuthToken(data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  };

  const loginWithGoogle = async () => {
    clearAuthStorage();
    const credential = await signInWithGoogle();
    const idToken = await credential.user.getIdToken();
    const { data } = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!isValidUserRecord(data)) {
      await firebaseLogOut();
      throw new Error('Google sign-in profile could not be loaded.');
    }
    authModeRef.current = 'firebase';
    setToken(idToken);
    setUser(data);
    setLoading(false);
    return data;
  };

  const register = async (payload: {
    full_name: string;
    registration_no: string;
    email: string;
    password: string;
  }) => {
    const { data } = await api.post('/auth/register', payload);
    return data.user as UserProfile;
  };

  const logout = async () => {
    const activeToken = await getActiveBearerToken();
    try {
      if (activeToken) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore logout network errors
    }
    try {
      if (auth.currentUser) {
        await firebaseLogOut();
      }
    } catch {
      // Ignore Firebase sign-out errors
    } finally {
      clearAuth();
      setLoading(false);
    }
  };

  const isAuthenticated = Boolean(!loading && token && isValidUserRecord(user));

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated,
        login,
        loginWithGoogle,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
