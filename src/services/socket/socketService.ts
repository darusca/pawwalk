import { io, Socket } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { GPSPayload, WalkUpdate } from '../../types/walk.types';

const WS_URL = Constants.expoConfig?.extra?.WS_URL ?? 'ws://localhost:3001';

type GPSListener = (payload: GPSPayload) => void;
type UpdateListener = (update: WalkUpdate) => void;

class SocketService {
  private static instance: SocketService;
  private socket: Socket | null = null;

  static getInstance(): SocketService {
    if (!SocketService.instance) SocketService.instance = new SocketService();
    return SocketService.instance;
  }

  async connect(): Promise<void> {
    const token = await SecureStore.getItemAsync('access_token');
    this.socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => console.log('[Socket] Connected:', this.socket?.id));
    this.socket.on('disconnect', (reason) => console.log('[Socket] Disconnected:', reason));
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  // Walker emits GPS position
  emitGPS(payload: GPSPayload): void {
    this.socket?.emit('gps:update', payload);
  }

  // Owner subscribes to walker's GPS
  subscribeToWalkGPS(bookingId: string, cb: GPSListener): void {
    this.socket?.emit('walk:subscribe', { bookingId });
    this.socket?.on(`gps:${bookingId}`, cb);
  }

  unsubscribeFromWalkGPS(bookingId: string): void {
    this.socket?.off(`gps:${bookingId}`);
    this.socket?.emit('walk:unsubscribe', { bookingId });
  }

  // Walk progress updates
  subscribeToWalkUpdates(bookingId: string, cb: UpdateListener): void {
    this.socket?.on(`update:${bookingId}`, cb);
  }

  unsubscribeFromWalkUpdates(bookingId: string): void {
    this.socket?.off(`update:${bookingId}`);
  }
}

export const socketService = SocketService.getInstance();
