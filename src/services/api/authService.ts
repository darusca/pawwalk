import { apiClient } from './client';
import * as SecureStore from 'expo-secure-store';
import { ApiResponse } from '../../types/api.types';
import { User } from '../../types/user.types';

export interface LoginDTO {
  email: string;
  password: string;
}

export interface RegisterDTO extends LoginDTO {
  name: string;
  role: 'owner' | 'walker';
  phone?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

const authService = {
  async login(dto: LoginDTO): Promise<AuthResponse> {
    const { data } = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', dto);
    await SecureStore.setItemAsync('access_token', data.data.accessToken);
    await SecureStore.setItemAsync('refresh_token', data.data.refreshToken);
    return data.data;
  },

  async register(dto: RegisterDTO): Promise<AuthResponse> {
    const { data } = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', dto);
    await SecureStore.setItemAsync('access_token', data.data.accessToken);
    return data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
    await SecureStore.deleteItemAsync('access_token');
    await SecureStore.deleteItemAsync('refresh_token');
  },

  async getMe(): Promise<User> {
    const { data } = await apiClient.get<ApiResponse<User>>('/auth/me');
    return data.data;
  },
};

export default authService;
