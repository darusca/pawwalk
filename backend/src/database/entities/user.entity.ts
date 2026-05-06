import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  BeforeInsert,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import { WalkBooking } from './walk-booking.entity';
import { Dog } from './dog.entity';

export enum UserRole {
  OWNER = 'owner',
  WALKER = 'walker',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  name: string;

  @Column()
  @Exclude()
  password: string;

  @Column({ type: 'enum', enum: UserRole })
  role: UserRole;

  @Column({ nullable: true })
  phone?: string;

  @Column({ nullable: true })
  avatarUrl?: string;

  @Column({ nullable: true })
  bio?: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  hourlyRate?: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ default: 0 })
  totalWalks: number;

  @Column({ default: true })
  isAvailable: boolean;

  @Column({ nullable: true })
  stripeCustomerId?: string;

  @Column({ nullable: true })
  stripeAccountId?: string; // for walker payouts

  @Column({ nullable: true })
  expoPushToken?: string;

  @OneToMany(() => Dog, (dog) => dog.owner, { cascade: true })
  dogs: Dog[];

  @OneToMany(() => WalkBooking, (b) => b.owner)
  bookingsAsOwner: WalkBooking[];

  @OneToMany(() => WalkBooking, (b) => b.walker)
  bookingsAsWalker: WalkBooking[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @BeforeInsert()
  async hashPassword() {
    if (this.password) {
      this.password = await bcrypt.hash(this.password, 12);
    }
  }

  async comparePassword(plain: string): Promise<boolean> {
    return bcrypt.compare(plain, this.password);
  }
}
