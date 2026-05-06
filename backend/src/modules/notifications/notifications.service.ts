import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Expo, ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { User } from '../../database/entities/user.entity';

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
}

@Injectable()
export class NotificationsService {
  private expo = new Expo();
  private readonly logger = new Logger(NotificationsService.name);

  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async sendToUser(userId: string, payload: PushPayload): Promise<void> {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      select: ['expoPushToken'],
    });

    if (!user?.expoPushToken) return;
    if (!Expo.isExpoPushToken(user.expoPushToken)) {
      this.logger.warn(`Invalid push token for user ${userId}`);
      return;
    }

    const message: ExpoPushMessage = {
      to: user.expoPushToken,
      sound: 'default',
      title: payload.title,
      body: payload.body,
      data: payload.data ?? {},
    };

    try {
      const chunks = this.expo.chunkPushNotifications([message]);
      for (const chunk of chunks) {
        const tickets = await this.expo.sendPushNotificationsAsync(chunk);
        this.handleTickets(userId, tickets);
      }
    } catch (error) {
      this.logger.error(`Push notification failed for user ${userId}`, error);
    }
  }

  async sendToMany(userIds: string[], payload: PushPayload): Promise<void> {
    await Promise.allSettled(userIds.map((id) => this.sendToUser(id, payload)));
  }

  private handleTickets(userId: string, tickets: ExpoPushTicket[]) {
    for (const ticket of tickets) {
      if (ticket.status === 'error') {
        this.logger.error(`Push error for user ${userId}: ${ticket.message}`);
        if (ticket.details?.error === 'DeviceNotRegistered') {
          // Token is invalid — clean it up
          this.userRepo.update({ id: userId }, { expoPushToken: undefined });
        }
      }
    }
  }
}
