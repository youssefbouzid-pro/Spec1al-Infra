import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsIP,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ServerStatus } from '../../common/enums/server-status.enum';

export class CreateServerDto {
  @ApiProperty({ example: 'web-prod-01' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: 'AWS' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  provider: string;

  @ApiProperty({ example: 'eu-west-1' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  region: string;

  @ApiProperty({ example: 4, description: 'Number of vCPUs' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4096)
  cpu: number;

  @ApiProperty({ example: 16, description: 'RAM in GB' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65536)
  ram: number;

  @ApiProperty({ example: 200, description: 'Disk storage in GB' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  storage: number;

  @ApiProperty({ example: '203.0.113.10', description: 'Main reachable IPv4/IPv6 address' })
  @IsIP()
  ip: string;

  @ApiPropertyOptional({ example: 'web-prod-01.spec1al.internal' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  hostname?: string;

  @ApiPropertyOptional({ example: '203.0.113.10' })
  @IsOptional()
  @IsIP()
  publicIp?: string;

  @ApiPropertyOptional({ example: '10.0.1.15' })
  @IsOptional()
  @IsIP()
  privateIp?: string;

  @ApiPropertyOptional({ example: 22, default: 22 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  sshPort?: number;

  @ApiProperty({ example: 1, description: 'Owning project id' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId: number;

  @ApiPropertyOptional({ enum: ServerStatus, default: ServerStatus.UNKNOWN })
  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;
}

export class UpdateServerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  provider?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  region?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4096)
  cpu?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65536)
  ram?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  storage?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIP()
  ip?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  hostname?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIP()
  publicIp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIP()
  privateIp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  sshPort?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId?: number;

  @ApiPropertyOptional({ enum: ServerStatus })
  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;
}
