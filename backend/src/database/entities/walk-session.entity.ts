import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { WalkBooking } from './walk-booking.entity';
import { WalkUpdate } from './walk-update.entity';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

@Entity('walk_sessions')
export class WalkSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  bookingId: string;

  @OneToOne(() => WalkBooking, (b) => b.session, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bookingId' })
  booking: WalkBooking;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamptz', nullable: true })
  endedAt?: Date;

  @Column({ type: 'jsonb', default: [] })
  route: GeoPoint[]; // Full GPS trail

  @Column({ type: 'decimal', precision: 8, scale: 4, default: 0 })
  distanceKm: number;

  @OneToMany(() => WalkUpdate, (u) => u.session, { cascade: true })
  updates: WalkUpdate[];

  @CreateDateColumn()
  createdAt: Date;
}
