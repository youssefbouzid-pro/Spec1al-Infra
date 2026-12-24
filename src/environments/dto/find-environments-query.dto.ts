import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { SortablePaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { EnvironmentType } from '../../common/enums/environment-type.enum';

export class FindEnvironmentsQueryDto extends SortablePaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by project id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId?: number;

  @ApiPropertyOptional({ enum: EnvironmentType })
  @IsOptional()
  @IsEnum(EnvironmentType)
  type?: EnvironmentType;
}
