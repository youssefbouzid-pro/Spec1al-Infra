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
import { AlertRulesService } from './alert-rules.service';
import {
  CreateAlertRuleDto,
  UpdateAlertRuleDto,
} from './dto/alert-rule.dto';
import { FindAlertRulesQueryDto } from './dto/find-alert-rules-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('alert-rules')
@ApiBearerAuth()
@SkipThrottle({ auth: true })
@Controller('alert-rules')
export class AlertRulesController {
  constructor(private readonly alertRulesService: AlertRulesService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @ApiOperation({ summary: 'Create an alert rule for a server (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ description: 'Alert rule created' })
  create(@Body() dto: CreateAlertRuleDto) {
    return this.alertRulesService.create(dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'List alert rules with filters and pagination' })
  @ApiOkResponse({ description: 'Paginated list of alert rules' })
  findAll(@Query() query: FindAlertRulesQueryDto) {
    return this.alertRulesService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get an alert rule by id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.alertRulesService.findById(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @ApiOperation({ summary: 'Update an alert rule (ADMIN, DEVOPS)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAlertRuleDto,
  ) {
    return this.alertRulesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an alert rule (ADMIN, DEVOPS)' })
  @ApiNoContentResponse({ description: 'Alert rule deleted' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.alertRulesService.remove(id);
  }
}
