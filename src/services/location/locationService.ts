import * as Location from 'expo-location';
import { Coordinates } from '../../types/user.types';

class LocationService {
  private watchSubscription: Location.LocationSubscription | null = null;

  async requestPermissions(): Promise<boolean> {
    const { status: fg } = await Location.requestForegroundPermissionsAsync();
    if (fg !== 'granted') return false;
    const { status: bg } = await Location.requestBackgroundPermissionsAsync();
    return bg === 'granted';
  }

  async getCurrentLocation(): Promise<Coordinates> {
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
  }

  async startWatching(onUpdate: (coords: Coordinates) => void): Promise<void> {
    this.watchSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 3000, // every 3 seconds
        distanceInterval: 5, // or every 5 meters
      },
      (loc) => onUpdate({ latitude: loc.coords.latitude, longitude: loc.coords.longitude })
    );
  }

  stopWatching(): void {
    this.watchSubscription?.remove();
    this.watchSubscription = null;
  }
}

export const locationService = new LocationService();
