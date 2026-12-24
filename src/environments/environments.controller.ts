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
import { EnvironmentsService } from './environments.service';
import {
  CreateEnvironmentDto,
  UpdateEnvironmentDto,
} from './dto/environment.dto';
import { FindEnvironmentsQueryDto } from './dto/find-environments-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('environments')
@ApiBearerAuth()
@SkipThrottle({ auth: true })
@Controller('environments')
export class EnvironmentsController {
  constructor(private readonly environmentsService: EnvironmentsService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create an environment inside a project (ADMIN)' })
  @ApiCreatedResponse({ description: 'Environment created' })
  create(@Body() dto: CreateEnvironmentDto) {
    return this.environmentsService.create(dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'List environments with project/type filters' })
  @ApiOkResponse({ description: 'Paginated list of environments' })
  findAll(@Query() query: FindEnvironmentsQueryDto) {
    return this.environmentsService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get an environment by id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.environmentsService.findById(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update an environment (ADMIN)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEnvironmentDto,
  ) {
    return this.environmentsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an environment (ADMIN)' })
  @ApiNoContentResponse({ description: 'Environment deleted' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.environmentsService.remove(id);
  }
}
