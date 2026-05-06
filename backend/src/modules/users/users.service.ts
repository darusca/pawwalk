import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async findNearbyWalkers(lat: number, lng: number, radiusKm: number) {
    // Uses PostGIS-style haversine via raw query for proximity search
    return this.userRepo.query(
      `
      SELECT u.*, 
        (6371 * acos(
          cos(radians($1)) * cos(radians(walker_lat)) *
          cos(radians(walker_lng) - radians($2)) +
          sin(radians($1)) * sin(radians(walker_lat))
        )) AS distance_km
      FROM users u
      WHERE u.role = 'walker'
        AND u.is_available = true
      HAVING distance_km <= $3
      ORDER BY distance_km ASC
      LIMIT 20
      `,
      [lat, lng, radiusKm]
    );
  }

  async getWalkerProfile(walkerId: string) {
    const walker = await this.userRepo.findOne({
      where: { id: walkerId },
      select: [
        'id',
        'name',
        'rating',
        'totalWalks',
        'hourlyRate',
        'bio',
        'avatarUrl',
        'isAvailable',
      ],
    });
    if (!walker) throw new NotFoundException('Walker not found');
    return walker;
  }

  async updateProfile(userId: string, dto: Partial<User>) {
    await this.userRepo.update(userId, dto);
    return this.userRepo.findOne({ where: { id: userId } });
  }

  async setAvailability(walkerId: string, isAvailable: boolean) {
    await this.userRepo.update(walkerId, { isAvailable });
  }
}
