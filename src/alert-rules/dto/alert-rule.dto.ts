import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import {
  AlertSeverity,
  MetricType,
} from '../../common/enums/alert.enum';

export class CreateAlertRuleDto {
  @ApiProperty({ enum: MetricType, example: MetricType.CPU })
  @IsEnum(MetricType)
  metricType: MetricType;

  @ApiProperty({
    example: 90,
    minimum: 0,
    maximum: 100,
    description:
      'Percentage threshold for CPU/RAM. For AVAILABILITY the rule triggers whenever the server is down.',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  threshold: number;

  @ApiPropertyOptional({
    enum: AlertSeverity,
    default: AlertSeverity.HIGH,
  })
  @IsOptional()
  @IsEnum(AlertSeverity)
  severity: AlertSeverity = AlertSeverity.HIGH;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  enabled: boolean = true;

  @ApiProperty({ example: 1, description: 'Server id the rule applies to' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId: number;
}

export class UpdateAlertRuleDto {
  @ApiPropertyOptional({ enum: MetricType })
  @IsOptional()
  @IsEnum(MetricType)
  metricType?: MetricType;

  @ApiPropertyOptional({ example: 90 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  threshold?: number;

  @ApiPropertyOptional({ enum: AlertSeverity })
  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Server id the rule applies to' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;
}
