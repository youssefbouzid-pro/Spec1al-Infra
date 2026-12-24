import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ServersService } from './servers.service';
import { CreateServerDto, UpdateServerDto } from './dto/server.dto';
import { FindServersQueryDto } from './dto/find-servers-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('servers')
@ApiBearerAuth()
@SkipThrottle({ auth: true })
@Controller('servers')
export class ServersController {
  constructor(private readonly serversService: ServersService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @ApiOperation({ summary: 'Register a server (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ description: 'Server registered' })
  create(@Body() dto: CreateServerDto) {
    return this.serversService.create(dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'List servers with filters, search and pagination' })
  @ApiOkResponse({ description: 'Paginated list of servers' })
  findAll(@Query() query: FindServersQueryDto) {
    return this.serversService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get server details' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.serversService.findById(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @ApiOperation({ summary: 'Update server metadata (ADMIN, DEVOPS)' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateServerDto) {
    return this.serversService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a server without applications (ADMIN, DEVOPS)' })
  @ApiNoContentResponse({ description: 'Server deleted' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.serversService.remove(id);
  }
}
