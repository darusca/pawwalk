import React, { useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useNotificationStore } from '../src/store/notificationStore';
import { useNotificationBadge } from '../src/hooks/useNotifications';
import { AppNotification } from '../src/types/notification.types';
import { formatRelativeTime } from '../src/utils/formatters';

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, markAllRead, markRead } = useNotificationStore();
  const { clear } = useNotificationBadge();

  // Mark all read when screen opens
  useEffect(() => {
    markAllRead();
    clear();
  }, [markAllRead, clear]);

  const renderItem = ({ item }: { item: AppNotification }) => (
    <TouchableOpacity
      style={[styles.item, !item.read && styles.unread]}
      onPress={() => markRead(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.itemHeader}>
        <Text style={styles.itemTitle}>{item.title}</Text>
        <Text style={styles.itemTime}>{formatRelativeTime(item.receivedAt)}</Text>
      </View>
      <Text style={styles.itemBody}>{item.body}</Text>
      {!item.read && <View style={styles.dot} />}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.heading}>Notifications</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No notifications yet</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    paddingTop: 60,
  },
  back: { color: '#FF6B35', fontSize: 24 },
  heading: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  list: { padding: 16 },
  item: {
    backgroundColor: '#1A1A1A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    position: 'relative',
  },
  unread: { borderLeftWidth: 3, borderLeftColor: '#FF6B35' },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  itemTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600', flex: 1, marginRight: 8 },
  itemTime: { color: '#666', fontSize: 12 },
  itemBody: { color: '#AAA', fontSize: 14, lineHeight: 20 },
  dot: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6B35',
  },
  empty: { color: '#555', textAlign: 'center', marginTop: 60, fontSize: 15 },
});
