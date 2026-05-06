import { create } from 'zustand';
import { AppNotification } from '../types/notification.types';

interface NotificationState {
  notifications: AppNotification[];
  badgeCount: number;
  addNotification: (n: AppNotification) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  incrementBadge: () => void;
  clearBadge: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  badgeCount: 0,

  addNotification: (n) => set((s) => ({ notifications: [n, ...s.notifications].slice(0, 50) })),

  markRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    })),

  markAllRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    })),

  incrementBadge: () => set((s) => ({ badgeCount: s.badgeCount + 1 })),
  clearBadge: () => set({ badgeCount: 0 }),
}));
