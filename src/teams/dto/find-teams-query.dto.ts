import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { SortablePaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class FindTeamsQueryDto extends SortablePaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter teams that contain a given member' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  memberId?: number;
}
