import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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

const STORAGE_KEY = 'medikon:data:v1';

/** Thin persistence layer. Swap these two functions for a Supabase/Firebase client later. */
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
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => merge(storageService.load()));

  useEffect(() => {
    storageService.save(data);
  }, [data]);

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
    }),
    [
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
