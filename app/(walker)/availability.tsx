import React, { useState } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useAuthStore } from '../../src/store/authStore';
import { apiClient } from '../../src/services/api/client';

export default function AvailabilityScreen() {
  const { user, setUser } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const toggle = async (val: boolean) => {
    setLoading(true);
    try {
      await apiClient.patch('/users/availability', { isAvailable: val });
      if (user) setUser({ ...user, isAvailable: val });
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not update availability');
    } finally {
      setLoading(false);
    }
  };

  const isAvailable = user?.isAvailable ?? false;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Availability</Text>
      <Text style={styles.sub}>When you're available, dog owners in your area can book you.</Text>

      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View>
            <Text style={styles.cardTitle}>
              {isAvailable ? '🟢 Available for walks' : '🔴 Not available'}
            </Text>
            <Text style={styles.cardSub}>
              {isAvailable ? 'Owners can see and book you' : 'You are hidden from search'}
            </Text>
          </View>
          {loading ? (
            <ActivityIndicator color="#FF6B35" />
          ) : (
            <Switch
              value={isAvailable}
              onValueChange={toggle}
              trackColor={{ false: '#2A2A2A', true: '#FF6B3566' }}
              thumbColor={isAvailable ? '#FF6B35' : '#555'}
            />
          )}
        </View>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>💡 Tips</Text>
        <Text style={styles.infoText}>
          • Keep your availability up to date to receive bookings.
        </Text>
        <Text style={styles.infoText}>• Set your hourly rate in your profile.</Text>
        <Text style={styles.infoText}>• Respond to walk requests within 2 hours.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F', padding: 24, paddingTop: 60 },
  heading: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', marginBottom: 8 },
  sub: { color: '#666', fontSize: 14, marginBottom: 32, lineHeight: 20 },

  card: { backgroundColor: '#1A1A1A', borderRadius: 16, padding: 20, marginBottom: 24 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', marginBottom: 4 },
  cardSub: { color: '#888', fontSize: 13 },

  infoBox: { backgroundColor: '#1A1A1A', borderRadius: 16, padding: 20 },
  infoTitle: { color: '#FFFFFF', fontWeight: '700', fontSize: 15, marginBottom: 12 },
  infoText: { color: '#888', fontSize: 14, marginBottom: 8, lineHeight: 20 },
});
