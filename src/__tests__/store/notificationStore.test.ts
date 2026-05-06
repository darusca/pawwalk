/**
 * notificationStore.test.ts
 * Unit tests for the notification Zustand store.
 */
import { act } from '@testing-library/react-native';
import { useNotificationStore } from '../../store/notificationStore';
import { AppNotification } from '../../types/notification.types';

function makeNotification(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: `notif-${Math.random().toString(36).slice(2)}`,
    title: 'Walk Started!',
    body: "Your dog's walk has begun.",
    data: { type: 'walk_started', bookingId: 'booking-1' },
    receivedAt: new Date().toISOString(),
    read: false,
    ...overrides,
  };
}

function resetStore() {
  act(() => {
    useNotificationStore.setState({ notifications: [], badgeCount: 0 });
  });
}

describe('notificationStore', () => {
  beforeEach(resetStore);

  describe('initial state', () => {
    it('starts with empty notifications', () => {
      expect(useNotificationStore.getState().notifications).toHaveLength(0);
    });

    it('starts with badgeCount = 0', () => {
      expect(useNotificationStore.getState().badgeCount).toBe(0);
    });
  });

  describe('addNotification', () => {
    it('adds a notification to the front of the list', () => {
      const n = makeNotification({ title: 'First' });
      act(() => {
        useNotificationStore.getState().addNotification(n);
      });

      const { notifications } = useNotificationStore.getState();
      expect(notifications).toHaveLength(1);
      expect(notifications[0].title).toBe('First');
    });

    it('prepends — newest notification is always index 0', () => {
      const first = makeNotification({ title: 'First' });
      const second = makeNotification({ title: 'Second' });

      act(() => {
        useNotificationStore.getState().addNotification(first);
        useNotificationStore.getState().addNotification(second);
      });

      expect(useNotificationStore.getState().notifications[0].title).toBe('Second');
    });

    it('caps the list at 50 items', () => {
      act(() => {
        for (let i = 0; i < 60; i++) {
          useNotificationStore.getState().addNotification(makeNotification());
        }
      });
      expect(useNotificationStore.getState().notifications).toHaveLength(50);
    });

    it('marks new notifications as unread', () => {
      act(() => {
        useNotificationStore.getState().addNotification(makeNotification());
      });
      expect(useNotificationStore.getState().notifications[0].read).toBe(false);
    });
  });

  describe('markRead', () => {
    it('marks a specific notification as read', () => {
      const n = makeNotification({ id: 'notif-abc' });
      act(() => {
        useNotificationStore.getState().addNotification(n);
        useNotificationStore.getState().markRead('notif-abc');
      });

      const target = useNotificationStore
        .getState()
        .notifications.find((x) => x.id === 'notif-abc');
      expect(target?.read).toBe(true);
    });

    it('only marks the targeted notification — others stay unread', () => {
      const n1 = makeNotification({ id: 'notif-1' });
      const n2 = makeNotification({ id: 'notif-2' });

      act(() => {
        useNotificationStore.getState().addNotification(n1);
        useNotificationStore.getState().addNotification(n2);
        useNotificationStore.getState().markRead('notif-1');
      });

      const { notifications } = useNotificationStore.getState();
      expect(notifications.find((x) => x.id === 'notif-1')?.read).toBe(true);
      expect(notifications.find((x) => x.id === 'notif-2')?.read).toBe(false);
    });

    it('is a no-op for a non-existent id', () => {
      act(() => {
        useNotificationStore.getState().addNotification(makeNotification({ id: 'notif-real' }));
      });

      expect(() => {
        act(() => {
          useNotificationStore.getState().markRead('notif-fake');
        });
      }).not.toThrow();

      expect(useNotificationStore.getState().notifications[0].read).toBe(false);
    });
  });

  describe('markAllRead', () => {
    it('marks every notification as read', () => {
      act(() => {
        useNotificationStore.getState().addNotification(makeNotification());
        useNotificationStore.getState().addNotification(makeNotification());
        useNotificationStore.getState().addNotification(makeNotification());
        useNotificationStore.getState().markAllRead();
      });

      const allRead = useNotificationStore.getState().notifications.every((n) => n.read);
      expect(allRead).toBe(true);
    });

    it('is safe on an empty list', () => {
      expect(() => {
        act(() => {
          useNotificationStore.getState().markAllRead();
        });
      }).not.toThrow();
    });
  });

  describe('badge count', () => {
    it('incrementBadge increases count by 1', () => {
      act(() => {
        useNotificationStore.getState().incrementBadge();
      });
      expect(useNotificationStore.getState().badgeCount).toBe(1);
    });

    it('incrementBadge accumulates correctly', () => {
      act(() => {
        useNotificationStore.getState().incrementBadge();
        useNotificationStore.getState().incrementBadge();
        useNotificationStore.getState().incrementBadge();
      });
      expect(useNotificationStore.getState().badgeCount).toBe(3);
    });

    it('clearBadge resets count to 0', () => {
      act(() => {
        useNotificationStore.getState().incrementBadge();
        useNotificationStore.getState().incrementBadge();
        useNotificationStore.getState().clearBadge();
      });
      expect(useNotificationStore.getState().badgeCount).toBe(0);
    });
  });
});
