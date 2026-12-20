import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/lib/firebase';
import { api } from '@/services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) {
      setProfile(null);
      return null;
    }
    try {
      setProfileError('');
      const data = await api.getMe();
      setProfile(data);
      return data;
    } catch (err) {
      setProfileError(err.message);
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await refreshProfile();
      } else {
        setProfile(null);
        setProfileError('');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [refreshProfile]);

  const login = async (email, password) => {
    if (!auth) throw new Error('Firebase Authentication is not configured in client/.env.');
    const cred = await signInWithEmailAndPassword(auth, email, password);
    setFirebaseUser(cred.user);
    await refreshProfile();
    return cred.user;
  };

  const register = async ({ email, password, displayName, habitation, preferredLanguage }) => {
    if (!auth) throw new Error('Firebase Authentication is not configured in client/.env.');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName) {
      await updateProfile(cred.user, { displayName });
    }
    setFirebaseUser(cred.user);
    try {
      await api.updateMe({
        displayName: displayName || undefined,
        habitation: habitation || 'Vedullanarava',
        preferredLanguage: preferredLanguage || 'en',
      });
    } catch {
      // Backend profile sync will retry on next getMe
    }
    await refreshProfile();
    return cred.user;
  };

  const logout = async () => {
    if (auth) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setProfile(null);
  };

  const resetPassword = async (email) => {
    if (!auth) throw new Error('Firebase Authentication is not configured in client/.env.');
    return sendPasswordResetEmail(auth, email);
  };

  const isSaved = useCallback(
    (schemeId) => {
      if (!profile?.savedSchemes) return false;
      return profile.savedSchemes.some((id) => String(id) === String(schemeId));
    },
    [profile]
  );

  const toggleSaveScheme = async (schemeId) => {
    if (!firebaseUser) {
      throw new Error('AUTH_REQUIRED');
    }
    const already = isSaved(schemeId);
    const result = already
      ? await api.removeSavedScheme(schemeId)
      : await api.saveScheme(schemeId);
    setProfile((prev) => (prev ? { ...prev, savedSchemes: result.savedSchemes } : prev));
    return result.saved;
  };

  const value = {
    user: firebaseUser,
    profile,
    role: profile?.role || 'citizen',
    isAdmin: profile?.role === 'admin',
    loading,
    profileError,
    isFirebaseConfigured,
    login,
    register,
    logout,
    resetPassword,
    refreshProfile,
    isSaved,
    toggleSaveScheme,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
