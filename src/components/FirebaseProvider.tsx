import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  INITIAL_PREVIEW_LOGS,
  INITIAL_UPLOADED_ASSETS,
} from '../data/initialAssets';
import {
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  FIELD_LIMITS,
  LOG_ACTIONS,
  type Asset,
  type AssetFormValues,
  type InspectionLog,
  type LogAction,
} from '../types/asset';

const ADMIN_EMAIL = 'pattarakorn.p@chula.ac.th';
const LOCAL_ASSETS_KEY = 'cu_asset_registry_preview_v2';
const LOCAL_LOGS_KEY = 'cu_asset_registry_logs_v1';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isSyncing: boolean;
  syncError: string | null;
  assets: Asset[];
  isCloudMode: boolean;
  hasCloudSeeded: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  seedInitialAssets: () => Promise<void>;
  createAsset: (values: AssetFormValues) => Promise<string>;
  updateAsset: (id: string, values: AssetFormValues) => Promise<void>;
  quickUpdateStatus: (
    asset: Asset,
    status: Asset['status'],
    note?: string
  ) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;
  subscribeAssetLogs: (
    assetId: string,
    onData: (logs: InspectionLog[]) => void
  ) => () => void;
  addInspectionLog: (
    asset: Asset,
    action: LogAction,
    note: string,
    nextStatus?: Asset['status']
  ) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function sanitizeAssetPayload(
  values: AssetFormValues,
  ownerId: string,
  includeCreatedAt: boolean
) {
  const cleanCat = sanitizeString(values.category, FIELD_LIMITS.category.max);
  const category =
    (ASSET_CATEGORIES as readonly string[]).includes(cleanCat) ||
    cleanCat.startsWith('นศ.-รด.-ซื้อ-')
      ? cleanCat
      : 'นศ.-รด.-ซื้อ-ครุภัณฑ์สำนักงาน';
  const status = ASSET_STATUSES.includes(values.status)
    ? values.status
    : 'พร้อมใช้งาน';
  const fiscalYear = FIELD_LIMITS.fiscalYear.pattern.test(
    values.fiscalYear.trim()
  )
    ? values.fiscalYear.trim()
    : '2569';

  const base = {
    assetCode:
      sanitizeString(values.assetCode, FIELD_LIMITS.assetCode.max) || 'CU-NEW',
    name:
      sanitizeString(values.name, FIELD_LIMITS.name.max) ||
      'ครุภัณฑ์ไม่ระบุชื่อ',
    category,
    brand: sanitizeString(values.brand, FIELD_LIMITS.brand.max) || '-',
    model: sanitizeString(values.model, FIELD_LIMITS.model.max) || '-',
    serialNumber:
      sanitizeString(values.serialNumber, FIELD_LIMITS.serialNumber.max) || '-',
    fiscalYear,
    location:
      sanitizeString(values.location, FIELD_LIMITS.location.max) ||
      'คลังพัสดุกลาง',
    custodian:
      sanitizeString(values.custodian, FIELD_LIMITS.custodian.max) ||
      'เจ้าหน้าที่พัสดุ',
    status,
    imageUrl:
      sanitizeString(values.imageUrl, FIELD_LIMITS.imageUrl.max) ||
      './assets/aistudio/IMG20251113160215_09df880c.jpg',
    specs: sanitizeString(values.specs, FIELD_LIMITS.specs.max),
    notes: sanitizeString(values.notes, FIELD_LIMITS.notes.max),
    lastCheckedAt:
      sanitizeString(values.lastCheckedAt, FIELD_LIMITS.lastCheckedAt.max) ||
      new Date().toISOString().slice(0, 10),
    ownerId,
    updatedAt: serverTimestamp(),
  };

  if (includeCreatedAt) {
    return {
      ...base,
      createdAt: serverTimestamp(),
    };
  }
  return base;
}

function formatFirestoreDate(ts: unknown): string {
  if (!ts) return new Date().toISOString().slice(0, 10);
  if (typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString().slice(0, 10);
  }
  if (typeof ts === 'string') return ts.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export const FirebaseProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudAssets, setCloudAssets] = useState<Asset[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [localAssets, setLocalAssets] = useState<Asset[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_ASSETS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Asset[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore corrupted local storage
    }
    return INITIAL_UPLOADED_ASSETS;
  });

  const [localLogs, setLocalLogs] = useState<Record<string, InspectionLog[]>>(
    () => {
      try {
        const saved = localStorage.getItem(LOCAL_LOGS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Record<string, InspectionLog[]>;
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch {
        // ignore
      }
      return INITIAL_PREVIEW_LOGS;
    }
  );

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_ASSETS_KEY, JSON.stringify(localAssets));
    } catch {
      // ignore storage quota
    }
  }, [localAssets]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(localLogs));
    } catch {
      // ignore
    }
  }, [localLogs]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudAssets([]);
        setSyncError(null);
      }
    });
    return unsubscribe;
  }, []);

  const isCloudMode = Boolean(authReady && user?.uid && user?.emailVerified);

  useEffect(() => {
    if (!authReady || !user?.uid || !user?.emailVerified) return;
    setIsSyncing(true);
    setSyncError(null);

    const path = 'assets';
    const isAdminUser = user.email === ADMIN_EMAIL;
    const assetsQuery = isAdminUser
      ? query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100))
      : query(
          collection(db, path),
          where('ownerId', '==', user.uid),
          limit(100)
        );

    const unsubscribe = onSnapshot(
      assetsQuery,
      (snapshot) => {
        const items: Asset[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<Asset, 'id'>;
          return {
            ...data,
            id: d.id,
          };
        });
        items.sort((a, b) => (a.assetCode > b.assetCode ? 1 : -1));
        setCloudAssets(items);
        setIsSyncing(false);
      },
      (error) => {
        setIsSyncing(false);
        setSyncError('ไม่สามารถซิงก์ข้อมูลครุภัณฑ์จาก Cloud Firestore ได้');
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, user?.uid, user?.email, user?.emailVerified]);

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ';
      setSyncError(message);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const seedInitialAssets = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return;

    setIsSyncing(true);
    try {
      const batch = writeBatch(db);
      for (const item of INITIAL_UPLOADED_ASSETS) {
        const ref = doc(db, 'assets', item.id);
        const payload = sanitizeAssetPayload(
          {
            assetCode: item.assetCode,
            name: item.name,
            category: item.category,
            brand: item.brand,
            model: item.model,
            serialNumber: item.serialNumber,
            fiscalYear: item.fiscalYear,
            location: item.location,
            custodian: item.custodian,
            status: item.status,
            imageUrl: item.imageUrl,
            specs: item.specs,
            notes: item.notes,
            lastCheckedAt: item.lastCheckedAt,
          },
          currentUser.uid,
          true
        );
        batch.set(ref, payload);
      }
      await batch.commit();
      setIsSyncing(false);
    } catch (error) {
      setIsSyncing(false);
      handleFirestoreError(error, OperationType.WRITE, 'assets');
    }
  }, []);

  const createAsset = useCallback(
    async (values: AssetFormValues): Promise<string> => {
      const currentUser = auth.currentUser;
      const newId = generateSafeId('asset');

      if (currentUser && currentUser.emailVerified) {
        const path = `assets/${newId}`;
        try {
          const payload = sanitizeAssetPayload(values, currentUser.uid, true);
          await setDoc(doc(db, 'assets', newId), payload);
          const logId = generateSafeId('log');
          await setDoc(doc(db, 'assets', newId, 'logs', logId), {
            assetId: newId,
            action: 'ลงทะเบียนครุภัณฑ์',
            note: `ลงทะเบียนครุภัณฑ์รหัส ${payload.assetCode}`,
            inspectorName: sanitizeString(
              currentUser.displayName || currentUser.email || 'ผู้ดูแลระบบ',
              100
            ),
            inspectorId: currentUser.uid,
            createdAt: serverTimestamp(),
          });
          return newId;
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      const localItem: Asset = {
        ...values,
        id: newId,
        ownerId: 'local-preview',
      };
      setLocalAssets((prev) => [localItem, ...prev]);
      setLocalLogs((prev) => ({
        ...prev,
        [newId]: [
          {
            id: generateSafeId('log'),
            assetId: newId,
            action: 'ลงทะเบียนครุภัณฑ์',
            note: `ลงทะเบียนครุภัณฑ์รหัส ${values.assetCode}`,
            inspectorName: 'ผู้ใช้งาน (โหมดในเครื่อง)',
            inspectorId: 'local-preview',
            createdAtLabel: new Date().toISOString().slice(0, 10),
          },
        ],
      }));
      return newId;
    },
    []
  );

  const updateAsset = useCallback(
    async (id: string, values: AssetFormValues): Promise<void> => {
      const currentUser = auth.currentUser;
      if (currentUser && currentUser.emailVerified && !id.startsWith('preview_')) {
        const existingItem = cloudAssets.find((a) => a.id === id);
        if (existingItem) {
          const path = `assets/${id}`;
          try {
            const payload = sanitizeAssetPayload(
              values,
              existingItem.ownerId,
              false
            );
            const { ownerId: _owner, ...mutableFields } = payload;
            await updateDoc(doc(db, 'assets', id), mutableFields);
            return;
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, path);
          }
        }
      }

      setLocalAssets((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...values } : item))
      );
    },
    [cloudAssets]
  );

  const quickUpdateStatus = useCallback(
    async (asset: Asset, status: Asset['status'], note?: string) => {
      const today = new Date().toISOString().slice(0, 10);
      const currentUser = auth.currentUser;

      if (currentUser && currentUser.emailVerified && !asset.isSeedPreview) {
        const path = `assets/${asset.id}`;
        try {
          await updateDoc(doc(db, 'assets', asset.id), {
            status,
            lastCheckedAt: today,
            notes: sanitizeString(note ?? asset.notes, FIELD_LIMITS.notes.max),
            updatedAt: serverTimestamp(),
          });
          const logId = generateSafeId('log');
          await setDoc(doc(db, 'assets', asset.id, 'logs', logId), {
            assetId: asset.id,
            action: 'อัปเดตสถานะ',
            note: sanitizeString(
              note || `ปรับสถานะเป็น "${status}"`,
              FIELD_LIMITS.logNote.max
            ),
            inspectorName: sanitizeString(
              currentUser.displayName || currentUser.email || 'ผู้ดูแลระบบ',
              100
            ),
            inspectorId: currentUser.uid,
            createdAt: serverTimestamp(),
          });
          return;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }

      setLocalAssets((prev) =>
        prev.map((item) =>
          item.id === asset.id
            ? {
                ...item,
                status,
                lastCheckedAt: today,
                notes: note ?? item.notes,
              }
            : item
        )
      );
      setLocalLogs((prev) => ({
        ...prev,
        [asset.id]: [
          {
            id: generateSafeId('log'),
            assetId: asset.id,
            action: 'อัปเดตสถานะ',
            note: note || `ปรับสถานะเป็น "${status}"`,
            inspectorName: 'ผู้ใช้งาน (โหมดในเครื่อง)',
            inspectorId: 'local-preview',
            createdAtLabel: today,
          },
          ...(prev[asset.id] || []),
        ],
      }));
    },
    []
  );

  const deleteAsset = useCallback(
    async (id: string) => {
      const currentUser = auth.currentUser;
      const inCloud = cloudAssets.some((a) => a.id === id);

      if (currentUser && currentUser.emailVerified && inCloud) {
        const path = `assets/${id}`;
        try {
          await deleteDoc(doc(db, 'assets', id));
          return;
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }

      setLocalAssets((prev) => prev.filter((item) => item.id !== id));
    },
    [cloudAssets]
  );

  const subscribeAssetLogs = useCallback(
    (assetId: string, onData: (logs: InspectionLog[]) => void) => {
      const currentUser = auth.currentUser;
      const isInCloud = cloudAssets.some((a) => a.id === assetId);

      if (currentUser && currentUser.emailVerified && isInCloud) {
        const path = `assets/${assetId}/logs`;
        const logsQuery = query(
          collection(db, 'assets', assetId, 'logs'),
          orderBy('createdAt', 'desc'),
          limit(30)
        );
        return onSnapshot(
          logsQuery,
          (snap) => {
            const entries: InspectionLog[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                assetId: String(data.assetId || assetId),
                action: LOG_ACTIONS.includes(data.action)
                  ? data.action
                  : 'ตรวจนับประจำปี',
                note: String(data.note || ''),
                inspectorName: String(data.inspectorName || ''),
                inspectorId: String(data.inspectorId || ''),
                createdAtLabel: formatFirestoreDate(data.createdAt),
              };
            });
            onData(entries);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, path);
          }
        );
      }

      onData(localLogs[assetId] || []);
      return () => {};
    },
    [cloudAssets, localLogs]
  );

  const addInspectionLog = useCallback(
    async (
      asset: Asset,
      action: LogAction,
      note: string,
      nextStatus?: Asset['status']
    ) => {
      const today = new Date().toISOString().slice(0, 10);
      const cleanNote = sanitizeString(note, FIELD_LIMITS.logNote.max);
      if (!cleanNote) return;

      const currentUser = auth.currentUser;
      const isInCloud = cloudAssets.some((a) => a.id === asset.id);

      if (currentUser && currentUser.emailVerified && isInCloud) {
        const logId = generateSafeId('log');
        const path = `assets/${asset.id}/logs/${logId}`;
        try {
          await setDoc(doc(db, 'assets', asset.id, 'logs', logId), {
            assetId: asset.id,
            action,
            note: cleanNote,
            inspectorName: sanitizeString(
              currentUser.displayName || currentUser.email || 'ผู้ตรวจนับ',
              100
            ),
            inspectorId: currentUser.uid,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'assets', asset.id), {
            lastCheckedAt: today,
            status: nextStatus || asset.status,
            updatedAt: serverTimestamp(),
          });
          return;
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      const newLog: InspectionLog = {
        id: generateSafeId('log'),
        assetId: asset.id,
        action,
        note: cleanNote,
        inspectorName: 'ผู้ตรวจนับ (โหมดในเครื่อง)',
        inspectorId: 'local-preview',
        createdAtLabel: today,
      };
      setLocalLogs((prev) => ({
        ...prev,
        [asset.id]: [newLog, ...(prev[asset.id] || [])],
      }));
      setLocalAssets((prev) =>
        prev.map((item) =>
          item.id === asset.id
            ? {
                ...item,
                lastCheckedAt: today,
                status: nextStatus || item.status,
              }
            : item
        )
      );
    },
    [cloudAssets]
  );

  // When signed in and Firestore has assets, show Firestore assets; otherwise show localAssets (preloaded with the 6 uploaded photos)
  const displayedAssets = useMemo(() => {
    if (isCloudMode && cloudAssets.length > 0) {
      return cloudAssets;
    }
    return localAssets;
  }, [isCloudMode, cloudAssets, localAssets]);

  const value: FirebaseContextValue = {
    user,
    authReady,
    isSyncing,
    syncError,
    assets: displayedAssets,
    isCloudMode,
    hasCloudSeeded: cloudAssets.length > 0,
    signInWithGoogle,
    signOutUser,
    seedInitialAssets,
    createAsset,
    updateAsset,
    quickUpdateStatus,
    deleteAsset,
    subscribeAssetLogs,
    addInspectionLog,
  };

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
};

export function useAssetRegistry(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useAssetRegistry must be used inside FirebaseProvider');
  }
  return ctx;
}
