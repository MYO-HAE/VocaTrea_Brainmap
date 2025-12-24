/**
 * Authentication Context
 * 
 * Provides authentication state for both parent and child users
 */

'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';

interface AuthContextType {
  user: User | null;
  parentId: string | null;
  childId: string | null;
  loading: boolean;
  isParent: boolean;
  isChild: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  parentId: null,
  childId: null,
  loading: true,
  isParent: false,
  isChild: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [childId, setChildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user: User | null) => {
      setUser(user);
      
      if (user) {
        // Check if this is a parent (has email) or child (stored in localStorage)
        const storedChildId = localStorage.getItem('childId');
        const storedChildName = localStorage.getItem('childName');
        
        if (storedChildId && storedChildName) {
          // Child login
          setChildId(storedChildId);
          setParentId(null);
        } else {
          // Parent login
          setParentId(user.uid);
          setChildId(null);
        }
      } else {
        setParentId(null);
        setChildId(null);
        localStorage.removeItem('childId');
        localStorage.removeItem('childName');
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value: AuthContextType = {
    user,
    parentId,
    childId,
    loading,
    isParent: !!parentId,
    isChild: !!childId,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

/**
 * Set child session (called after child login)
 */
export function setChildSession(childId: string, childName: string) {
  localStorage.setItem('childId', childId);
  localStorage.setItem('childName', childName);
  // Trigger auth state update by reloading
  window.location.reload();
}

/**
 * Clear child session (called on logout)
 */
export function clearChildSession() {
  localStorage.removeItem('childId');
  localStorage.removeItem('childName');
}





