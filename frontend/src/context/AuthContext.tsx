import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getMe, setToken as persistToken } from '../api';
import type { User } from '../types';

const TOKEN_KEY = 'inventrack_token';

interface AuthContextType {
  isAuthenticated: boolean;
  userEmail: string;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    if (!token) {
      setUserEmail('');
      return;
    }

    let isActive = true;

    getMe()
      .then((user: User) => {
        if (isActive) {
          setUserEmail(user.email);
        }
      })
      .catch(() => {
        if (isActive) {
          if (!localStorage.getItem(TOKEN_KEY)) {
            setToken(null);
            setUserEmail('');
          }
        }
      });

    return () => {
      isActive = false;
    };
  }, [token]);

  const login = (token: string) => {
    persistToken(token);
    setToken(token);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUserEmail('');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated: !!token, userEmail, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
