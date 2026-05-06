export enum PaymentStatus {
  PENDING = 'pending',
  CAPTURED = 'captured',
  REFUNDED = 'refunded',
  FAILED = 'failed',
}

export interface PaymentIntent {
  clientSecret: string;
  paymentIntentId: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  createdAt: string;
  //paymentIntent?: PaymentIntent;
}

export interface EarningsSummary {
  totalEarned: number;
  thisWeek: number;
  thisMonth: number;
  pendingPayout: number;
  completedWalks: number;
  breakdown: EarningsEntry[];
}

export interface EarningsEntry {
  date: string;
  amount: number;
  walkId: string;
}

export interface StripeOnboardingResponse {
  url: string;
}
