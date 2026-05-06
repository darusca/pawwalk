import { useState, useEffect, useCallback } from 'react';
//import * as WebBrowser from 'expo-web-browser';
import paymentService from '../services/api/paymentService';
import { EarningsSummary, Payment } from '../types/payment.types';

export function usePaymentHistory() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await paymentService.getPaymentHistory();
      setPayments(data);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { payments, loading, error, refresh };
}

export function useEarnings() {
  const [earnings, setEarnings] = useState<EarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await paymentService.getEarnings();
      setEarnings(data);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load earnings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { earnings, loading, error, refresh };
}

export function useWalkerOnboarding() {
  const [loading, setLoading] = useState(false);

  const startOnboarding = useCallback(async () => {
    setLoading(true);
    try {
      const url = await paymentService.getWalkerOnboardingUrl();
      // Open Stripe Connect onboarding in browser
      /*await WebBrowser.openBrowserAsync(url, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
      });*/
    } finally {
      setLoading(false);
    }
  }, []);

  return { startOnboarding, loading };
}
