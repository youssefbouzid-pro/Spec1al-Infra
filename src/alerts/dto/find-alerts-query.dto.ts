import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';
import { SortablePaginationQueryDto } from '../../common/dto/pagination-query.dto';
import {
  AlertSeverity,
  AlertStatus,
} from '../../common/enums/alert.enum';

export class FindAlertsQueryDto extends SortablePaginationQueryDto {
  @ApiPropertyOptional({ enum: AlertStatus })
  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus;

  @ApiPropertyOptional({ enum: AlertSeverity })
  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @ApiPropertyOptional({ description: 'Filter by server id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;

  @ApiPropertyOptional({ description: 'Filter by alert rule id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  alertRuleId?: number;

  @ApiPropertyOptional({ description: 'ISO date lower bound on createdAt' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: 'ISO date upper bound on createdAt' })
  @IsOptional()
  @IsDateString()
  to?: string;
}
