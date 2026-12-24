import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { EnvironmentType } from '../../common/enums/environment-type.enum';

export class CreateEnvironmentDto {
  @ApiProperty({ example: 'Production EU-West' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({
    enum: EnvironmentType,
    default: EnvironmentType.DEVELOPMENT,
  })
  @IsOptional()
  @IsEnum(EnvironmentType)
  type: EnvironmentType = EnvironmentType.DEVELOPMENT;

  @ApiProperty({ example: 1, description: 'Owning project id' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId: number;
}

export class UpdateEnvironmentDto {
  @ApiPropertyOptional({ example: 'Production EU-West' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ enum: EnvironmentType })
  @IsOptional()
  @IsEnum(EnvironmentType)
  type?: EnvironmentType;
}
