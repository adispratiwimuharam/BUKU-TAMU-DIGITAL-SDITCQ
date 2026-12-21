import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
} from 'firebase/firestore';
import { auth, db, testFirestoreConnection, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  DEFAULT_CATEGORIES,
  DEFAULT_PURPOSES,
  DEFAULT_SCHOOL_SETTINGS,
  LookupOption,
} from '../lib/constants';
import { AdminUser, SchoolSettings, VisitRecord } from '../types/guestbook';
import {
  fetchCategories,
  fetchPurposes,
  fetchSchoolSettings,
  seedDefaultLookupsIfMissing,
} from '../lib/firestoreService';
import {
  SCOPES as SHEETS_SCOPES,
  setSheetsAccessToken,
} from '../lib/googleSheetsService';
import { safeEmailKey } from '../lib/helpers';

export interface ToastNotice {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextValue {
  settings: SchoolSettings;
  categories: LookupOption[];
  purposes: LookupOption[];
  refreshPublicConfig: () => Promise<void>;

  firebaseUser: User | null;
  adminProfile: AdminUser | null;
  authReady: boolean;
  authError: string | null;
  isSuperAdmin: boolean;
  isStaff: boolean;

  loginWithGoogle: () => Promise<boolean>;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  refreshAdminProfile: () => Promise<void>;

  sheetsToken: string | null;
  connectGoogleSheets: () => Promise<string | null>;
  clearSheetsToken: () => void;

  visits: VisitRecord[];
  visitsLoading: boolean;
  visitsError: string | null;
  newVisitCount: number;
  clearNewVisitCount: () => void;

  toasts: ToastNotice[];
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [categories, setCategories] = useState<LookupOption[]>(DEFAULT_CATEGORIES);
  const [purposes, setPurposes] = useState<LookupOption[]>(DEFAULT_PURPOSES);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [visits, setVisits] = useState<VisitRecord[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(false);
  const [visitsError, setVisitsError] = useState<string | null>(null);
  const [newVisitCount, setNewVisitCount] = useState(0);
  const [sheetsToken, setSheetsToken] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const pushToast = useCallback((toast: Omit<ToastNotice, 'id'>) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshPublicConfig = useCallback(async () => {
    const [s, c, p] = await Promise.all([
      fetchSchoolSettings(),
      fetchCategories(),
      fetchPurposes(),
    ]);
    setSettings(s);
    setCategories(c);
    setPurposes(p);
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    refreshPublicConfig();
  }, [refreshPublicConfig]);

  const resolveAdminProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setAdminProfile(null);
      setAuthError(null);
      return null;
    }

    const email = (user.email || '').toLowerCase();
    const isVerified = user.emailVerified;
    const isBootstrap = isVerified && email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    try {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        const data = snap.data() as Omit<AdminUser, 'id'>;
        if (!data.active) {
          setAdminProfile(null);
          setAuthError('Akun administrator ini sedang dinonaktifkan oleh Super Admin.');
          return null;
        }
        const profile: AdminUser = { id: snap.id, ...data };
        setAdminProfile(profile);
        setAuthError(null);
        return profile;
      }

      if (isBootstrap) {
        const bootstrapData = {
          uid: user.uid,
          displayName: user.displayName || 'Super Admin Cahaya Qurani',
          username: 'superadmin',
          email,
          phone: DEFAULT_SCHOOL_SETTINGS.phone,
          role: 'super_admin' as const,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, bootstrapData);
        await seedDefaultLookupsIfMissing();
        const fresh = await getDoc(userRef);
        const profile: AdminUser = {
          id: fresh.id,
          ...(fresh.data() as Omit<AdminUser, 'id'>),
        };
        setAdminProfile(profile);
        setAuthError(null);
        return profile;
      }

      // Check staff invite
      if (isVerified && email) {
        const inviteKey = safeEmailKey(email);
        const inviteRef = doc(db, 'staff_invites', inviteKey);
        const inviteSnap = await getDoc(inviteRef);
        if (inviteSnap.exists()) {
          const inv = inviteSnap.data();
          if (inv.active) {
            const newProfile = {
              uid: user.uid,
              displayName: String(inv.displayName || user.displayName || 'Admin TU'),
              username: String(inv.username || email.split('@')[0]),
              email,
              phone: String(inv.phone || ''),
              role: (inv.role === 'super_admin' ? 'super_admin' : 'admin_tu') as 'super_admin' | 'admin_tu',
              active: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, newProfile);
            const fresh = await getDoc(userRef);
            const profile: AdminUser = {
              id: fresh.id,
              ...(fresh.data() as Omit<AdminUser, 'id'>),
            };
            setAdminProfile(profile);
            setAuthError(null);
            return profile;
          }
        }
      }

      setAdminProfile(null);
      setAuthError(
        'Akun ini belum terdaftar sebagai administrator. Silakan hubungi Super Admin untuk menambahkan email Anda.'
      );
      return null;
    } catch (err) {
      console.error('Gagal memverifikasi profil admin:', err);
      setAdminProfile(null);
      setAuthError('Gagal memverifikasi hak akses akun. Silakan coba lagi.');
      return null;
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await resolveAdminProfile(user);
      } else {
        setAdminProfile(null);
        setVisits([]);
        setVisitsError(null);
        setSheetsToken(null);
        setSheetsAccessToken(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [resolveAdminProfile]);

  const isSuperAdmin = Boolean(
    adminProfile && adminProfile.active && adminProfile.role === 'super_admin'
  );
  const isStaff = Boolean(
    adminProfile &&
      adminProfile.active &&
      (adminProfile.role === 'super_admin' || adminProfile.role === 'admin_tu')
  );

  // Real-time listener for staff to receive live new-visit notifications & fresh dashboard stats
  useEffect(() => {
    if (!authReady || !isStaff || !firebaseUser) {
      setVisits([]);
      return;
    }

    setVisitsLoading(true);
    setVisitsError(null);
    let initialLoad = true;
    const knownIds = new Set<string>();

    const q = query(
      collection(db, 'visits'),
      orderBy('createdAt', 'desc'),
      limit(400)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: VisitRecord[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<VisitRecord, 'id'>),
        }));

        if (initialLoad) {
          list.forEach((v) => knownIds.add(v.id));
          initialLoad = false;
        } else {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added' && !knownIds.has(change.doc.id)) {
              knownIds.add(change.doc.id);
              const data = change.doc.data();
              setNewVisitCount((prev) => prev + 1);
              pushToast({
                type: 'info',
                title: `Pengunjung Baru · ${data.queueNumber || ''}`,
                message: `${data.fullName || 'Tamu'} (${data.categoryName || 'Umum'}) — menemui ${data.personToMeet || '-'}.`,
              });
            }
          });
        }

        setVisits(list);
        setVisitsLoading(false);
      },
      (error) => {
        setVisitsLoading(false);
        setVisitsError('Gagal memuat data kunjungan dari server.');
        handleFirestoreError(error, OperationType.LIST, 'visits');
      }
    );

    return () => unsubscribe();
  }, [authReady, isStaff, firebaseUser, pushToast]);

  const loginWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      SHEETS_SCOPES.forEach((s) => provider.addScope(s));
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
      if (oauthCred?.accessToken) {
        setSheetsAccessToken(oauthCred.accessToken);
        setSheetsToken(oauthCred.accessToken);
      }
      const profile = await resolveAdminProfile(cred.user);
      if (profile) {
        await refreshPublicConfig();
        pushToast({
          type: 'success',
          title: 'Berhasil Masuk',
          message: `Selamat datang kembali, ${profile.displayName}.`,
        });
        return true;
      }
      return false;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Proses masuk dibatalkan.');
      } else {
        setAuthError('Gagal masuk dengan akun Google. Pastikan jendela pop-up diizinkan.');
      }
      return false;
    }
  }, [resolveAdminProfile, refreshPublicConfig, pushToast]);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const profile = await resolveAdminProfile(cred.user);
        if (profile) {
          await refreshPublicConfig();
          pushToast({
            type: 'success',
            title: 'Berhasil Masuk',
            message: `Selamat datang kembali, ${profile.displayName}.`,
          });
          return true;
        }
        return false;
      } catch (error) {
        const code = (error as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          setAuthError(
            'Metode login Email/Password belum diaktifkan di Firebase Console. Silakan gunakan tombol Masuk dengan Google.'
          );
        } else if (
          code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found'
        ) {
          setAuthError('Email atau kata sandi tidak sesuai.');
        } else {
          setAuthError('Gagal masuk. Periksa kembali email dan kata sandi Anda.');
        }
        return false;
      }
    },
    [resolveAdminProfile, refreshPublicConfig, pushToast]
  );

  const connectGoogleSheets = useCallback(async (): Promise<string | null> => {
    const provider = new GoogleAuthProvider();
    SHEETS_SCOPES.forEach((s) => provider.addScope(s));
    provider.setCustomParameters({ prompt: 'consent' });
    const cred = await signInWithPopup(auth, provider);
    const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
    if (!oauthCred?.accessToken) {
      throw new Error('Tidak dapat memperoleh izin akses Google Sheets.');
    }
    setSheetsAccessToken(oauthCred.accessToken);
    setSheetsToken(oauthCred.accessToken);
    return oauthCred.accessToken;
  }, []);

  const clearSheetsToken = useCallback(() => {
    setSheetsAccessToken(null);
    setSheetsToken(null);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setAdminProfile(null);
    setVisits([]);
    setNewVisitCount(0);
    setSheetsAccessToken(null);
    setSheetsToken(null);
    pushToast({
      type: 'info',
      title: 'Keluar dari Sistem',
      message: 'Sesi administrator telah diakhiri dengan aman.',
    });
  }, [pushToast]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const user = auth.currentUser;
      if (!user || !user.email) {
        throw new Error('Tidak ada sesi pengguna aktif.');
      }
      const hasPasswordProvider = user.providerData.some(
        (p) => p.providerId === 'password'
      );
      if (!hasPasswordProvider) {
        throw new Error(
          'Akun ini masuk menggunakan Google Sign-In. Perubahan kata sandi dilakukan melalui pengaturan keamanan akun Google Anda.'
        );
      }
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
    },
    []
  );

  const refreshAdminProfile = useCallback(async () => {
    if (auth.currentUser) {
      await resolveAdminProfile(auth.currentUser);
    }
  }, [resolveAdminProfile]);

  const clearNewVisitCount = useCallback(() => setNewVisitCount(0), []);

  return (
    <AppContext.Provider
      value={{
        settings,
        categories,
        purposes,
        refreshPublicConfig,
        firebaseUser,
        adminProfile,
        authReady,
        authError,
        isSuperAdmin,
        isStaff,
        loginWithGoogle,
        loginWithEmail,
        logout,
        changePassword,
        refreshAdminProfile,
        sheetsToken,
        connectGoogleSheets,
        clearSheetsToken,
        visits,
        visitsLoading,
        visitsError,
        newVisitCount,
        clearNewVisitCount,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus digunakan di dalam AppProvider.');
  return ctx;
}
