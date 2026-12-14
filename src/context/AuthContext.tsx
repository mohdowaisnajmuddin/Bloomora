import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, googleProvider } from '../lib/firebase';
import { getCustomerProfile, upsertCustomerProfile } from '../lib/firestoreService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  profile: UserProfile | null;
  profileLoading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthAndProfile: () => Promise<void>;
  saveUserProfile: (updates: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);

  const syncUserMetadata = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setIsAdmin(false);
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    try {
      let adminAccess = false;
      if (firebaseUser.emailVerified) {
        if (firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
          adminAccess = true;
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
            adminAccess = adminSnap.exists();
          } catch {
            adminAccess = false;
          }
        }
      }
      setIsAdmin(adminAccess);

      if (firebaseUser.emailVerified) {
        const existingProfile = await getCustomerProfile(firebaseUser.uid);
        if (existingProfile) {
          setProfile(existingProfile);
        } else if (firebaseUser.email) {
          await upsertCustomerProfile(
            firebaseUser.uid,
            {
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || 'Bloomora Customer',
              country: 'United States',
            },
            true
          );
          const created = await getCustomerProfile(firebaseUser.uid);
          setProfile(created);
        }
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Error syncing user profile:', error);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      void syncUserMetadata(firebaseUser);
    });
    return unsubscribe;
  }, [syncUserMetadata]);

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user);
  };

  const loginWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('You must be signed in to resend verification.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthAndProfile = async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    await auth.currentUser.getIdToken(true);
    setUser(auth.currentUser);
    await syncUserMetadata(auth.currentUser);
  };

  const saveUserProfile = async (
    updates: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!auth.currentUser) throw new Error('Sign in required.');
    if (!auth.currentUser.emailVerified) {
      throw new Error('Please verify your email address before saving profile details.');
    }
    await upsertCustomerProfile(auth.currentUser.uid, updates, !profile);
    const updated = await getCustomerProfile(auth.currentUser.uid);
    setProfile(updated);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        profile,
        profileLoading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthAndProfile,
        saveUserProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
