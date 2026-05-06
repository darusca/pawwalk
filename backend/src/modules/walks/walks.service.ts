import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { WalkBooking, WalkStatus } from '../../database/entities/walk-booking.entity';
import { WalkSession } from '../../database/entities/walk-session.entity';
import { WalkUpdate } from '../../database/entities/walk-update.entity';
import { User, UserRole } from '../../database/entities/user.entity';
import { Dog } from '../../database/entities/dog.entity';
import { BookWalkDto } from './dto/book-walk.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WalksService {
  constructor(
    @InjectRepository(WalkBooking) private bookingRepo: Repository<WalkBooking>,
    @InjectRepository(WalkSession) private sessionRepo: Repository<WalkSession>,
    @InjectRepository(WalkUpdate) private updateRepo: Repository<WalkUpdate>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Dog) private dogRepo: Repository<Dog>,
    private dataSource: DataSource,
    private notificationsService: NotificationsService,
    private config: ConfigService
  ) {}

  async bookWalk(ownerId: string, dto: BookWalkDto): Promise<WalkBooking> {
    const walker = await this.userRepo.findOne({
      where: { id: dto.walkerId, role: UserRole.WALKER },
    });
    if (!walker) throw new NotFoundException('Walker not found');

    const dogs = await this.dogRepo.findByIds(dto.dogIds);
    if (dogs.length !== dto.dogIds.length) {
      throw new BadRequestException('One or more dogs not found');
    }

    // Conflict check: walker already booked at this time
    const conflict = await this.bookingRepo
      .createQueryBuilder('b')
      .where('b.walkerId = :walkerId', { walkerId: dto.walkerId })
      .andWhere('b.status NOT IN (:...statuses)', {
        statuses: [WalkStatus.CANCELLED, WalkStatus.COMPLETED],
      })
      .andWhere(`b.scheduledAt BETWEEN :start AND :end`, {
        start: new Date(new Date(dto.scheduledAt).getTime() - 60 * 60000),
        end: new Date(new Date(dto.scheduledAt).getTime() + 60 * 60000),
      })
      .getOne();

    if (conflict) throw new BadRequestException('Walker already booked at this time');

    const durationHours = dto.durationMinutes / 60;
    const totalAmount = parseFloat((walker.hourlyRate! * durationHours).toFixed(2));
    const platformFeePercent = this.config.get<number>('stripe.platformFeePercent')!;
    const platformFee = parseFloat((totalAmount * platformFeePercent).toFixed(2));
    const walkerEarnings = parseFloat((totalAmount - platformFee).toFixed(2));

    const booking = this.bookingRepo.create({
      ownerId,
      walkerId: dto.walkerId,
      dogs,
      scheduledAt: new Date(dto.scheduledAt),
      durationMinutes: dto.durationMinutes,
      totalAmount,
      platformFee,
      walkerEarnings,
      status: WalkStatus.PENDING,
    });

    const saved = await this.bookingRepo.save(booking);

    // Notify walker
    await this.notificationsService.sendToUser(dto.walkerId, {
      title: '🐾 New Booking!',
      body: `You have a new walk request from ${walker.name}`,
      data: { bookingId: saved.id, type: 'new_booking' },
    });

    return saved;
  }

  async confirmBooking(bookingId: string, walkerId: string): Promise<WalkBooking> {
    const booking = await this.findBookingOrThrow(bookingId);
    if (booking.walkerId !== walkerId) throw new ForbiddenException();
    if (booking.status !== WalkStatus.PENDING) {
      throw new BadRequestException('Booking cannot be confirmed in current state');
    }
    booking.status = WalkStatus.CONFIRMED;
    const saved = await this.bookingRepo.save(booking);

    await this.notificationsService.sendToUser(booking.ownerId, {
      title: '✅ Booking Confirmed!',
      body: `Your walk on ${new Date(booking.scheduledAt).toLocaleDateString()} is confirmed.`,
      data: { bookingId, type: 'booking_confirmed' },
    });

    return saved;
  }

  async startWalk(bookingId: string, walkerId: string): Promise<WalkSession> {
    const booking = await this.findBookingOrThrow(bookingId);
    if (booking.walkerId !== walkerId) throw new ForbiddenException();
    if (booking.status !== WalkStatus.CONFIRMED) {
      throw new BadRequestException('Walk must be confirmed before starting');
    }

    booking.status = WalkStatus.IN_PROGRESS;
    await this.bookingRepo.save(booking);

    const session = this.sessionRepo.create({
      bookingId,
      startedAt: new Date(),
      route: [],
    });
    const saved = await this.sessionRepo.save(session);

    await this.notificationsService.sendToUser(booking.ownerId, {
      title: '🚶 Walk Started!',
      body: "Your dog's walk has begun. Track it live!",
      data: { bookingId, type: 'walk_started' },
    });

    return saved;
  }

  async endWalk(bookingId: string, walkerId: string): Promise<WalkSession> {
    const booking = await this.findBookingOrThrow(bookingId, ['session']);
    if (booking.walkerId !== walkerId) throw new ForbiddenException();
    if (booking.status !== WalkStatus.IN_PROGRESS) {
      throw new BadRequestException('Walk is not in progress');
    }

    booking.status = WalkStatus.COMPLETED;
    await this.bookingRepo.save(booking);

    const session = booking.session;
    session.endedAt = new Date();
    const saved = await this.sessionRepo.save(session);

    // Update walker stats
    await this.userRepo.increment({ id: walkerId }, 'totalWalks', 1);

    await this.notificationsService.sendToUser(booking.ownerId, {
      title: '🏁 Walk Complete!',
      body: `${session.distanceKm}km walked. Leave a review!`,
      data: { bookingId, type: 'walk_completed' },
    });

    return saved;
  }

  async appendGPSPoint(bookingId: string, lat: number, lng: number): Promise<void> {
    // Efficient JSONB append via raw query — avoids loading full route array
    await this.sessionRepo.query(
      `UPDATE walk_sessions
       SET route = route || $1::jsonb,
           distance_km = distance_km + (
             CASE WHEN jsonb_array_length(route) > 0 THEN
               6371 * acos(
                 cos(radians($2)) * cos(radians((route->-1->>'latitude')::float)) *
                 cos(radians((route->-1->>'longitude')::float) - radians($3)) +
                 sin(radians($2)) * sin(radians((route->-1->>'latitude')::float))
               )
             ELSE 0 END
           )
       WHERE booking_id = $4`,
      [JSON.stringify([{ latitude: lat, longitude: lng }]), lat, lng, bookingId]
    );
  }

  async postUpdate(
    bookingId: string,
    walkerId: string,
    message: string,
    photoUrl?: string,
    location?: { latitude: number; longitude: number }
  ): Promise<WalkUpdate> {
    const booking = await this.findBookingOrThrow(bookingId, ['session']);
    if (booking.walkerId !== walkerId) throw new ForbiddenException();

    const update = this.updateRepo.create({
      sessionId: booking.session.id,
      message,
      photoUrl,
      location,
    });
    const saved = await this.updateRepo.save(update);

    await this.notificationsService.sendToUser(booking.ownerId, {
      title: '📸 Walk Update!',
      body: message,
      data: { bookingId, type: 'walk_update', photoUrl },
    });

    return saved;
  }

  async getSession(bookingId: string, userId: string): Promise<WalkSession> {
    const booking = await this.findBookingOrThrow(bookingId, ['session', 'session.updates']);
    if (booking.ownerId !== userId && booking.walkerId !== userId) {
      throw new ForbiddenException();
    }
    return booking.session;
  }

  async getMyBookings(userId: string, role: UserRole, page: number) {
    const where = role === UserRole.OWNER ? { ownerId: userId } : { walkerId: userId };
    const [data, total] = await this.bookingRepo.findAndCount({
      where,
      relations: ['walker', 'dogs', 'session'],
      order: { scheduledAt: 'DESC' },
      take: 20,
      skip: (page - 1) * 20,
    });
    return { data, total, page, limit: 20 };
  }

  private async findBookingOrThrow(
    bookingId: string,
    relations: string[] = []
  ): Promise<WalkBooking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId },
      relations,
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }
}
