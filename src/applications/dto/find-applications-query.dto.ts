import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { SortablePaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ApplicationStatus } from '../../common/enums/application-status.enum';

export class FindApplicationsQueryDto extends SortablePaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by server id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;

  @ApiPropertyOptional({ description: 'Filter by environment id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  environmentId?: number;

  @ApiPropertyOptional({ enum: ApplicationStatus })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;
}
