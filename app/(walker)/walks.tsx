import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useWalkSession } from '../../src/hooks/useWalkSession';
import { useWalkerGPS } from '../../src/hooks/useGPSTracking';
import { useAuthStore } from '../../src/store/authStore';
import { WalkControls } from '../../src/components/walker/WalkControls';

export default function ActiveWalkScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { user } = useAuthStore();
  const { loading, startWalk, endWalk, postUpdate } = useWalkSession(bookingId);
  const { startTracking, stopTracking } = useWalkerGPS(bookingId, user!.id);

  const handleStart = async () => {
    await startWalk();
    await startTracking();
  };

  const handleEnd = async () => {
    Alert.alert('End Walk', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'End Walk',
        onPress: async () => {
          stopTracking();
          await endWalk();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <WalkControls
        loading={loading}
        onStart={handleStart}
        onEnd={handleEnd}
        onPostUpdate={postUpdate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
});
