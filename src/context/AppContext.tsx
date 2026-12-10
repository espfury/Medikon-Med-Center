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
  saveClinicStateToSupabase,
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

/** Uzbek error shown when Supabase rejects a write in the Admin Portal. */
export function cloudErrorMessage(detail: string | null): string {
  return detail
    ? `Supabase’ga saqlanmadi: ${detail}`
    : 'Supabase’ga saqlanmadi — internet aloqasini tekshirib, qayta urinib ko‘ring.';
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
  /** Last cloud write/fetch error in Uzbek ('' when there is none). */
  cloudError: string;
  /** Force-write the current state to clinic_state (id = 'main') now. */
  forceSync: () => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => merge(storageService.load()));
  const [cloudStatus, setCloudStatusState] = useState<CloudStatus>('checking');
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudError, setCloudError] = useState('');

  // Keep refs to the latest state for the sync timers/subscriptions.
  const dataRef = useRef(data);
  dataRef.current = data;
  const hydratedRef = useRef(false);
  /** Monotonic cloud revision of the LAST row we accepted (echo guard). */
  const lastRemoteUpdatedAtRef = useRef<string>('');
  /** JSON of the last state we know the cloud holds (echo suppression). */
  const lastSyncedRef = useRef<string>('');
  /** Serialises cloud writes so requests never race each other. */
  const writeQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeCloudStatus((s) => setCloudStatusState(s));
    return unsubscribe;
  }, []);

  /** Instant local backup: every change is cached on this device at once. */
  useEffect(() => {
    storageService.save(data);
  }, [data]);

  /**
   * Serialize cloud writes: each upsert runs after the previous one, and
   * the status badge reflects the outcome of the latest state only.
   * Always receives the EXACT nextState computed by the caller.
   */
  const syncToSupabase = useCallback((nextState: AppData, showToast = true): Promise<boolean> => {
    const snapshot: Record<string, unknown> = JSON.parse(
      JSON.stringify(nextState),
    ) as Record<string, unknown>;
    const pin = nextState.settings.adminPin;
    const run = writeQueueRef.current.then(async () => {
      if (!hydratedRef.current) return false;
      // Only write when this snapshot is still the latest local state,
      // so a rapid burst of clicks sends one final consistent row.
      if (JSON.stringify(dataRef.current) !== JSON.stringify(nextState)) return false;
      setCloudStatus('saving');
      setCloudError('');
      const result = await saveClinicStateToSupabase(snapshot, pin);
      if (result.ok) {
        // Keep the guard in step with what the cloud now holds.
        lastSyncedRef.current = JSON.stringify(nextState);
        // Do not clobber a newer pending edit: only mark connected when
        // nothing newer is queued behind this write.
        if (JSON.stringify(dataRef.current) === JSON.stringify(nextState)) {
          setCloudStatus('connected');
        }
        if (showToast) toast('Saqlandi va barcha qurilmalarda yangilandi');
        return true;
      }
      setCloudStatus('error');
      setCloudError(cloudErrorMessage(result.error));
      if (showToast) toast(cloudErrorMessage(result.error));
      return false;
    });
    writeQueueRef.current = run.catch(() => undefined);
    return run;
  }, []);

  /**
   * Apply a change: compute the EXACT nextState first (from the ref, never
   * from a stale hook value), update React state + localStorage, then
   * write that exact object to Supabase after a short debounce that
   * coalesces rapid clicks into one consistent cloud row.
   */
  const commit = useCallback(
    (nextState: AppData) => {
      dataRef.current = nextState;
      setData(nextState);
      storageService.save(nextState);
      if (!hydratedRef.current) return;
      if (JSON.stringify(nextState) === lastSyncedRef.current) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void syncToSupabase(dataRef.current);
      }, 350);
    },
    [syncToSupabase],
  );

  /** Manual force-sync: writes the current state to the cloud right now. */
  const forceSync = useCallback(async (): Promise<boolean> => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    return syncToSupabase(dataRef.current);
  }, [syncToSupabase]);

  /**
   * Adopt a cloud row (initial load, real-time event, or focus refresh).
   * Skips our own echo and any row not newer than the last one accepted.
   */
  const applyRemoteRow = useCallback((rowData: Partial<AppData> | null, adminPin: string | null, updatedAt: string | null) => {
    if (!rowData || Object.keys(rowData).length === 0) return;
    if (updatedAt && updatedAt <= lastRemoteUpdatedAtRef.current) return;
    const incoming = merge(rowData as AppData);
    if (adminPin) incoming.settings = { ...incoming.settings, adminPin };
    const incomingJson = JSON.stringify(incoming);
    if (incomingJson === lastSyncedRef.current) return; // our own echo
    if (incomingJson === JSON.stringify(dataRef.current)) return; // already current
    if (updatedAt) lastRemoteUpdatedAtRef.current = updatedAt;
    // A newer cloud row wins over unsaved local edits on this device.
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    dataRef.current = incoming;
    setData(incoming);
    storageService.save(incoming);
    lastSyncedRef.current = incomingJson;
  }, []);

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
        if (row.updated_at) lastRemoteUpdatedAtRef.current = row.updated_at;
        applyRemoteRow(remoteData, row.admin_pin, row.updated_at);
      } else {
        // First run: publish this device's current state as the baseline.
        const seed = dataRef.current;
        const result = await saveClinicStateToSupabase(
          seed as unknown as Record<string, unknown>,
          row.admin_pin || seed.settings.adminPin,
        );
        if (result.ok) {
          lastSyncedRef.current = JSON.stringify(seed);
          if (row.updated_at) lastRemoteUpdatedAtRef.current = row.updated_at;
          setCloudStatus('connected');
        } else {
          setCloudStatus('error');
          setCloudError(cloudErrorMessage(result.error));
        }
      }

      hydratedRef.current = true;
      setCloudReady(true);
      if (cloudStatusRef.current !== 'error') setCloudStatus('connected');

      // Real-time: updates from other devices re-render this one instantly.
      channel = supabase
        .channel('medikon-clinic-state')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'clinic_state', filter: `id=eq.${CLINIC_STATE_ID}` },
          (payload) => {
            const next = payload.new as {
              data?: Partial<AppData>;
              admin_pin?: string | null;
              updated_at?: string | null;
            };
            if (!next || !next.data) return;
            applyRemoteRow(next.data, next.admin_pin ?? null, next.updated_at ?? null);
            setCloudStatus('connected');
            hydratedRef.current = true;
            setCloudReady(true);
          },
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') setCloudStatus('connected');
        });

      // Phones/browsers: re-fetch id = 'main' whenever the tab regains
      // focus, so a device always shows the latest data without a manual
      // refresh even if its real-time socket was asleep.
      const refetch = () => {
        if (document.visibilityState !== 'visible') return;
        void (async () => {
          const fresh = await fetchClinicState();
          if (cancelled || !fresh) return;
          applyRemoteRow(
            fresh.data as Partial<AppData> | null,
            fresh.admin_pin,
            fresh.updated_at,
          );
        })();
      };
      const onVisibility = () => {
        if (document.visibilityState === 'visible') refetch();
      };
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('focus', refetch);
      const cleanupFocus = () => {
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('focus', refetch);
      };
      // Store for the effect cleanup below.
      (channel as unknown as { __focusCleanup?: () => void }).__focusCleanup = cleanupFocus;
    })();

    return () => {
      cancelled = true;
      if (channel) {
        const c = channel as unknown as { __focusCleanup?: () => void };
        c.__focusCleanup?.();
        void supabase.removeChannel(channel);
      }
    };
    // cloudStatusRef is a stable ref; the load must run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyRemoteRow]);

  const cloudStatusRef = useRef(cloudStatus);
  cloudStatusRef.current = cloudStatus;

  /** Browser tab favicon + title follow the Admin Portal logo. */
  useEffect(() => {
    syncBrandTab({ logo: resolveTabLogo(data.clinic.logo) });
  }, [data.clinic.logo]);

  const updateClinic = useCallback(
    (patch: Partial<ClinicInfo>) => {
      const d = dataRef.current;
      commit({ ...d, clinic: { ...d.clinic, ...patch } });
    },
    [commit],
  );

  const saveDoctor = useCallback(
    (doctor: Doctor) => {
      const d = dataRef.current;
      const exists = d.doctors.some((x) => x.id === doctor.id);
      commit({
        ...d,
        doctors: exists ? d.doctors.map((x) => (x.id === doctor.id ? doctor : x)) : [...d.doctors, doctor],
      });
    },
    [commit],
  );

  const deleteDoctor = useCallback(
    (id: string) => {
      const d = dataRef.current;
      commit({ ...d, doctors: d.doctors.filter((x) => x.id !== id) });
    },
    [commit],
  );

  const setDoctorStatus = useCallback(
    (id: string, status: Doctor['status']) => {
      const d = dataRef.current;
      commit({
        ...d,
        doctors: d.doctors.map((x) => (x.id === id ? { ...x, status } : x)),
      });
    },
    [commit],
  );

  const saveLabTest = useCallback(
    (test: LabTest) => {
      const d = dataRef.current;
      const exists = d.labTests.some((x) => x.id === test.id);
      commit({
        ...d,
        labTests: exists ? d.labTests.map((x) => (x.id === test.id ? test : x)) : [...d.labTests, test],
      });
    },
    [commit],
  );

  const deleteLabTest = useCallback(
    (id: string) => {
      const d = dataRef.current;
      commit({ ...d, labTests: d.labTests.filter((x) => x.id !== id) });
    },
    [commit],
  );

  const saveWard = useCallback(
    (ward: Ward) => {
      const d = dataRef.current;
      commit({ ...d, wards: d.wards.map((x) => (x.id === ward.id ? ward : x)) });
    },
    [commit],
  );

  const saveVideo = useCallback(
    (video: InstagramVideo) => {
      const d = dataRef.current;
      const exists = d.videos.some((x) => x.id === video.id);
      commit({
        ...d,
        videos: exists ? d.videos.map((x) => (x.id === video.id ? video : x)) : [...d.videos, video],
      });
    },
    [commit],
  );

  const deleteVideo = useCallback(
    (id: string) => {
      const d = dataRef.current;
      commit({ ...d, videos: d.videos.filter((x) => x.id !== id) });
    },
    [commit],
  );

  /** Moves one card up or down; the array order is the order on the home page. */
  const moveVideo = useCallback(
    (id: string, direction: -1 | 1) => {
      const d = dataRef.current;
      const index = d.videos.findIndex((x) => x.id === id);
      const next = index + direction;
      if (index < 0 || next < 0 || next >= d.videos.length) return;
      const videos = [...d.videos];
      const [item] = videos.splice(index, 1);
      videos.splice(next, 0, item);
      commit({ ...d, videos });
    },
    [commit],
  );

  const saveInfographic = useCallback(
    (item: Infographic) => {
      const d = dataRef.current;
      const exists = d.infographics.some((x) => x.id === item.id);
      commit({
        ...d,
        infographics: exists
          ? d.infographics.map((x) => (x.id === item.id ? item : x))
          : [...d.infographics, item],
      });
    },
    [commit],
  );

  const deleteInfographic = useCallback(
    (id: string) => {
      const d = dataRef.current;
      commit({ ...d, infographics: d.infographics.filter((x) => x.id !== id) });
    },
    [commit],
  );

  const addRequest = useCallback(
    (req: Omit<AppointmentRequest, 'id' | 'createdAt' | 'status'>) => {
      const entry: AppointmentRequest = {
        ...req,
        id: `req-${Date.now()}`,
        createdAt: new Date().toISOString(),
        status: 'new',
      };
      const d = dataRef.current;
      commit({ ...d, requests: [entry, ...d.requests] });
    },
    [commit],
  );

  const updateRequestStatus = useCallback(
    (id: string, status: AppointmentRequest['status']) => {
      const d = dataRef.current;
      commit({
        ...d,
        requests: d.requests.map((r) => (r.id === id ? { ...r, status } : r)),
      });
    },
    [commit],
  );

  const deleteRequest = useCallback(
    (id: string) => {
      const d = dataRef.current;
      commit({ ...d, requests: d.requests.filter((r) => r.id !== id) });
    },
    [commit],
  );

  const saveSettings = useCallback(
    (patch: Partial<Settings>) => {
      const d = dataRef.current;
      commit({ ...d, settings: { ...d.settings, ...patch } });
    },
    [commit],
  );

  const updateAssets = useCallback(
    (patch: Partial<MediaAssets>) => {
      const d = dataRef.current;
      commit({ ...d, assets: { ...d.assets, ...patch } });
    },
    [commit],
  );

  const resetAll = useCallback(() => {
    storageService.reset();
    const fresh = structuredClone(defaultData);
    commit(fresh);
  }, [commit]);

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
      cloudError,
      forceSync,
    }),
    [
      data,
      cloudStatus,
      cloudReady,
      cloudError,
      forceSync,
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
