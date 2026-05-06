import { Coordinates, Walker, Dog } from './user.types';

export enum WalkStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export interface WalkBooking {
  id: string;
  ownerId: string;
  walkerId: string;
  dogIds: string[];
  scheduledAt: string;
  durationMinutes: number;
  status: WalkStatus;
  totalAmount: number;
  walker?: Walker;
  dogs?: Dog[];
}

export interface WalkSession {
  bookingId: string;
  startedAt: string;
  route: Coordinates[];
  currentLocation?: Coordinates;
  distanceKm: number;
  elapsedSeconds: number;
  updates: WalkUpdate[];
}

export interface WalkUpdate {
  id: string;
  timestamp: string;
  message: string;
  photoUrl?: string;
  location?: Coordinates;
}

export interface GPSPayload {
  bookingId: string;
  walkerId: string;
  coordinates: Coordinates;
  timestamp: string;
}
