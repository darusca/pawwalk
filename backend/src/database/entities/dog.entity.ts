import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  ManyToMany,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { WalkBooking } from './walk-booking.entity';

@Entity('dogs')
export class Dog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  ownerId: string;

  @ManyToOne(() => User, (u) => u.dogs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @Column()
  name: string;

  @Column()
  breed: string;

  @Column({ type: 'int' })
  age: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  weight: number;

  @Column({ nullable: true })
  notes?: string;

  @Column({ nullable: true })
  imageUrl?: string;

  @ManyToMany(() => WalkBooking, (b) => b.dogs)
  bookings: WalkBooking[];

  @CreateDateColumn()
  createdAt: Date;
}
