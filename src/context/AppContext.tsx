import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AppData,
  AppointmentRequest,
  ClinicInfo,
  Doctor,
  Infographic,
  InstagramVideo,
  LabTest,
  MediaAssets,
  Settings,
  Ward,
} from '../types';
import { defaultData } from '../data/defaultData';
import { migrateBodyLink } from '../utils/modelSource';
import { resolveTabLogo, syncBrandTab } from '../utils/favicon';
import {
  fetchClinicState,
  saveClinicState,
  setCloudStatus,
  subscribeCloudStatus,
  supabase,
  CLINIC_STATE_ID,
  type CloudStatus,
} from '../lib/supabase';

const STORAGE_KEY = 'medikon:data:v1';

/**
 * Persistence layer: localStorage is the instant/offline copy,
 * Supabase `clinic_state` (id = 'main') is the shared cloud copy.
 * Local data always loads first so the site renders immediately;
 * the cloud row then replaces it when it holds saved content.
 */
export const storageService = {
  load(): AppData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AppData) : null;
    } catch {
      return null;
    }
  },
  save(data: AppData) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked — app keeps working in memory */
    }
  },
  reset() {
    localStorage.removeItem(STORAGE_KEY);
  },
};

/** Small Uzbek toast confirmation shown after cloud saves. */
let toastEl: HTMLDivElement | null = null;
let toastTimer: number | null = null;

export function toast(message: string) {
  if (typeof document === 'undefined') return;
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'medikon-toast';
    toastEl.setAttribute('role', 'status');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('show');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl?.classList.remove('show'), 3200);
}

function merge(loaded: AppData | null): AppData {
  if (!loaded) return structuredClone(defaultData);
  const assets = { ...defaultData.assets, ...(loaded.assets || {}) };
  // Older saves had no body source, or pointed at the v2fun share page
  // (which a browser cannot read). Move them to the direct .glb file.
  assets.bodyModelUrl = migrateBodyLink(assets.bodyModelUrl);
  return {
    ...structuredClone(defaultData),
    ...loaded,
    clinic: { ...defaultData.clinic, ...(loaded.clinic || {}) },
    settings: { ...defaultData.settings, ...(loaded.settings || {}) },
    assets,
    requests: loaded.requests || [],
  };
}

interface AppContextValue {
  data: AppData;
  updateClinic: (patch: Partial<ClinicInfo>) => void;
  saveDoctor: (doctor: Doctor) => void;
  deleteDoctor: (id: string) => void;
  setDoctorStatus: (id: string, status: Doctor['status']) => void;
  saveLabTest: (test: LabTest) => void;
  deleteLabTest: (id: string) => void;
  saveWard: (ward: Ward) => void;
  saveVideo: (video: InstagramVideo) => void;
  deleteVideo: (id: string) => void;
  moveVideo: (id: string, direction: -1 | 1) => void;
  saveInfographic: (item: Infographic) => void;
  deleteInfographic: (id: string) => void;
  addRequest: (req: Omit<AppointmentRequest, 'id' | 'createdAt' | 'status'>) => void;
  updateRequestStatus: (id: string, status: AppointmentRequest['status']) => void;
  deleteRequest: (id: string) => void;
  saveSettings: (patch: Partial<Settings>) => void;
  updateAssets: (patch: Partial<MediaAssets>) => void;
  resetAll: () => void;
  /** Cloud sync state for the Admin Portal badge (Uzbek labels). */
  cloudStatus: CloudStatus;
  /** True once the initial cloud fetch finished (or failed gracefully). */
  cloudReady: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => merge(storageService.load()));
  const [cloudStatus, setCloudStatusState] = useState<CloudStatus>('checking');
  const [cloudReady, setCloudReady] = useState(false);

  // Keep refs to the latest state for the sync timers/subscriptions.
  const dataRef = useRef(data);
  dataRef.current = data;
  const hydratedRef = useRef(false);
  const applyingRemoteRef = useRef(false);
  /** JSON of the last state we know the cloud holds (echo suppression). */
  const lastSyncedRef = useRef<string>('');
  /** JSON snapshot currently being written, for race-safe echo checks. */
  const lastSentRef = useRef<string>('');
  const saveTimerRef = useRef<number | null>(null);
  const toastShownRef = useRef(false);

  useEffect(() => {
    const unsubscribe = subscribeCloudStatus((s) => setCloudStatusState(s));
    return unsubscribe;
  }, []);

  /** Instant local backup: every change is cached on this device at once. */
  useEffect(() => {
    storageService.save(data);
  }, [data]);

  /**
   * Initial cloud load + real-time multi-device subscription.
   * - Row has saved content → hydrate the whole app from Supabase.
   * - Row data is {} (first run) → seed Supabase with the default dataset
   *   (or with the local copy if this device already has edits).
   * - Cloud unreachable → keep the local copy and work offline.
   */
  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    void (async () => {
      const row = await fetchClinicState();
      if (cancelled) return;

      if (!row) {
        hydratedRef.current = true;
        setCloudReady(true);
        setCloudStatus('local');
        return;
      }

      const remoteData = row.data as Partial<AppData> | null;
      const hasContent =
        remoteData != null &&
        typeof remoteData === 'object' &&
        Object.keys(remoteData).length > 0;

      if (hasContent) {
        const remote = merge(remoteData as AppData);
        // The admin_pin column is authoritative for the PIN.
        if (row.admin_pin) remote.settings = { ...remote.settings, adminPin: row.admin_pin };
        applyingRemoteRef.current = true;
        setData(remote);
        storageService.save(remote);
        lastSyncedRef.current = JSON.stringify(remote);
        window.setTimeout(() => {
          applyingRemoteRef.current = false;
        }, 0);
      } else {
        // First run: publish this device's current state as the baseline.
        const seed = dataRef.current;
        const ok = await saveClinicState(
          seed as unknown as Record<string, unknown>,
          row.admin_pin || seed.settings.adminPin,
        );
        if (ok) lastSyncedRef.current = JSON.stringify(seed);
      }

      hydratedRef.current = true;
      setCloudReady(true);
      setCloudStatus('connected');

      // Real-time: updates from other devices re-render this one instantly.
      channel = supabase
        .channel('medikon-clinic-state')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'clinic_state', filter: `id=eq.${CLINIC_STATE_ID}` },
          (payload) => {
            const next = payload.new as { data?: Partial<AppData>; admin_pin?: string | null };
            if (!next || !next.data || Object.keys(next.data).length === 0) return;
            const incoming = merge(next.data as AppData);
            if (next.admin_pin) {
              incoming.settings = { ...incoming.settings, adminPin: next.admin_pin };
            }
            const incomingJson = JSON.stringify(incoming);
            if (incomingJson === lastSyncedRef.current) return; // our own echo
            if (incomingJson === lastSentRef.current) return; // echo of in-flight save
            if (incomingJson === JSON.stringify(dataRef.current)) return;
            applyingRemoteRef.current = true;
            setData(incoming);
            storageService.save(incoming);
            lastSyncedRef.current = incomingJson;
            window.setTimeout(() => {
              applyingRemoteRef.current = false;
            }, 0);
          },
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') setCloudStatus('connected');
        });
    })();

    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  /** Debounced cloud write: every local edit goes to Supabase shortly after. */
  useEffect(() => {
    if (!hydratedRef.current || applyingRemoteRef.current) return;
    const snapshot = JSON.stringify(data);
    if (snapshot === lastSyncedRef.current) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void (async () => {
        setCloudStatus('saving');
        const sentJson = JSON.stringify(dataRef.current);
        lastSentRef.current = sentJson;
        const ok = await saveClinicState(
          dataRef.current as unknown as Record<string, unknown>,
          dataRef.current.settings.adminPin,
        );
        if (ok) {
          lastSyncedRef.current = sentJson;
          setCloudStatus('connected');
        } else {
          setCloudStatus('error');
        }
      })();
    }, 600);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [data]);

  /**
   * One-tap doctor status buttons and PIN saves confirm the cloud write.
   * (One calm toast per editing burst; nothing shows for visitor edits.)
   */
  useEffect(() => {
    if (cloudStatus !== 'connected' || !cloudReady) return;
    if (!toastShownRef.current) {
      toastShownRef.current = true;
      return;
    }
    const id = window.setTimeout(() => {
      toast('Saqlandi va barcha qurilmalarda yangilandi');
    }, 900);
    return () => window.clearTimeout(id);
  }, [cloudStatus, cloudReady, data.settings.adminPin, data.doctors]);

  /** Browser tab favicon + title follow the Admin Portal logo. */
  useEffect(() => {
    syncBrandTab({ logo: resolveTabLogo(data.clinic.logo) });
  }, [data.clinic.logo]);

  const updateClinic = useCallback((patch: Partial<ClinicInfo>) => {
    setData((d) => ({ ...d, clinic: { ...d.clinic, ...patch } }));
  }, []);

  const saveDoctor = useCallback((doctor: Doctor) => {
    setData((d) => {
      const exists = d.doctors.some((x) => x.id === doctor.id);
      return {
        ...d,
        doctors: exists ? d.doctors.map((x) => (x.id === doctor.id ? doctor : x)) : [...d.doctors, doctor],
      };
    });
  }, []);

  const deleteDoctor = useCallback((id: string) => {
    setData((d) => ({ ...d, doctors: d.doctors.filter((x) => x.id !== id) }));
  }, []);

  const setDoctorStatus = useCallback((id: string, status: Doctor['status']) => {
    setData((d) => ({
      ...d,
      doctors: d.doctors.map((x) => (x.id === id ? { ...x, status } : x)),
    }));
  }, []);

  const saveLabTest = useCallback((test: LabTest) => {
    setData((d) => {
      const exists = d.labTests.some((x) => x.id === test.id);
      return {
        ...d,
        labTests: exists ? d.labTests.map((x) => (x.id === test.id ? test : x)) : [...d.labTests, test],
      };
    });
  }, []);

  const deleteLabTest = useCallback((id: string) => {
    setData((d) => ({ ...d, labTests: d.labTests.filter((x) => x.id !== id) }));
  }, []);

  const saveWard = useCallback((ward: Ward) => {
    setData((d) => ({ ...d, wards: d.wards.map((x) => (x.id === ward.id ? ward : x)) }));
  }, []);

  const saveVideo = useCallback((video: InstagramVideo) => {
    setData((d) => {
      const exists = d.videos.some((x) => x.id === video.id);
      return {
        ...d,
        videos: exists ? d.videos.map((x) => (x.id === video.id ? video : x)) : [...d.videos, video],
      };
    });
  }, []);

  const deleteVideo = useCallback((id: string) => {
    setData((d) => ({ ...d, videos: d.videos.filter((x) => x.id !== id) }));
  }, []);

  /** Moves one card up or down; the array order is the order on the home page. */
  const moveVideo = useCallback((id: string, direction: -1 | 1) => {
    setData((d) => {
      const index = d.videos.findIndex((x) => x.id === id);
      const next = index + direction;
      if (index < 0 || next < 0 || next >= d.videos.length) return d;
      const videos = [...d.videos];
      const [item] = videos.splice(index, 1);
      videos.splice(next, 0, item);
      return { ...d, videos };
    });
  }, []);

  const saveInfographic = useCallback((item: Infographic) => {
    setData((d) => {
      const exists = d.infographics.some((x) => x.id === item.id);
      return {
        ...d,
        infographics: exists
          ? d.infographics.map((x) => (x.id === item.id ? item : x))
          : [...d.infographics, item],
      };
    });
  }, []);

  const deleteInfographic = useCallback((id: string) => {
    setData((d) => ({ ...d, infographics: d.infographics.filter((x) => x.id !== id) }));
  }, []);

  const addRequest = useCallback(
    (req: Omit<AppointmentRequest, 'id' | 'createdAt' | 'status'>) => {
      const entry: AppointmentRequest = {
        ...req,
        id: `req-${Date.now()}`,
        createdAt: new Date().toISOString(),
        status: 'new',
      };
      setData((d) => ({ ...d, requests: [entry, ...d.requests] }));
    },
    [],
  );

  const updateRequestStatus = useCallback((id: string, status: AppointmentRequest['status']) => {
    setData((d) => ({
      ...d,
      requests: d.requests.map((r) => (r.id === id ? { ...r, status } : r)),
    }));
  }, []);

  const deleteRequest = useCallback((id: string) => {
    setData((d) => ({ ...d, requests: d.requests.filter((r) => r.id !== id) }));
  }, []);

  const saveSettings = useCallback((patch: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  const updateAssets = useCallback((patch: Partial<MediaAssets>) => {
    setData((d) => ({ ...d, assets: { ...d.assets, ...patch } }));
  }, []);

  const resetAll = useCallback(() => {
    storageService.reset();
    setData(structuredClone(defaultData));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      updateClinic,
      saveDoctor,
      deleteDoctor,
      setDoctorStatus,
      saveLabTest,
      deleteLabTest,
      saveWard,
      saveVideo,
      deleteVideo,
      moveVideo,
      saveInfographic,
      deleteInfographic,
      addRequest,
      updateRequestStatus,
      deleteRequest,
      saveSettings,
      updateAssets,
      resetAll,
      cloudStatus,
      cloudReady,
    }),
    [
      data,
      cloudStatus,
      cloudReady,
      updateClinic,
      saveDoctor,
      deleteDoctor,
      setDoctorStatus,
      saveLabTest,
      deleteLabTest,
      saveWard,
      saveVideo,
      deleteVideo,
      moveVideo,
      saveInfographic,
      deleteInfographic,
      addRequest,
      updateRequestStatus,
      deleteRequest,
      saveSettings,
      updateAssets,
      resetAll,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function formatSom(value: number) {
  return `${value.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} so‘m`;
}

export function specialtyName(specialties: { id: string; name: string }[], id: string) {
  return specialties.find((s) => s.id === id)?.name ?? 'Mutaxassis';
}
