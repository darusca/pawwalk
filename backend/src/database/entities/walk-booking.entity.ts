import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  ManyToMany,
  OneToOne,
  OneToMany,
  JoinColumn,
  JoinTable,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Dog } from './dog.entity';
import { WalkSession } from './walk-session.entity';
import { Payment } from './payment.entity';

export enum WalkStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

@Entity('walk_bookings')
export class WalkBooking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  ownerId: string;

  @Column()
  walkerId: string;

  @ManyToOne(() => User, (u) => u.bookingsAsOwner)
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @ManyToOne(() => User, (u) => u.bookingsAsWalker)
  @JoinColumn({ name: 'walkerId' })
  walker: User;

  @ManyToMany(() => Dog, (d) => d.bookings, { cascade: true })
  @JoinTable({ name: 'booking_dogs' })
  dogs: Dog[];

  @Column({ type: 'enum', enum: WalkStatus, default: WalkStatus.PENDING })
  status: WalkStatus;

  @Column({ type: 'timestamptz' })
  scheduledAt: Date;

  @Column({ type: 'int' })
  durationMinutes: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  platformFee: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  walkerEarnings: number;

  @OneToOne(() => WalkSession, (s) => s.booking, { cascade: true })
  session: WalkSession;

  @OneToOne(() => Payment, (p) => p.booking, { cascade: true })
  payment: Payment;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
