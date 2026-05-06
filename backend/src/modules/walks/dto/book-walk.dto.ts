import { IsArray, IsDateString, IsInt, IsUUID, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BookWalkDto {
  @ApiProperty()
  @IsUUID()
  walkerId: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  dogIds: string[];

  @ApiProperty()
  @IsDateString()
  scheduledAt: string;

  @ApiProperty()
  @IsInt()
  @Min(30)
  @Max(180)
  durationMinutes: number;
}
