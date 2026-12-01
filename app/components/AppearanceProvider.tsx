import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { Appearance } from '@/lib/appearance';
import { loadAppearance, saveAppearance } from '@/lib/appearanceStorage';

const AppearanceContext = createContext({
  preference: 'system' as Appearance,
  setPreference: (_value: Appearance): void => undefined,
  saveFailed: false,
});

export function useAppearancePreference() {
  return useContext(AppearanceContext);
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [preference, update] = useState<Appearance>('system');
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const writes = useRef(Promise.resolve());
  const revision = useRef(0);

  useEffect(() => {
    let mounted = true;
    void loadAppearance().then((value) => {
      if (mounted) update(value);
    }).catch(() => undefined).finally(() => {
      if (mounted) setReady(true);
    });
    return () => { mounted = false; };
  }, []);

  function setPreference(value: Appearance) {
    const request = ++revision.current;
    update(value);
    setSaveFailed(false);
    writes.current = writes.current.then(() => saveAppearance(value)).catch(() => {
      if (request === revision.current) setSaveFailed(true);
    });
  }

  if (!ready) return null;
  return <AppearanceContext.Provider value={{ preference, setPreference, saveFailed }}>
    {children}
  </AppearanceContext.Provider>;
}
