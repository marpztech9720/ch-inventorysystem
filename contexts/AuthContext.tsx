import React, { createContext, useState, useContext, ReactNode } from 'react';
import { User, Permission } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (username: string, password_mock: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  updateProfilePicture: (picture: string) => void;
  hasPermission: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = async (username: string, password_mock: string) => {
    try {
        const loggedInUser = await api.login(username, password_mock);
        if (loggedInUser) {
          setUser(loggedInUser);
          localStorage.setItem('user', JSON.stringify(loggedInUser));
          return { success: true };
        } else {
          return { success: false, message: 'Invalid username or password' };
        }
    } catch(error) {
        return { success: false, message: 'An error occurred during login.' };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const updateProfilePicture = (picture: string) => {
    if(user) {
        const updatedUser = {...user, profilePicture: picture};
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  }

  const hasPermission = (permission: Permission): boolean => {
    if (!user || !user.permissions) {
      return false;
    }
    return user.permissions.includes(permission);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated: !!user, user, login, logout, updateProfilePicture, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};