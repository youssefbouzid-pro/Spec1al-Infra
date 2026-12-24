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
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { TeamsService } from './teams.service';
import { CreateTeamDto, UpdateTeamDto } from './dto/team.dto';
import { FindTeamsQueryDto } from './dto/find-teams-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('teams')
@ApiBearerAuth()
@SkipThrottle({ auth: true })
@Controller('teams')
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a team (ADMIN)' })
  @ApiCreatedResponse({ description: 'Team created' })
  create(@Body() dto: CreateTeamDto) {
    return this.teamsService.create(dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'List teams with pagination, search and sorting' })
  @ApiOkResponse({ description: 'Paginated list of teams' })
  findAll(@Query() query: FindTeamsQueryDto) {
    return this.teamsService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get a team with its members and projects' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.teamsService.findById(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a team (ADMIN)' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTeamDto) {
    return this.teamsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a team without projects (ADMIN)' })
  @ApiNoContentResponse({ description: 'Team deleted' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.teamsService.remove(id);
  }

  @Post(':id/members/:userId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Add a user to a team (ADMIN)' })
  @ApiParam({ name: 'id', description: 'Team id' })
  @ApiParam({ name: 'userId', description: 'User id' })
  addMember(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.teamsService.addMember(id, userId);
  }

  @Delete(':id/members/:userId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Remove a user from a team (ADMIN)' })
  removeMember(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.teamsService.removeMember(id, userId);
  }
}
