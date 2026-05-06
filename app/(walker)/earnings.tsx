import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useEarnings, useWalkerOnboarding } from '../../src/hooks/usePayments';
import { formatCurrency, formatDate } from '../../src/utils/formatters';

export default function EarningsScreen() {
  const { earnings, loading, refresh } = useEarnings();
  const { startOnboarding, loading: onboarding } = useWalkerOnboarding();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Earnings</Text>

      {/* Setup payout account */}
      <TouchableOpacity style={styles.stripeBtn} onPress={startOnboarding} disabled={onboarding}>
        {onboarding ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.stripeBtnText}>⚡ Setup Payout Account</Text>
        )}
      </TouchableOpacity>

      {/* Summary cards */}
      {earnings && (
        <>
          <View style={styles.cardRow}>
            <StatCard
              label="Total Earned"
              value={formatCurrency(earnings.totalEarned)}
              accent="#FF6B35"
            />
            <StatCard
              label="This Week"
              value={formatCurrency(earnings.thisWeek)}
              accent="#22C55E"
            />
          </View>
          <View style={styles.cardRow}>
            <StatCard
              label="This Month"
              value={formatCurrency(earnings.thisMonth)}
              accent="#3B82F6"
            />
            <StatCard
              label="Total Walks"
              value={String(earnings.completedWalks)}
              accent="#A855F7"
            />
          </View>

          {/* Breakdown */}
          <Text style={styles.sectionTitle}>Recent Earnings</Text>
          {earnings.breakdown.map((entry, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.rowDate}>{formatDate(entry.date)}</Text>
              <Text style={styles.rowAmount}>{formatCurrency(entry.amount)}</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <View style={[styles.card, { borderLeftColor: accent }]}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={[styles.cardValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  content: { padding: 24, paddingTop: 60 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0F0F0F' },
  heading: { fontSize: 28, fontWeight: '700', color: '#FFFFFF', marginBottom: 24 },
  stripeBtn: {
    backgroundColor: '#635BFF',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 28,
  },
  stripeBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  cardRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  card: { flex: 1, backgroundColor: '#1A1A1A', borderRadius: 14, padding: 16, borderLeftWidth: 3 },
  cardLabel: { color: '#888', fontSize: 12, marginBottom: 6 },
  cardValue: { fontSize: 22, fontWeight: '700' },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 8,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  rowDate: { color: '#888', fontSize: 14 },
  rowAmount: { color: '#22C55E', fontSize: 15, fontWeight: '600' },
});
