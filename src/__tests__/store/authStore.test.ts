/**
 * authStore.test.ts
 * Unit tests for the Zustand auth store.
 * Tests every action and verifies state transitions in isolation.
 */
import { act } from '@testing-library/react-native';
import { useAuthStore } from '../../store/authStore';
import { makeUser, makeWalker } from '../utils/testUtils';
import { UserRole } from '../../types/user.types';

// Helper: reset the store to its initial state between tests
function resetStore() {
  act(() => {
    useAuthStore.setState({ user: null, isLoading: false });
  });
}

describe('authStore', () => {
  beforeEach(resetStore);

  // ─── Initial state ──────────────────────────────────────────────────────────

  describe('initial state', () => {
    it('starts with no user', () => {
      const { user } = useAuthStore.getState();
      expect(user).toBeNull();
    });

    it('starts with isLoading = false', () => {
      const { isLoading } = useAuthStore.getState();
      expect(isLoading).toBe(false);
    });
  });

  // ─── setUser ────────────────────────────────────────────────────────────────

  describe('setUser', () => {
    it('sets an owner user correctly', () => {
      const owner = makeUser();

      act(() => {
        useAuthStore.getState().setUser(owner);
      });

      const { user } = useAuthStore.getState();
      expect(user).not.toBeNull();
      expect(user?.id).toBe('user-owner-1');
      expect(user?.role).toBe(UserRole.OWNER);
      expect(user?.email).toBe('owner@pawwalk.com');
    });

    it('sets a walker user correctly', () => {
      const walker = makeWalker();

      act(() => {
        useAuthStore.getState().setUser(walker as any);
      });

      const { user } = useAuthStore.getState();
      expect(user?.id).toBe('user-walker-1');
      expect(user?.role).toBe(UserRole.WALKER);
    });

    it('replaces an existing user when called again', () => {
      const owner = makeUser();
      const walker = makeWalker();

      act(() => {
        useAuthStore.getState().setUser(owner);
      });
      act(() => {
        useAuthStore.getState().setUser(walker as any);
      });

      const { user } = useAuthStore.getState();
      expect(user?.id).toBe('user-walker-1');
      expect(user?.role).toBe(UserRole.WALKER);
    });

    it('preserves all user fields', () => {
      const owner = makeUser({
        phone: '+1 555 000 0000',
        avatarUrl: 'https://example.com/avatar.jpg',
      });

      act(() => {
        useAuthStore.getState().setUser(owner);
      });

      const { user } = useAuthStore.getState();
      expect(user?.phone).toBe('+1 555 000 0000');
      expect(user?.avatarUrl).toBe('https://example.com/avatar.jpg');
    });
  });

  // ─── clearUser ──────────────────────────────────────────────────────────────

  describe('clearUser', () => {
    it('removes the user from state', () => {
      act(() => {
        useAuthStore.getState().setUser(makeUser());
      });
      act(() => {
        useAuthStore.getState().clearUser();
      });

      const { user } = useAuthStore.getState();
      expect(user).toBeNull();
    });

    it('is safe to call when no user is set (no error thrown)', () => {
      expect(() => {
        act(() => {
          useAuthStore.getState().clearUser();
        });
      }).not.toThrow();
    });

    it('does not affect isLoading', () => {
      act(() => {
        useAuthStore.getState().setUser(makeUser());
        useAuthStore.getState().setLoading(true);
        useAuthStore.getState().clearUser();
      });

      expect(useAuthStore.getState().isLoading).toBe(true);
    });
  });

  // ─── setLoading ─────────────────────────────────────────────────────────────

  describe('setLoading', () => {
    it('sets isLoading to true', () => {
      act(() => {
        useAuthStore.getState().setLoading(true);
      });
      expect(useAuthStore.getState().isLoading).toBe(true);
    });

    it('sets isLoading to false', () => {
      act(() => {
        useAuthStore.getState().setLoading(true);
        useAuthStore.getState().setLoading(false);
      });
      expect(useAuthStore.getState().isLoading).toBe(false);
    });

    it('does not affect the user', () => {
      const owner = makeUser();
      act(() => {
        useAuthStore.getState().setUser(owner);
        useAuthStore.getState().setLoading(true);
      });

      const { user, isLoading } = useAuthStore.getState();
      expect(user?.id).toBe('user-owner-1');
      expect(isLoading).toBe(true);
    });
  });

  // ─── Combined transitions (simulate login → logout cycle) ───────────────────

  describe('login → logout cycle', () => {
    it('simulates a complete login → logout flow', () => {
      // Before login
      expect(useAuthStore.getState().user).toBeNull();
      expect(useAuthStore.getState().isLoading).toBe(false);

      // Login starts
      act(() => {
        useAuthStore.getState().setLoading(true);
      });
      expect(useAuthStore.getState().isLoading).toBe(true);

      // Login succeeds
      act(() => {
        useAuthStore.getState().setUser(makeUser());
        useAuthStore.getState().setLoading(false);
      });
      expect(useAuthStore.getState().user?.email).toBe('owner@pawwalk.com');
      expect(useAuthStore.getState().isLoading).toBe(false);

      // Logout
      act(() => {
        useAuthStore.getState().clearUser();
      });
      expect(useAuthStore.getState().user).toBeNull();
    });
  });
});
