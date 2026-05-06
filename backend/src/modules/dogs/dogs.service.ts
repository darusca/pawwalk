import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Dog } from '../../database/entities/dog.entity';

export class CreateDogDto {
  name: string;
  breed: string;
  age: number;
  weight: number;
  notes?: string;
}

@Injectable()
export class DogsService {
  constructor(@InjectRepository(Dog) private dogRepo: Repository<Dog>) {}

  async create(ownerId: string, dto: CreateDogDto): Promise<Dog> {
    const dog = this.dogRepo.create({ ...dto, ownerId });
    return this.dogRepo.save(dog);
  }

  async findByOwner(ownerId: string): Promise<Dog[]> {
    return this.dogRepo.find({ where: { ownerId } });
  }

  async update(id: string, ownerId: string, dto: Partial<CreateDogDto>): Promise<Dog> {
    const dog = await this.dogRepo.findOne({ where: { id } });
    if (!dog) throw new NotFoundException('Dog not found');
    if (dog.ownerId !== ownerId) throw new ForbiddenException();
    Object.assign(dog, dto);
    return this.dogRepo.save(dog);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const dog = await this.dogRepo.findOne({ where: { id } });
    if (!dog) throw new NotFoundException();
    if (dog.ownerId !== ownerId) throw new ForbiddenException();
    await this.dogRepo.remove(dog);
  }
}
