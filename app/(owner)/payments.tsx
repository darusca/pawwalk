import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStripePayment } from '../../src/hooks/useStripePayments';
import { usePaymentHistory } from '../../src/hooks/usePayments';
import { Payment } from '../../src/types/payment.types';
import { formatCurrency, formatDate } from '../../src/utils/formatters';

export default function PaymentsScreen() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const { pay, loading: paying } = useStripePayment();
  const { payments, loading, refresh } = usePaymentHistory();

  const handlePay = async () => {
    if (!bookingId) return;

    const result = await pay(bookingId);

    if (result.success) {
      Alert.alert('✅ Payment Successful', 'Your walk has been paid for!', [
        {
          text: 'OK',
          onPress: () => {
            refresh();
            router.back();
          },
        },
      ]);
    } else if (result.error !== 'Payment cancelled') {
      Alert.alert('Payment Failed', result.error);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Payments</Text>

      {/* Pay for a specific booking */}
      {bookingId && (
        <TouchableOpacity
          style={[styles.payBtn, paying && styles.payBtnDisabled]}
          onPress={handlePay}
          disabled={paying}
        >
          {paying ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.payBtnText}>Pay Now</Text>
          )}
        </TouchableOpacity>
      )}

      {/* Payment history */}
      <Text style={styles.sectionTitle}>Payment History</Text>

      {loading ? (
        <ActivityIndicator style={styles.loader} color="#FF6B35" />
      ) : payments.length === 0 ? (
        <Text style={styles.empty}>No payments yet</Text>
      ) : (
        payments.map((p) => <PaymentRow key={p.id} payment={p} />)
      )}
    </ScrollView>
  );
}

function PaymentRow({ payment }: { payment: Payment }) {
  const statusColors: Record<string, string> = {
    captured: '#22C55E',
    pending: '#F59E0B',
    failed: '#EF4444',
    refunded: '#6B7280',
  };

  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowAmount}>{formatCurrency(payment.amount)}</Text>
        <Text style={styles.rowDate}>{formatDate(payment.createdAt)}</Text>
      </View>
      <View style={[styles.badge, { backgroundColor: statusColors[payment.status] + '22' }]}>
        <Text style={[styles.badgeText, { color: statusColors[payment.status] }]}>
          {payment.status.toUpperCase()}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  content: { padding: 24, paddingTop: 60 },
  heading: { fontSize: 28, fontWeight: '700', color: '#FFFFFF', marginBottom: 24 },
  payBtn: {
    backgroundColor: '#FF6B35',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 32,
  },
  payBtnDisabled: { opacity: 0.6 },
  payBtnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF', marginBottom: 16 },
  loader: { marginTop: 32 },
  empty: { color: '#666', textAlign: 'center', marginTop: 32 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  rowLeft: { gap: 4 },
  rowAmount: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  rowDate: { color: '#888', fontSize: 13 },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
});
