import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsInt,
  IsDateString,
} from 'class-validator';

export class CreatePromocodeDto {
  @ApiProperty({ example: 'SUMMER25', description: 'Уникальный код промокода' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 25, description: 'Скидка в процентах (1–100)' })
  @IsNumber()
  @Min(1)
  @Max(100)
  discount: number;

  @ApiProperty({ example: 100, description: 'Максимальное количество активаций' })
  @IsInt()
  @Min(1)
  limit: number;

  @ApiProperty({
    example: '2026-12-31T23:59:59.000Z',
    description: 'Срок действия промокода (ISO 8601)',
  })
  @IsDateString()
  expiresAt: string;
}
