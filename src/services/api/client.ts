import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { ApiError } from '../../types/api.types';

const BASE_URL = Constants.expoConfig?.extra?.API_URL ?? 'http://localhost:3000';

class ApiClient {
  private static instance: ApiClient;
  private client: AxiosInstance;

  private constructor() {
    this.client = axios.create({
      baseURL: BASE_URL,
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use(async (config) => {
      const token = await SecureStore.getItemAsync('access_token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });

    this.client.interceptors.response.use(
      (res) => res,
      async (error: AxiosError<ApiError>) => {
        if (error.response?.status === 401) {
          await SecureStore.deleteItemAsync('access_token');
          // Trigger logout via event or store
        }
        return Promise.reject(error.response?.data ?? error);
      }
    );
  }

  static getInstance(): ApiClient {
    if (!ApiClient.instance) ApiClient.instance = new ApiClient();
    return ApiClient.instance;
  }

  get http(): AxiosInstance {
    return this.client;
  }
}

export const apiClient = ApiClient.getInstance().http;
