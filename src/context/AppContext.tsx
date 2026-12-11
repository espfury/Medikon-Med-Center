import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AppData,
  AppointmentRequest,
  ClinicInfo,
  Doctor,
  Infographic,
  InstagramVideo,
  LabCategory,
  LabTest,
  MediaAssets,
  Settings,
  Specialty,
  Ward,
  ClinicStatusState,
} from '../types';
import { defaultData } from '../data/defaultData';
import { LAB_CATALOG_VERSION, LAB_CATEGORIES, LAB_TESTS } from '../data/labCatalog';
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

/**
 * Older cloud records have no workStart/workEnd/workDays.
 * Fill them from the default doctor with the same id, or from the
 * “09:00 – 17:00” text of the hours field, so the calendar always works.
 */
function fillDoctorHours(doctor: Doctor): Doctor {
  if (doctor.workStart && doctor.workEnd && Array.isArray(doctor.workDays)) return doctor;
  const template = defaultData.doctors.find((d) => d.id === doctor.id);
  const match = /(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/.exec(doctor.hours || '');
  const pad = (v: string) => (v.length === 4 ? `0${v}` : v);
  return {
    ...doctor,
    workStart: doctor.workStart || template?.workStart || (match ? pad(match[1]) : '09:00'),
    workEnd: doctor.workEnd || template?.workEnd || (match ? pad(match[2]) : '17:00'),
    workDays:
      Array.isArray(doctor.workDays) && doctor.workDays.length > 0
        ? doctor.workDays
        : template?.workDays || [1, 2, 3, 4, 5, 6],
  };
}

function merge(loaded: AppData | null): AppData {
  if (!loaded) return structuredClone(defaultData);
  const assets = { ...defaultData.assets, ...(loaded.assets || {}) };
  // Older saves had no body source, or pointed at the v2fun share page
  // (which a browser cannot read). Move them to the direct .glb file.
  assets.bodyModelUrl = migrateBodyLink(assets.bodyModelUrl);
  const doctors = Array.isArray(loaded.doctors) ? loaded.doctors.map(fillDoctorHours) : defaultData.doctors;
  // Older cloud/local copies hold the short 16-test list. Replace it once
  // with the complete 13-category / 62-test catalog from the price list.
  const catalogVersion = Number(loaded.labCatalogVersion ?? 0);
  const labIsStale =
    !Array.isArray(loaded.labTests) ||
    loaded.labTests.length === 0 ||
    !Array.isArray(loaded.labCategories) ||
    loaded.labCategories.length === 0 ||
    !Number.isFinite(catalogVersion) ||
    catalogVersion < LAB_CATALOG_VERSION;
  return {
    ...structuredClone(defaultData),
    ...loaded,
    clinic: { ...defaultData.clinic, ...(loaded.clinic || {}) },
    settings: { ...defaultData.settings, ...(loaded.settings || {}) },
    assets,
    doctors,
    labCategories: labIsStale ? structuredClone(LAB_CATEGORIES) : loaded.labCategories,
    labTests: labIsStale ? structuredClone(LAB_TESTS) : loaded.labTests,
    labCatalogVersion: LAB_CATALOG_VERSION,
    requests: loaded.requests || [],
    clinicStatus: {
      mode: (loaded.clinicStatus as ClinicStatusState | undefined)?.mode || 'auto',
      label: (loaded.clinicStatus as ClinicStatusState | undefined)?.label || 'Klinika ochiq',
    },
    clinicHoursStatus: loaded.clinicHoursStatus || '20:00',
  };
}

interface AppContextValue {
  data: AppData;
  updateClinic: (patch: Partial<ClinicInfo>) => void;
  updateClinicStatus: (patch: Partial<ClinicStatusState>) => void;
  updateClinicHoursStatus: (value: string) => void;
  saveDoctor: (doctor: Doctor) => void;
  deleteDoctor: (id: string) => void;
  saveSpecialty: (specialty: Specialty) => void;
  deleteSpecialty: (id: string, replacementId?: string) => void;
  setDoctorStatus: (id: string, status: Doctor['status']) => void;
  saveLabTest: (test: LabTest) => void;
  deleteLabTest: (id: string) => void;
  saveLabCategory: (category: LabCategory) => void;
  deleteLabCategory: (id: string) => void;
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
  /** True once the first cloud read finished — writes wait for this. */
  const hydratedRef = useRef(false);
  /** Set when the user edits before the first cloud read finishes. */
  const localEditedRef = useRef(false);
  /** Monotonic cloud revision of the LAST row we accepted (diagnostics). */
  const lastRemoteUpdatedAtRef = useRef<string>('');
  /** JSON of the last state we know the cloud holds (echo suppression). */
  const lastSyncedRef = useRef<string>('');
  /** Serialises cloud writes so requests never race each other. */
  const writeQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  /** Number of writes queued or in flight (polls never clobber these). */
  const pendingWritesRef = useRef(0);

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
    pendingWritesRef.current += 1;
    const run = writeQueueRef.current.then(async () => {
      try {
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
      } finally {
        pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
      }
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
      if (!hydratedRef.current) {
        // Cloud read still running: keep the edit local and remember it so
        // the first cloud answer cannot replace it with older cloud data.
        localEditedRef.current = true;
        return;
      }
      if (JSON.stringify(nextState) === lastSyncedRef.current) return;
      // Write at once (the queue keeps the order and drops superseded rows).
      void syncToSupabase(nextState);
    },
    [syncToSupabase],
  );

  /** Manual force-sync: writes the current state to the cloud right now. */
  const forceSync = useCallback(async (): Promise<boolean> => {
    return syncToSupabase(dataRef.current);
  }, [syncToSupabase]);

  /**
   * Adopt a cloud row (initial load, real-time event, or focus refresh).
   * Skips our own echo and any row not newer than the last one accepted.
   */
  const applyRemoteRow = useCallback(
    (
      rowData: Partial<AppData> | null,
      adminPin: string | null,
      updatedAt: string | null,
      /** true = first cloud read: the cloud always wins over local data. */
      force = false,
    ): boolean => {
      if (!rowData || typeof rowData !== 'object') return false;
      if (Object.keys(rowData).length === 0) return false;
      // Never let a background poll overwrite a write that is in flight.
      if (!force && pendingWritesRef.current > 0) return false;

      const incoming = merge(rowData as AppData);
      if (adminPin) incoming.settings = { ...incoming.settings, adminPin };
      const incomingJson = JSON.stringify(incoming);

      // Our own echo, or the cloud row already matches this device.
      if (incomingJson === lastSyncedRef.current) return false;
      if (incomingJson === JSON.stringify(dataRef.current)) {
        lastSyncedRef.current = incomingJson;
        return false;
      }

      lastSyncedRef.current = incomingJson;
      if (updatedAt) lastRemoteUpdatedAtRef.current = updatedAt;
      dataRef.current = incoming;
      setData(incoming);
      storageService.save(incoming);
      return true;
    },
    [],
  );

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

    // Safety valve: a slow network must never block the app for long.
    const bootTimer = window.setTimeout(() => {
      if (!cancelled) setCloudReady(true);
    }, 5000);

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

      if (hasContent && localEditedRef.current) {
        // The user changed something while the first read was running:
        // publish that edit instead of replacing it with older cloud data.
        const local = dataRef.current;
        const result = await saveClinicStateToSupabase(
          local as unknown as Record<string, unknown>,
          row.admin_pin || local.settings.adminPin,
        );
        if (result.ok) {
          lastSyncedRef.current = JSON.stringify(local);
          setCloudStatus('connected');
        } else {
          setCloudStatus('error');
          setCloudError(cloudErrorMessage(result.error));
        }
      } else if (hasContent) {
        // Cloud-first: saved cloud content ALWAYS replaces local defaults,
        // localStorage and any old copy on this device (Incognito/new phone).
        applyRemoteRow(remoteData, row.admin_pin, row.updated_at, true);
        // One-time catalog upgrade: the row still holds the short lab list,
        // so publish the complete 13-category / 62-test catalog to Supabase.
        const remoteCatalog = Number(
          (remoteData as AppData & { labCatalogVersion?: number }).labCatalogVersion ?? 0,
        );
        if (remoteCatalog < LAB_CATALOG_VERSION) {
          hydratedRef.current = true;
          const upgraded = dataRef.current;
          const result = await saveClinicStateToSupabase(
            upgraded as unknown as Record<string, unknown>,
            row.admin_pin || upgraded.settings.adminPin,
          );
          if (result.ok) {
            lastSyncedRef.current = JSON.stringify(upgraded);
            setCloudStatus('connected');
          }
        }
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
      window.clearTimeout(bootTimer);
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
      const pullLatest = async () => {
        const fresh = await fetchClinicState();
        if (cancelled || !fresh) return;
        applyRemoteRow(
          fresh.data as Partial<AppData> | null,
          fresh.admin_pin,
          fresh.updated_at,
        );
      };
      const refetch = () => {
        if (document.visibilityState !== 'visible') return;
        void pullLatest();
      };

      // Polling every 10 s: keeps phones and Incognito windows in step even
      // when WebSockets/Realtime are blocked by the network.
      const pollTimer = window.setInterval(() => {
        if (document.visibilityState !== 'visible') return;
        void pullLatest();
      }, 10000);
      const onVisibility = () => {
        if (document.visibilityState === 'visible') refetch();
      };
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('focus', refetch);
      const cleanupFocus = () => {
        window.clearInterval(pollTimer);
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('focus', refetch);
      };
      // Store for the effect cleanup below.
      (channel as unknown as { __focusCleanup?: () => void }).__focusCleanup = cleanupFocus;
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(bootTimer);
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

  const updateClinicStatus = useCallback(
    (patch: Partial<ClinicStatusState>) => {
      const d = dataRef.current;
      commit({
        ...d,
        clinicStatus: { ...d.clinicStatus, ...patch },
      });
    },
    [commit],
  );

  const updateClinicHoursStatus = useCallback(
    (value: string) => {
      const d = dataRef.current;
      commit({ ...d, clinicHoursStatus: value });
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

  const saveLabCategory = useCallback(
    (category: LabCategory) => {
      const d = dataRef.current;
      const exists = d.labCategories.some((x) => x.id === category.id);
      commit({
        ...d,
        labCategories: exists
          ? d.labCategories.map((x) => (x.id === category.id ? category : x))
          : [...d.labCategories, category],
      });
    },
    [commit],
  );

  /** Removes a category together with its sub-tests. */
  const deleteLabCategory = useCallback(
    (id: string) => {
      const d = dataRef.current;
      commit({
        ...d,
        labCategories: d.labCategories.filter((x) => x.id !== id),
        labTests: d.labTests.filter((x) => x.categoryId !== id),
      });
    },
    [commit],
  );

  const saveSpecialty = useCallback(
    (specialty: Specialty) => {
      const d = dataRef.current;
      const exists = d.specialties.some((x) => x.id === specialty.id);
      commit({
        ...d,
        specialties: exists
          ? d.specialties.map((x) => (x.id === specialty.id ? specialty : x))
          : [...d.specialties, specialty],
      });
    },
    [commit],
  );

  const deleteSpecialty = useCallback(
    (id: string, replacementId?: string) => {
      const d = dataRef.current;
      const remaining = d.specialties.filter((x) => x.id !== id);
      const fallback = replacementId && remaining.some((x) => x.id === replacementId)
        ? replacementId
        : remaining[0]?.id;
      commit({
        ...d,
        specialties: remaining,
        doctors: fallback
          ? d.doctors.map((x) => (x.specialtyId === id ? { ...x, specialtyId: fallback } : x))
          : d.doctors,
        hotspots: d.hotspots.map((x) =>
          x.specialtyId === id && fallback ? { ...x, specialtyId: fallback } : x,
        ),
      });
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
      updateClinicStatus,
      updateClinicHoursStatus,
      saveDoctor,
      deleteDoctor,
      setDoctorStatus,
      saveLabTest,
      deleteLabTest,
      saveLabCategory,
      deleteLabCategory,
      saveSpecialty,
      deleteSpecialty,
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
      updateClinicStatus,
      updateClinicHoursStatus,
      saveDoctor,
      deleteDoctor,
      setDoctorStatus,
      saveLabTest,
      deleteLabTest,
      saveLabCategory,
      deleteLabCategory,
      saveSpecialty,
      deleteSpecialty,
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

export function formatSom(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return 'Narxni aniqlang';
  return `${value.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} so‘m`;
}

export function specialtyName(specialties: { id: string; name: string }[], id: string) {
  return specialties.find((s) => s.id === id)?.name ?? 'Mutaxassis';
}
