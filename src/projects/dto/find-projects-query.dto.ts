import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { SortablePaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class FindProjectsQueryDto extends SortablePaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by owning team id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  teamId?: number;
}
