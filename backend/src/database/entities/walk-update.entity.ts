import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { WalkSession } from './walk-session.entity';

@Entity('walk_updates')
export class WalkUpdate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  sessionId: string;

  @ManyToOne(() => WalkSession, (s) => s.updates, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sessionId' })
  session: WalkSession;

  @Column({ type: 'text' })
  message: string;

  @Column({ nullable: true })
  photoUrl?: string;

  @Column({ type: 'jsonb', nullable: true })
  location?: { latitude: number; longitude: number };

  @CreateDateColumn()
  createdAt: Date;
}
