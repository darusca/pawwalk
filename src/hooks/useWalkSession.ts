import { useState, useCallback } from 'react';
import walkService from '../services/api/walkService';
import { WalkSession } from '../types/walk.types';
import { useWalkStore } from '../store/walkStore';

export function useWalkSession(bookingId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setSession } = useWalkStore();

  const startWalk = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const session = await walkService.startWalk(bookingId);
      setSession(session);
      return session;
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  const endWalk = useCallback(async () => {
    setLoading(true);
    try {
      const session = await walkService.endWalk(bookingId);
      setSession(session);
      return session;
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  const postUpdate = useCallback(
    async (message: string, photoUri?: string) => {
      return walkService.postUpdate(bookingId, message, photoUri);
    },
    [bookingId]
  );

  return { loading, error, startWalk, endWalk, postUpdate };
}
