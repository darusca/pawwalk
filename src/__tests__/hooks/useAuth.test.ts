/**
 * useAuth.test.ts
 * Integration tests for the useAuth hook.
 * The hook is tested against the REAL Zustand store but with
 * a mocked authService — no network calls are made.
 */
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import authService from '../../services/api/authService';
import { makeAuthResponse, makeUser } from '../utils/testUtils';
import { UserRole } from '../../types/user.types';

// Mock the entire authService module
jest.mock('../../services/api/authService');
const mockAuthService = authService as jest.Mocked<typeof authService>;

function resetStore() {
  act(() => {
    useAuthStore.setState({ user: null, isLoading: false });
  });
}

describe('useAuth', () => {
  beforeEach(() => {
    resetStore();
    jest.clearAllMocks();
  });

  // ─── Initial state ──────────────────────────────────────────────────────────

  it('returns null user and isLoading=false by default', () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.user).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('exposes login, register and logout functions', () => {
    const { result } = renderHook(() => useAuth());
    expect(typeof result.current.login).toBe('function');
    expect(typeof result.current.register).toBe('function');
    expect(typeof result.current.logout).toBe('function');
  });

  // ─── login ──────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('sets isLoading=true while the request is in-flight', async () => {
      // Create a promise we can control
      let resolve!: (v: any) => void;
      const pending = new Promise((r) => {
        resolve = r;
      });
      mockAuthService.login.mockReturnValueOnce(pending as any);

      const { result } = renderHook(() => useAuth());

      act(() => {
        result.current.login({ email: 'owner@pawwalk.com', password: 'password123' });
      });

      expect(result.current.isLoading).toBe(true);

      // Resolve the request
      await act(async () => {
        resolve(makeAuthResponse());
        await pending;
      });
    });

    it('sets user in the store on successful login', async () => {
      const response = makeAuthResponse(UserRole.OWNER);
      mockAuthService.login.mockResolvedValueOnce(response);

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.login({ email: 'owner@pawwalk.com', password: 'password123' });
      });

      expect(result.current.user?.email).toBe('owner@pawwalk.com');
      expect(result.current.user?.role).toBe(UserRole.OWNER);
    });

    it('sets isLoading=false after login completes', async () => {
      mockAuthService.login.mockResolvedValueOnce(makeAuthResponse());

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.login({ email: 'owner@pawwalk.com', password: 'password123' });
      });

      expect(result.current.isLoading).toBe(false);
    });

    it('sets isLoading=false even when login fails', async () => {
      mockAuthService.login.mockRejectedValueOnce(new Error('Invalid credentials'));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        try {
          await result.current.login({ email: 'bad@email.com', password: 'wrong' });
        } catch {
          /* expected */
        }
      });

      expect(result.current.isLoading).toBe(false);
    });

    it('propagates login errors to the caller', async () => {
      mockAuthService.login.mockRejectedValueOnce(new Error('Unauthorized'));

      const { result } = renderHook(() => useAuth());

      await expect(
        act(async () => {
          await result.current.login({ email: 'bad@email.com', password: 'wrong' });
        })
      ).rejects.toThrow('Unauthorized');
    });

    it('correctly sets a walker user role', async () => {
      mockAuthService.login.mockResolvedValueOnce(makeAuthResponse(UserRole.WALKER));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.login({ email: 'walker@pawwalk.com', password: 'password123' });
      });

      expect(result.current.user?.role).toBe(UserRole.WALKER);
    });
  });

  // ─── register ───────────────────────────────────────────────────────────────

  describe('register', () => {
    it('sets user in store on successful registration', async () => {
      mockAuthService.register.mockResolvedValueOnce(makeAuthResponse(UserRole.WALKER));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.register({
          email: 'new@pawwalk.com',
          password: 'password123',
          name: 'New Walker',
          role: 'walker',
        });
      });

      expect(result.current.user?.role).toBe(UserRole.WALKER);
    });

    it('sets isLoading=false after registration even on failure', async () => {
      mockAuthService.register.mockRejectedValueOnce(new Error('Email already registered'));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        try {
          await result.current.register({
            email: 'dup@pawwalk.com',
            password: 'password123',
            name: 'Dup',
            role: 'owner',
          });
        } catch {
          /* expected */
        }
      });

      expect(result.current.isLoading).toBe(false);
    });
  });

  // ─── logout ─────────────────────────────────────────────────────────────────

  describe('logout', () => {
    it('clears the user from the store', async () => {
      // Set a user first
      act(() => {
        useAuthStore.getState().setUser(makeUser());
      });
      mockAuthService.logout.mockResolvedValueOnce(undefined);

      const { result } = renderHook(() => useAuth());
      expect(result.current.user).not.toBeNull();

      await act(async () => {
        await result.current.logout();
      });

      expect(result.current.user).toBeNull();
    });

    it('calls authService.logout()', async () => {
      act(() => {
        useAuthStore.getState().setUser(makeUser());
      });
      mockAuthService.logout.mockResolvedValueOnce(undefined);

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.logout();
      });

      expect(mockAuthService.logout).toHaveBeenCalledTimes(1);
    });

    it('clears the user even if authService.logout() fails', async () => {
      act(() => {
        useAuthStore.getState().setUser(makeUser());
      });
      mockAuthService.logout.mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        try {
          await result.current.logout();
        } catch {
          /* expected */
        }
      });

      // User should be cleared regardless
      expect(result.current.user).toBeNull();
    });
  });

  // ─── full login → logout cycle ──────────────────────────────────────────────

  describe('full auth cycle', () => {
    it('login → user set → logout → user cleared', async () => {
      mockAuthService.login.mockResolvedValueOnce(makeAuthResponse(UserRole.OWNER));
      mockAuthService.logout.mockResolvedValueOnce(undefined);

      const { result } = renderHook(() => useAuth());

      // Login
      await act(async () => {
        await result.current.login({ email: 'owner@pawwalk.com', password: 'password123' });
      });
      expect(result.current.user?.email).toBe('owner@pawwalk.com');

      // Logout
      await act(async () => {
        await result.current.logout();
      });
      expect(result.current.user).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });
  });
});
