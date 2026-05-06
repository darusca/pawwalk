import { apiClient } from './client';
import { ApiResponse, PaginatedResponse } from '../../types/api.types';
import { WalkBooking, WalkSession, WalkUpdate } from '../../types/walk.types';

export interface BookWalkDTO {
  walkerId: string;
  dogIds: string[];
  scheduledAt: string;
  durationMinutes: number;
}

const walkService = {
  async bookWalk(dto: BookWalkDTO): Promise<WalkBooking> {
    const { data } = await apiClient.post<ApiResponse<WalkBooking>>('/walks/book', dto);
    return data.data;
  },

  async getMyBookings(page = 1): Promise<PaginatedResponse<WalkBooking>> {
    const { data } = await apiClient.get<PaginatedResponse<WalkBooking>>('/walks/mine', {
      params: { page, limit: 20 },
    });
    return data;
  },

  async getWalkSession(bookingId: string): Promise<WalkSession> {
    const { data } = await apiClient.get<ApiResponse<WalkSession>>(`/walks/${bookingId}/session`);
    return data.data;
  },

  async startWalk(bookingId: string): Promise<WalkSession> {
    const { data } = await apiClient.post<ApiResponse<WalkSession>>(`/walks/${bookingId}/start`);
    return data.data;
  },

  async endWalk(bookingId: string): Promise<WalkSession> {
    const { data } = await apiClient.post<ApiResponse<WalkSession>>(`/walks/${bookingId}/end`);
    return data.data;
  },

  async postUpdate(bookingId: string, message: string, photoUri?: string): Promise<WalkUpdate> {
    const form = new FormData();
    form.append('message', message);
    if (photoUri) {
      form.append('photo', { uri: photoUri, name: 'update.jpg', type: 'image/jpeg' } as any);
    }
    const { data } = await apiClient.post<ApiResponse<WalkUpdate>>(
      `/walks/${bookingId}/updates`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data.data;
  },

  async getNearbyWalkers(lat: number, lng: number, radiusKm = 5) {
    const { data } = await apiClient.get('/walkers/nearby', {
      params: { lat, lng, radius: radiusKm },
    });
    return data.data;
  },
};

export default walkService;
