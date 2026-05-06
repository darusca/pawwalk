import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { User } from './entities/user.entity';
import { Dog } from './entities/dog.entity';
import { WalkBooking } from './entities/walk-booking.entity';
import { WalkSession } from './entities/walk-session.entity';
import { WalkUpdate } from './entities/walk-update.entity';
import { Payment } from './entities/payment.entity';

config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [User, Dog, WalkBooking, WalkSession, WalkUpdate, Payment],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});
