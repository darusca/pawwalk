import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { useAuth } from '../../src/hooks/useAuth';
import walkService from '../../src/services/api/walkService';
import paymentService from '../../src/services/api/paymentService';
import { WalkBooking, WalkStatus } from '../../src/types/walk.types';
//import { NotificationBell } from '../../src/components/notifications/NotificationBell';
import { formatDate, formatCurrency } from '../../src/utils/formatters';

export default function WalkerDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { logout } = useAuth();

  const [bookings, setBookings] = useState<WalkBooking[]>([]);
  const [earnings, setEarnings] = useState<{ thisWeek: number; completedWalks: number } | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [bookRes, earningsRes] = await Promise.all([
        walkService.getMyBookings(),
        paymentService.getEarnings(),
      ]);
      setBookings(bookRes.data);
      setEarnings({ thisWeek: earningsRes.thisWeek, completedWalks: earningsRes.completedWalks });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const activeWalk = bookings.find((b) => b.status === WalkStatus.IN_PROGRESS);
  const newRequests = bookings.filter((b) => b.status === WalkStatus.PENDING);
  const upcoming = bookings.filter((b) => b.status === WalkStatus.CONFIRMED);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.name}>{user?.name?.split(' ')[0]} 🦮</Text>
        </View>
        <View style={styles.headerActions}>
          {/* <NotificationBell /> */}
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatCard
          label="This Week"
          value={earnings ? formatCurrency(earnings.thisWeek) : '—'}
          accent="#FF6B35"
        />
        <StatCard
          label="Total Walks"
          value={earnings ? String(earnings.completedWalks) : '—'}
          accent="#22C55E"
        />
      </View>

      {/* Active walk */}
      {activeWalk && (
        <TouchableOpacity
          style={styles.activeBanner}
          onPress={() => router.push(`/(walker)/walks?bookingId=${activeWalk.id}`)}
          activeOpacity={0.85}
        >
          <View style={styles.liveDot} />
          <View>
            <Text style={styles.activeBannerTitle}>Walk in progress</Text>
            <Text style={styles.activeBannerSub}>Tap to manage →</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* New requests */}
      {newRequests.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>
            New Requests
            <Text style={styles.badge}> {newRequests.length}</Text>
          </Text>
          {newRequests.map((b) => (
            <RequestCard
              key={b.id}
              booking={b}
              onPress={() => router.push(`/(walker)/walks?bookingId=${b.id}`)}
            />
          ))}
        </>
      )}

      {/* Upcoming confirmed */}
      <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Upcoming</Text>
      {loading ? (
        <ActivityIndicator color="#FF6B35" style={{ marginTop: 16 }} />
      ) : upcoming.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>📭</Text>
          <Text style={styles.emptyText}>No upcoming walks. Set your availability!</Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => router.push('/(walker)/availability')}
          >
            <Text style={styles.emptyBtnText}>Set Availability</Text>
          </TouchableOpacity>
        </View>
      ) : (
        upcoming.map((b) => (
          <RequestCard
            key={b.id}
            booking={b}
            onPress={() => router.push(`/(walker)/walks?bookingId=${b.id}`)}
          />
        ))
      )}
    </ScrollView>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <View style={[styles.statCard, { borderLeftColor: accent }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

function RequestCard({ booking, onPress }: { booking: WalkBooking; onPress?: () => void }) {
  const isPending = booking.status === WalkStatus.PENDING;
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.cardRow}>
        <View>
          <Text style={styles.cardOwner}>{booking.owner?.name ?? 'Owner'}</Text>
          <Text style={styles.cardDate}>{formatDate(booking.scheduledAt)}</Text>
          <Text style={styles.cardDogs}>
            {booking.dogs?.map((d) => d.name).join(', ') ?? '—'} · {booking.durationMinutes} min
          </Text>
        </View>
        <View style={styles.cardRight}>
          <Text style={styles.cardAmount}>
            {formatCurrency(booking.walkerEarnings ?? booking.totalAmount)}
          </Text>
          {isPending && (
            <View style={styles.newBadge}>
              <Text style={styles.newBadgeText}>NEW</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  greeting: { color: '#666', fontSize: 14 },
  name: { color: '#FFFFFF', fontSize: 26, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  logoutText: { color: '#666', fontSize: 13 },

  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: 14,
    padding: 16,
    borderLeftWidth: 3,
  },
  statLabel: { color: '#888', fontSize: 12, marginBottom: 6 },
  statValue: { fontSize: 22, fontWeight: '700' },

  activeBanner: {
    backgroundColor: '#FF6B3518',
    borderWidth: 1,
    borderColor: '#FF6B3544',
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  liveDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF6B35' },
  activeBannerTitle: { color: '#FF6B35', fontWeight: '700', fontSize: 16 },
  activeBannerSub: { color: '#FF6B3599', fontSize: 13, marginTop: 2 },

  sectionTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  badge: { color: '#FF6B35' },

  card: { backgroundColor: '#1A1A1A', borderRadius: 14, padding: 16, marginBottom: 12 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardOwner: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  cardDate: { color: '#888', fontSize: 13, marginTop: 3 },
  cardDogs: { color: '#FF6B35', fontSize: 13, marginTop: 3 },
  cardRight: { alignItems: 'flex-end', gap: 8 },
  cardAmount: { color: '#22C55E', fontWeight: '700', fontSize: 16 },
  newBadge: {
    backgroundColor: '#FF6B3522',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  newBadgeText: { color: '#FF6B35', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  emptyCard: { backgroundColor: '#1A1A1A', borderRadius: 18, padding: 28, alignItems: 'center' },
  emptyEmoji: { fontSize: 36, marginBottom: 10 },
  emptyText: { color: '#666', fontSize: 14, textAlign: 'center', marginBottom: 18 },
  emptyBtn: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  emptyBtnText: { color: '#FFFFFF', fontWeight: '700' },
});
