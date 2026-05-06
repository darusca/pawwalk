import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
//import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useLocalSearchParams } from 'expo-router';
import { useOwnerGPS } from '../../src/hooks/useGPSTracking';
import { useWalkStore } from '../../src/store/walkStore';
//import { WalkProgressCard } from '../../src/components/owner/WalkProgressCard';

export default function TrackingScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { currentLocation, routePoints, session } = useWalkStore();

  useOwnerGPS(bookingId);

  if (!currentLocation) {
    return (
      <View style={styles.centered}>
        <Text>Waiting for walker to start...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        region={{
          ...currentLocation,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
      >
        <Marker coordinate={currentLocation} title="Walker" />
        {routePoints.length > 1 && (
          <Polyline
            coordinates={routePoints}
            strokeColor="#FF6B35"
            strokeWidth={4}
          />
        )}
      </MapView>
      {/* <WalkProgressCard session={session} /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: Dimensions.get('window').width, height: '65%' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
