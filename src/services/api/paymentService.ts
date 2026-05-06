import { apiClient } from './client';
import { ApiResponse } from '../../types/api.types';
import {
  EarningsSummary,
  Payment,
  PaymentIntent,
  StripeOnboardingResponse,
} from '../../types/payment.types';

const paymentService = {
  /**
   * Creates a Stripe PaymentIntent on the server.
   * Returns clientSecret used by @stripe/stripe-react-native to confirm payment.
   */
  async initiatePayment(bookingId: string): Promise<PaymentIntent> {
    const { data } = await apiClient.post<ApiResponse<PaymentIntent>>('/payments/initiate', {
      bookingId,
    });
    return data.data;
  },

  async getPaymentHistory(): Promise<Payment[]> {
    const { data } = await apiClient.get<ApiResponse<Payment[]>>('/payments/history');
    return data.data;
  },

  async getEarnings(): Promise<EarningsSummary> {
    const { data } = await apiClient.get<ApiResponse<EarningsSummary>>('/payments/earnings');
    return data.data;
  },

  /**
   * Generates Stripe Connect onboarding URL for walkers.
   * Open in browser via expo-web-browser.
   */
  async getWalkerOnboardingUrl(): Promise<string> {
    const { data } = await apiClient.post<ApiResponse<StripeOnboardingResponse>>(
      '/payments/connect/onboard'
    );
    return data.data.url;
  },
};

export default paymentService;
