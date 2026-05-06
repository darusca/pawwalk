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
import { WalkBooking, WalkStatus } from '../../src/types/walk.types';
//import { NotificationBell } from '../../src/components/notifications/NotificationBell';
import { formatDate, formatCurrency } from '../../src/utils/formatters';

const STATUS_LABELS: Record<WalkStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  in_progress: 'Live Now',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_COLORS: Record<WalkStatus, string> = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  in_progress: '#22C55E',
  completed: '#888',
  cancelled: '#EF4444',
};

export default function OwnerDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { logout } = useAuth();
  const [bookings, setBookings] = useState<WalkBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await walkService.getMyBookings();
      setBookings(res.data);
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
  const upcoming = bookings.filter(
    (b) => b.status === WalkStatus.CONFIRMED || b.status === WalkStatus.PENDING
  );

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
          <Text style={styles.greeting}>Good morning,</Text>
          <Text style={styles.name}>{user?.name?.split(' ')[0]} 👋</Text>
        </View>
        <View style={styles.headerActions}>
          {/* <NotificationBell /> */}
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Live walk banner */}
      {activeWalk && (
        <TouchableOpacity
          style={styles.liveBanner}
          onPress={() => router.push(`/(owner)/tracking?bookingId=${activeWalk.id}`)}
          activeOpacity={0.85}
        >
          <View style={styles.livePulse} />
          <View style={styles.liveBannerText}>
            <Text style={styles.liveBannerTitle}>Walk in progress!</Text>
            <Text style={styles.liveBannerSub}>Tap to track live →</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Quick actions */}
      <View style={styles.quickActions}>
        <QuickAction emoji="🔍" label="Find Walker" onPress={() => router.push('/(owner)/book')} />
        <QuickAction emoji="🗓" label="Schedule" onPress={() => router.push('/(owner)/schedule')} />
        <QuickAction emoji="💳" label="Payments" onPress={() => router.push('/(owner)/payments')} />
      </View>

      {/* Upcoming walks */}
      <Text style={styles.sectionTitle}>Upcoming Walks</Text>

      {loading ? (
        <ActivityIndicator color="#FF6B35" style={{ marginTop: 24 }} />
      ) : upcoming.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>🐕</Text>
          <Text style={styles.emptyTitle}>No upcoming walks</Text>
          <Text style={styles.emptyBody}>Book a walker for your pup!</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(owner)/book')}>
            <Text style={styles.emptyBtnText}>Book Now</Text>
          </TouchableOpacity>
        </View>
      ) : (
        upcoming.map((b) => (
          <BookingCard
            key={b.id}
            booking={b}
            onPress={() => {
              if (b.status === WalkStatus.CONFIRMED || b.status === WalkStatus.PENDING) {
                router.push(`/(owner)/payments?bookingId=${b.id}`);
              }
            }}
          />
        ))
      )}

      {/* Recent walks */}
      {bookings.filter((b) => b.status === WalkStatus.COMPLETED).length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Recent Walks</Text>
          {bookings
            .filter((b) => b.status === WalkStatus.COMPLETED)
            .slice(0, 3)
            .map((b) => (
              <BookingCard key={b.id} booking={b} />
            ))}
        </>
      )}
    </ScrollView>
  );
}

function QuickAction({
  emoji,
  label,
  onPress,
}: {
  emoji: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.qa} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.qaEmoji}>{emoji}</Text>
      <Text style={styles.qaLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function BookingCard({ booking, onPress }: { booking: WalkBooking; onPress?: () => void }) {
  const color = STATUS_COLORS[booking.status];
  return (
    <TouchableOpacity
      style={styles.bookingCard}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.bookingRow}>
        <View style={styles.bookingInfo}>
          <Text style={styles.bookingWalker}>{booking.walker?.name ?? 'Walker'}</Text>
          <Text style={styles.bookingDate}>{formatDate(booking.scheduledAt)}</Text>
          <Text style={styles.bookingDogs}>
            {booking.dogs?.map((d) => d.name).join(', ') ?? '—'}
          </Text>
        </View>
        <View style={styles.bookingRight}>
          <View style={[styles.statusBadge, { backgroundColor: color + '22' }]}>
            <Text style={[styles.statusText, { color }]}>{STATUS_LABELS[booking.status]}</Text>
          </View>
          <Text style={styles.bookingAmount}>{formatCurrency(booking.totalAmount)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  content: { padding: 24, paddingTop: 60, paddingBottom: 32 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 28,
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

  liveBanner: {
    backgroundColor: '#22C55E18',
    borderWidth: 1,
    borderColor: '#22C55E44',
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  livePulse: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#22C55E' },
  liveBannerText: {},
  liveBannerTitle: { color: '#22C55E', fontWeight: '700', fontSize: 16 },
  liveBannerSub: { color: '#22C55E99', fontSize: 13, marginTop: 2 },

  quickActions: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  qa: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  qaEmoji: { fontSize: 26 },
  qaLabel: { color: '#CCC', fontSize: 12, fontWeight: '600' },

  sectionTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 14 },

  emptyCard: { backgroundColor: '#1A1A1A', borderRadius: 18, padding: 32, alignItems: 'center' },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', marginBottom: 6 },
  emptyBody: { color: '#666', fontSize: 14, marginBottom: 20 },
  emptyBtn: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  emptyBtnText: { color: '#FFFFFF', fontWeight: '700' },

  bookingCard: { backgroundColor: '#1A1A1A', borderRadius: 14, padding: 16, marginBottom: 12 },
  bookingRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bookingInfo: { gap: 4 },
  bookingWalker: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  bookingDate: { color: '#888', fontSize: 13 },
  bookingDogs: { color: '#FF6B35', fontSize: 13 },
  bookingRight: { alignItems: 'flex-end', gap: 8 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },
  bookingAmount: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
