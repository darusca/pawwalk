export enum UserRole {
  OWNER = 'owner',
  WALKER = 'walker',
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
  phone?: string;
  createdAt: string;
}

export interface Walker extends User {
  rating: number;
  totalWalks: number;
  hourlyRate: number;
  bio: string;
  isAvailable: boolean;
  location?: Coordinates;
}

export interface Dog {
  id: string;
  ownerId: string;
  name: string;
  breed: string;
  age: number;
  weight: number;
  notes?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}
