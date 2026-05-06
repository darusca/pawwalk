import * as Notifications from 'expo-notifications';
//import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { apiClient } from '../api/client';
import { AppNotification, NotificationData } from '../../types/notification.types';

// Configure how notifications appear when the app is in the foreground
/*Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});*/

class NotificationService {
  private static instance: NotificationService;

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Request permission and register the Expo push token with our backend.
   * Must be called on a physical device.
   */
  async registerForPushNotifications(): Promise<string | null> {
    if (!Device.isDevice) {
      console.warn('[Notifications] Push notifications require a physical device');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('[Notifications] Permission denied');
      return null;
    }

    // Android requires a notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'PawWalk',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF6B35',
        sound: 'default',
      });

      await Notifications.setNotificationChannelAsync('walk-updates', {
        name: 'Walk Updates',
        description: 'Real-time updates during dog walks',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250],
        lightColor: '#FF6B35',
      });
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;

    // Register token with our backend
    await this.syncTokenWithBackend(token);

    return token;
  }

  private async syncTokenWithBackend(token: string): Promise<void> {
    try {
      await apiClient.patch('/auth/push-token', { token });
    } catch (e) {
      console.error('[Notifications] Failed to sync token', e);
    }
  }

  /**
   * Subscribe to foreground notification events.
   * Returns an unsubscribe function.
   */
  onForegroundNotification(
    handler: (notification: Notifications.Notification) => void
  ): () => void {
    const sub = Notifications.addNotificationReceivedListener(handler);
    return () => sub.remove();
  }

  /**
   * Subscribe to notification tap (user tapped the notification).
   * Returns an unsubscribe function.
   */
  onNotificationResponse(
    handler: (response: Notifications.NotificationResponse) => void
  ): () => void {
    const sub = Notifications.addNotificationResponseReceivedListener(handler);
    return () => sub.remove();
  }

  async getBadgeCount(): Promise<number> {
    return Notifications.getBadgeCountAsync();
  }

  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  }

  async clearBadge(): Promise<void> {
    await Notifications.setBadgeCountAsync(0);
  }

  async scheduleLocalNotification(
    title: string,
    body: string,
    seconds: number,
    data?: Record<string, unknown>
  ): Promise<string> {
    return Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: 'default' },
      trigger: { seconds },
    });
  }
}

export const notificationService = NotificationService.getInstance();
