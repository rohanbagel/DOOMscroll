import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { listGroups } from './api';
import type { ReelGroup } from './model';

export function useGroups(configured: boolean) {
  const [groups, setGroups] = useState<ReelGroup[]>([]);
  const [selectedId, selectGroup] = useState<string | null>(null);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const refresh = useCallback(async (preferredId?: string) => {
    const id = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const result = await listGroups();
      if (id !== request.current) return;
      setGroups(result);
      selectGroup((current) => {
        const wanted = preferredId ?? current;
        return result.find((group) => group.id === wanted)?.id ?? result[0]?.id ?? null;
      });
    } catch {
      if (id === request.current) setError('Could not load groups. Check your connection and retry.');
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    if (configured) void refresh();
  }, [configured, refresh]));

  function forgetGroup(id: string) {
    setGroups((current) => current.filter((group) => group.id !== id));
    selectGroup((current) => current === id ? null : current);
  }

  const selected = groups.find((group) => group.id === selectedId);
  return { groups, selected, selectGroup, forgetGroup, loading, error, refresh };
}
