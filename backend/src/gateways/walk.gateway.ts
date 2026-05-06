import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity';
import { WalksService } from '../modules/walks/walks.service';

interface GPSMessage {
  bookingId: string;
  latitude: number;
  longitude: number;
}

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/walk',
})
export class WalkGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WalkGateway.name);
  // Map of socketId → userId
  private connectedClients = new Map<string, string>();

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    @InjectRepository(User) private userRepo: Repository<User>,
    private walksService: WalksService
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ??
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('jwt.secret'),
      });

      const user = await this.userRepo.findOne({ where: { id: payload.sub } });
      if (!user) throw new Error('User not found');

      this.connectedClients.set(client.id, user.id);
      client.data.userId = user.id;
      client.data.role = user.role;

      this.logger.log(`Client connected: ${client.id} (user: ${user.id})`);
    } catch (err) {
      this.logger.warn(`Unauthorized socket connection: ${client.id}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.connectedClients.delete(client.id);
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  // Walker → Server: send GPS coordinates
  @SubscribeMessage('gps:update')
  async handleGPSUpdate(@ConnectedSocket() client: Socket, @MessageBody() msg: GPSMessage) {
    const { bookingId, latitude, longitude } = msg;

    // Persist GPS point to DB (async, non-blocking)
    this.walksService
      .appendGPSPoint(bookingId, latitude, longitude)
      .catch((e) => this.logger.error('GPS persist error', e));

    // Broadcast to the booking room so owner receives it
    this.server.to(`walk:${bookingId}`).emit(`gps:${bookingId}`, {
      bookingId,
      walkerId: client.data.userId,
      coordinates: { latitude, longitude },
      timestamp: new Date().toISOString(),
    });
  }

  // Owner → Server: subscribe to a walk's GPS stream
  @SubscribeMessage('walk:subscribe')
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() { bookingId }: { bookingId: string }
  ) {
    client.join(`walk:${bookingId}`);
    this.logger.log(`${client.id} subscribed to walk:${bookingId}`);
    return { event: 'subscribed', bookingId };
  }

  @SubscribeMessage('walk:unsubscribe')
  handleUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() { bookingId }: { bookingId: string }
  ) {
    client.leave(`walk:${bookingId}`);
    return { event: 'unsubscribed', bookingId };
  }

  // Called by WalksService to push walk updates to room
  broadcastWalkUpdate(bookingId: string, update: any) {
    this.server.to(`walk:${bookingId}`).emit(`update:${bookingId}`, update);
  }
}
