import { create } from 'zustand';
import { WalkSession } from '../types/walk.types';
import { Coordinates } from '../types/user.types';

interface WalkState {
  session: WalkSession | null;
  currentLocation: Coordinates | null;
  routePoints: Coordinates[];
  setSession: (s: WalkSession) => void;
  setCurrentLocation: (c: Coordinates) => void;
  addRoutePoint: (c: Coordinates) => void;
  resetWalk: () => void;
}

export const useWalkStore = create<WalkState>((set) => ({
  session: null,
  currentLocation: null,
  routePoints: [],
  setSession: (session) => set({ session }),
  setCurrentLocation: (currentLocation) => set({ currentLocation }),
  addRoutePoint: (c) => set((s) => ({ routePoints: [...s.routePoints, c] })),
  resetWalk: () => set({ session: null, currentLocation: null, routePoints: [] }),
}));
