import { useCallback } from 'react';
import { useAuthStore } from '../store/authStore';
import authService, { LoginDTO, RegisterDTO } from '../services/api/authService';

export function useAuth() {
  const { user, setUser, clearUser, isLoading, setLoading } = useAuthStore();

  const login = useCallback(async (dto: LoginDTO) => {
    setLoading(true);
    try {
      const { user } = await authService.login(dto);
      setUser(user);
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (dto: RegisterDTO) => {
    setLoading(true);
    try {
      const { user } = await authService.register(dto);
      setUser(user);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    clearUser();
  }, []);

  return { user, isLoading, login, register, logout };
}
