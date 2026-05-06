export type NotificationType =
  | 'new_booking'
  | 'booking_confirmed'
  | 'walk_started'
  | 'walk_completed'
  | 'walk_update'
  | 'payment_confirmed'
  | 'earning_confirmed';

export interface NotificationData {
  bookingId?: string;
  type: NotificationType;
  photoUrl?: string;
  [key: string]: unknown;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  data: NotificationData;
  receivedAt: string;
  read: boolean;
}
