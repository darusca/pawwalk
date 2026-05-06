/**
 * authService.test.ts
 * Tests the auth service layer in isolation by mocking:
 *   - axios (apiClient)
 *   - expo-secure-store
 */
import authService from '../../services/api/authService';
import { apiClient } from '../../services/api/client';
import * as SecureStore from 'expo-secure-store';
import { makeAuthResponse, makeUser } from '../utils/testUtils';
import { UserRole } from '../../types/user.types';

// Mock the axios client so no real HTTP requests are made
jest.mock('../../services/api/client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
  },
}));

const mockPost = apiClient.post as jest.Mock;
const mockGet = apiClient.get as jest.Mock;

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── login ──────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('calls POST /auth/login with correct credentials', async () => {
      const response = makeAuthResponse(UserRole.OWNER);
      mockPost.mockResolvedValueOnce({ data: { data: response, success: true } });

      await authService.login({ email: 'owner@pawwalk.com', password: 'password123' });

      expect(mockPost).toHaveBeenCalledWith('/auth/login', {
        email: 'owner@pawwalk.com',
        password: 'password123',
      });
    });

    it('returns the user and tokens on success', async () => {
      const response = makeAuthResponse(UserRole.OWNER);
      mockPost.mockResolvedValueOnce({ data: { data: response, success: true } });

      const result = await authService.login({
        email: 'owner@pawwalk.com',
        password: 'password123',
      });

      expect(result.user.email).toBe('owner@pawwalk.com');
      expect(result.accessToken).toBe('mock-access-token-abc123');
      expect(result.refreshToken).toBe('mock-refresh-token-xyz789');
    });

    it('stores the access token in SecureStore', async () => {
      const response = makeAuthResponse();
      mockPost.mockResolvedValueOnce({ data: { data: response, success: true } });

      await authService.login({ email: 'owner@pawwalk.com', password: 'password123' });

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        'access_token',
        'mock-access-token-abc123'
      );
    });

    it('stores the refresh token in SecureStore', async () => {
      const response = makeAuthResponse();
      mockPost.mockResolvedValueOnce({ data: { data: response, success: true } });

      await authService.login({ email: 'owner@pawwalk.com', password: 'password123' });

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
        'refresh_token',
        'mock-refresh-token-xyz789'
      );
    });

    it('propagates network errors', async () => {
      mockPost.mockRejectedValueOnce({ message: 'Invalid credentials', statusCode: 401 });

      await expect(
        authService.login({ email: 'bad@email.com', password: 'wrong' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });
  });

  // ─── register ───────────────────────────────────────────────────────────────

  describe('register', () => {
    it('calls POST /auth/register with all fields', async () => {
      const response = makeAuthResponse(UserRole.WALKER);
      mockPost.mockResolvedValueOnce({ data: { data: response, success: true } });

      await authService.register({
        email: 'walker@pawwalk.com',
        password: 'password123',
        name: 'Bob Walker',
        role: 'walker',
        phone: '+27 11 000 0000',
      });

      expect(mockPost).toHaveBeenCalledWith('/auth/register', {
        email: 'walker@pawwalk.com',
        password: 'password123',
        name: 'Bob Walker',
        role: 'walker',
        phone: '+27 11 000 0000',
      });
    });

    it('returns the registered user', async () => {
      const response = makeAuthResponse(UserRole.WALKER);
      mockPost.mockResolvedValueOnce({ data: { data: response, success: true } });

      const result = await authService.register({
        email: 'walker@pawwalk.com',
        password: 'password123',
        name: 'Bob Walker',
        role: 'walker',
      });

      expect(result.user.role).toBe(UserRole.WALKER);
    });

    it('stores access token after registration', async () => {
      const response = makeAuthResponse(UserRole.OWNER);
      mockPost.mockResolvedValueOnce({ data: { data: response, success: true } });

      await authService.register({
        email: 'new@pawwalk.com',
        password: 'password123',
        name: 'New User',
        role: 'owner',
      });

      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('access_token', expect.any(String));
    });

    it('rejects on duplicate email', async () => {
      mockPost.mockRejectedValueOnce({ message: 'Email already registered', statusCode: 409 });

      await expect(
        authService.register({
          email: 'existing@pawwalk.com',
          password: 'password123',
          name: 'Duplicate',
          role: 'owner',
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  // ─── logout ─────────────────────────────────────────────────────────────────

  describe('logout', () => {
    it('calls POST /auth/logout', async () => {
      mockPost.mockResolvedValueOnce({ data: { success: true } });

      await authService.logout();

      expect(mockPost).toHaveBeenCalledWith('/auth/logout');
    });

    it('deletes the access token from SecureStore', async () => {
      mockPost.mockResolvedValueOnce({ data: { success: true } });

      await authService.logout();

      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('access_token');
    });

    it('deletes the refresh token from SecureStore', async () => {
      mockPost.mockResolvedValueOnce({ data: { success: true } });

      await authService.logout();

      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refresh_token');
    });
  });

  // ─── getMe ──────────────────────────────────────────────────────────────────

  describe('getMe', () => {
    it('calls GET /auth/me', async () => {
      const user = makeUser();
      mockGet.mockResolvedValueOnce({ data: { data: user, success: true } });

      await authService.getMe();

      expect(mockGet).toHaveBeenCalledWith('/auth/me');
    });

    it('returns the current user', async () => {
      const user = makeUser({ name: 'Jane Owner' });
      mockGet.mockResolvedValueOnce({ data: { data: user, success: true } });

      const result = await authService.getMe();

      expect(result.name).toBe('Jane Owner');
      expect(result.role).toBe(UserRole.OWNER);
    });

    it('rejects with 401 when token is invalid', async () => {
      mockGet.mockRejectedValueOnce({ message: 'Unauthorized', statusCode: 401 });

      await expect(authService.getMe()).rejects.toMatchObject({ statusCode: 401 });
    });
  });
});
