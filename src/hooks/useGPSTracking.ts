import { useEffect, useRef, useCallback } from 'react';
import { locationService } from '../services/location/locationService';
import { socketService } from '../services/socket/socketService';
import { useWalkStore } from '../store/walkStore';
import { Coordinates } from '../types/user.types';
import { GPSPayload } from '../types/walk.types';

// Walker hook — emits GPS
export function useWalkerGPS(bookingId: string, walkerId: string) {
  const { setCurrentLocation, addRoutePoint } = useWalkStore();

  const startTracking = useCallback(async () => {
    const hasPermission = await locationService.requestPermissions();
    if (!hasPermission) throw new Error('Location permission denied');

    await locationService.startWatching((coords: Coordinates) => {
      const payload: GPSPayload = {
        bookingId,
        walkerId,
        coordinates: coords,
        timestamp: new Date().toISOString(),
      };
      socketService.emitGPS(payload);
      setCurrentLocation(coords);
      addRoutePoint(coords);
    });
  }, [bookingId, walkerId]);

  const stopTracking = useCallback(() => {
    locationService.stopWatching();
  }, []);

  useEffect(() => {
    return () => locationService.stopWatching();
  }, []);

  return { startTracking, stopTracking };
}

// Owner hook — receives GPS
export function useOwnerGPS(bookingId: string) {
  const { setCurrentLocation, addRoutePoint } = useWalkStore();

  useEffect(() => {
    socketService.subscribeToWalkGPS(bookingId, (payload) => {
      setCurrentLocation(payload.coordinates);
      addRoutePoint(payload.coordinates);
    });

    return () => socketService.unsubscribeFromWalkGPS(bookingId);
  }, [bookingId]);
}
