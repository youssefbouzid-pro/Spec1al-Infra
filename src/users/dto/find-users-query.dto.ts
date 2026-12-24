import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { UserRole } from '../../common/enums/user-role.enum';
import { SortablePaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class FindUsersQueryDto extends SortablePaginationQueryDto {
  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
