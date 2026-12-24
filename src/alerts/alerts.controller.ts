import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { AlertsService } from './alerts.service';
import { FindAlertsQueryDto } from './dto/find-alerts-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('alerts')
@ApiBearerAuth()
@SkipThrottle({ auth: true })
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'List alerts with status/severity/server/date filters' })
  @ApiOkResponse({ description: 'Paginated list of alerts' })
  findAll(@Query() query: FindAlertsQueryDto) {
    return this.alertsService.findAll(query);
  }

  @Get('history')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({
    summary: 'View incident history (defaults to RESOLVED alerts)',
  })
  @ApiOkResponse({ description: 'Paginated incident history' })
  findHistory(@Query() query: FindAlertsQueryDto) {
    return this.alertsService.findHistory(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get an alert by id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.findById(id);
  }

  @Post(':id/acknowledge')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Acknowledge an active alert (ADMIN, DEVOPS)' })
  acknowledge(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.acknowledge(id);
  }

  @Post(':id/resolve')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resolve an alert and close the incident (ADMIN, DEVOPS)' })
  resolve(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.resolve(id);
  }
}
