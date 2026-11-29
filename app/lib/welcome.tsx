import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const welcomeKey = 'doomscroll:welcome-seen';

const WelcomeContext = createContext({
  seen: false,
  finish: () => {},
});

export function useWelcome() {
  return useContext(WelcomeContext);
}

export function WelcomeProvider({ children }: { children: ReactNode }) {
  const [seen, setSeen] = useState<boolean>();

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const value = await AsyncStorage.getItem(welcomeKey).catch(() => null);
      if (mounted) setSeen(value === 'true');
    };
    void load();
    return () => { mounted = false; };
  }, []);

  if (seen === undefined) return null;

  function finish() {
    setSeen(true);
    void AsyncStorage.setItem(welcomeKey, 'true').catch(() => {});
  }

  return <WelcomeContext.Provider value={{ seen, finish }}>{children}</WelcomeContext.Provider>;
}
