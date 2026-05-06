import { useState, useCallback } from 'react';
import { useStripe } from '@stripe/stripe-react-native';
import paymentService from '../services/api/paymentService';

export type PaymentResult = { success: true } | { success: false; error: string };

/*export function useStripePayment() {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  /**
   * Full payment flow:
   * 1. Fetch PaymentIntent clientSecret from our backend
   * 2. Init Stripe PaymentSheet with it
   * 3. Present the sheet to the user
   * 4. Return success/failure
   */
/*const pay = useCallback(
    async (bookingId: string): Promise<PaymentResult> => {
      setLoading(true);
      setError(null);

      try {
        // Step 1: Get clientSecret from backend
        const { clientSecret } = await paymentService.initiatePayment(bookingId);

        // Step 2: Init PaymentSheet
        const { error: initError } = await initPaymentSheet({
          paymentIntentClientSecret: clientSecret,
          merchantDisplayName: 'PawWalk',
          applePay: { merchantCountryCode: 'US' },
          googlePay: {
            merchantCountryCode: 'US',
            testEnv: __DEV__,
          },
          style: 'alwaysDark',
          primaryButtonLabel: 'Confirm & Pay',
        });

        if (initError) {
          setError(initError.message);
          return { success: false, error: initError.message };
        }

        // Step 3: Present sheet — user enters card / uses Apple Pay / Google Pay
        const { error: presentError } = await presentPaymentSheet();

        if (presentError) {
          // User cancelled — not a hard error
          if (presentError.code === 'Canceled') {
            return { success: false, error: 'Payment cancelled' };
          }
          setError(presentError.message);
          return { success: false, error: presentError.message };
        }

        return { success: true };
      } catch (e: any) {
        const msg = e?.message ?? 'Payment failed';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [initPaymentSheet, presentPaymentSheet],
  );*/

/*return { pay, loading, error };
}*/
