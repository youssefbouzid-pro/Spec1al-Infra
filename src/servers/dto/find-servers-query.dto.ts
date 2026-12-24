import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { SortablePaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ServerStatus } from '../../common/enums/server-status.enum';

export class FindServersQueryDto extends SortablePaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by project id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId?: number;

  @ApiPropertyOptional({ enum: ServerStatus })
  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;

  @ApiPropertyOptional({ example: 'AWS' })
  @IsOptional()
  @IsString()
  provider?: string;
}
