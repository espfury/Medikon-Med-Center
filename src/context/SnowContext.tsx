import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

const STORAGE_KEY = 'medikon:snow';

interface SnowValue {
  snowEnabled: boolean;
  toggleSnow: () => void;
  setSnowEnabled: (v: boolean) => void;
}

const SnowContext = createContext<SnowValue | null>(null);

function initialSnow(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === '0') return false;
    if (saved === '1') return true;
  } catch {
    /* storage blocked */
  }
  return true;
}

export function SnowProvider({ children }: { children: ReactNode }) {
  const [snowEnabled, setSnowEnabledState] = useState<boolean>(() => initialSnow());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, snowEnabled ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [snowEnabled]);

  const setSnowEnabled = useCallback((v: boolean) => setSnowEnabledState(v), []);
  const toggleSnow = useCallback(() => setSnowEnabledState((v) => !v), []);

  const value = useMemo(() => ({ snowEnabled, toggleSnow, setSnowEnabled }), [snowEnabled, toggleSnow, setSnowEnabled]);
  return <SnowContext.Provider value={value}>{children}</SnowContext.Provider>;
}

export function useSnow() {
  const ctx = useContext(SnowContext);
  if (!ctx) throw new Error('useSnow must be used inside SnowProvider');
  return ctx;
}
