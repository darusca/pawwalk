import { useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { notificationService } from '../services/notifications/notificationService';
import { useNotificationStore } from '../store/notificationStore';
import { NotificationData, NotificationType } from '../types/notification.types';

/**
 * Root-level hook — mount once in app/_layout.tsx.
 * Handles permission registration, foreground display,
 * and deep-link navigation on tap.
 */
export function useNotificationSetup() {
  const router = useRouter();
  const { addNotification, incrementBadge, clearBadge } = useNotificationStore();
  //const responseListener = useRef<ReturnType<typeof notificationService.onNotificationResponse>>();

  // Register push token on mount
  useEffect(() => {
    notificationService.registerForPushNotifications().catch(console.error);
  }, []);

  // Foreground notification received → store it
  useEffect(() => {
    const unsub = notificationService.onForegroundNotification((notification) => {
      const { title, body, data } = notification.request.content;
      addNotification({
        id: notification.request.identifier,
        title: title ?? '',
        body: body ?? '',
        data: (data ?? {}) as NotificationData,
        receivedAt: new Date().toISOString(),
        read: false,
      });
      incrementBadge();
    });
    return unsub;
  }, [addNotification, incrementBadge]);

  // Notification tapped → deep-link navigation
  useEffect(() => {
    const unsub = notificationService.onNotificationResponse((response) => {
      const data = response.notification.request.content.data as NotificationData;
      clearBadge();
      navigateFromNotification(data, router);
    });
    return unsub;
  }, [router, clearBadge]);

  // Handle notification that launched the app from killed state
  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const data = response.notification.request.content.data as NotificationData;
      navigateFromNotification(data, router);
    });
  }, [router]);
}

function navigateFromNotification(data: NotificationData, router: ReturnType<typeof useRouter>) {
  if (!data?.type) return;

  const routes: Partial<Record<NotificationType, () => void>> = {
    new_booking: () => router.push(`/(walker)/walks?bookingId=${data.bookingId}`),
    booking_confirmed: () => router.push(`/(owner)/book?bookingId=${data.bookingId}`),
    walk_started: () => router.push(`/(owner)/tracking?bookingId=${data.bookingId}`),
    walk_completed: () => router.push(`/(owner)/book?bookingId=${data.bookingId}`),
    walk_update: () => router.push(`/(owner)/tracking?bookingId=${data.bookingId}`),
    payment_confirmed: () => router.push('/(owner)/payments'),
    earning_confirmed: () => router.push('/(walker)/earnings'),
  };

  routes[data.type]?.();
}

/**
 * Use in any screen that needs notification badge count.
 */
export function useNotificationBadge() {
  const { badgeCount, clearBadge } = useNotificationStore();

  const clear = useCallback(async () => {
    await notificationService.clearBadge();
    clearBadge();
  }, [clearBadge]);

  return { badgeCount, clear };
}
