import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class DashboardTrendsQueryDto {
  @ApiPropertyOptional({
    description: 'Look-back window in hours',
    default: 24,
    minimum: 1,
    maximum: 720,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(720)
  hours: number = 24;

  @ApiPropertyOptional({
    description: 'Aggregation bucket size in minutes',
    default: 60,
    minimum: 1,
    maximum: 1440,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1440)
  bucketMinutes: number = 60;
}
