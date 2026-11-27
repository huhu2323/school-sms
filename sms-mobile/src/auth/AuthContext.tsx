import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { login as loginRequest } from '../api/auth';
import { setAuthToken } from '../api/client';
import type { LoginPayload, User } from '../types/auth';

interface AuthContextValue {
  user: User | null;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const login = async (payload: LoginPayload) => {
    const { accessToken, user: loggedInUser } = await loginRequest(payload);
    setAuthToken(accessToken);
    setUser(loggedInUser);
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
