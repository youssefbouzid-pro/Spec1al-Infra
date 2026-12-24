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
import { MonitoringService } from './monitoring.service';
import {
  MetricHistoryQueryDto,
  MetricRangeQueryDto,
} from './dto/monitoring-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('monitoring')
@ApiBearerAuth()
@SkipThrottle({ auth: true })
@Controller('monitoring')
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('servers/:serverId/latest')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get the latest metric for a server' })
  @ApiOkResponse({ description: 'Latest CPU/RAM/availability metric' })
  getLatest(@Param('serverId', ParseIntPipe) serverId: number) {
    return this.monitoringService.getLatest(serverId);
  }

  @Get('servers/:serverId/metrics')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'List server metrics filtered by date range' })
  @ApiOkResponse({ description: 'Paginated metric history' })
  getMetrics(
    @Param('serverId', ParseIntPipe) serverId: number,
    @Query() query: MetricRangeQueryDto,
  ) {
    return this.monitoringService.getMetrics(serverId, query);
  }

  @Get('servers/:serverId/history/cpu')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'CPU usage history for a server' })
  getCpuHistory(
    @Param('serverId', ParseIntPipe) serverId: number,
    @Query() query: MetricHistoryQueryDto,
  ) {
    return this.monitoringService.getHistory(serverId, 'cpu', query);
  }

  @Get('servers/:serverId/history/ram')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'RAM usage history for a server' })
  getRamHistory(
    @Param('serverId', ParseIntPipe) serverId: number,
    @Query() query: MetricHistoryQueryDto,
  ) {
    return this.monitoringService.getHistory(serverId, 'ram', query);
  }

  @Get('servers/:serverId/history/availability')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
  @ApiOperation({ summary: 'Availability history for a server' })
  getAvailabilityHistory(
    @Param('serverId', ParseIntPipe) serverId: number,
    @Query() query: MetricHistoryQueryDto,
  ) {
    return this.monitoringService.getHistory(serverId, 'availability', query);
  }

  @Post('servers/:serverId/collect')
  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Trigger a monitoring collection cycle for a server now (ADMIN, DEVOPS)',
  })
  @ApiOkResponse({ description: 'Generated metric and number of alerts created' })
  collectNow(@Param('serverId', ParseIntPipe) serverId: number) {
    return this.monitoringService.collectNow(serverId);
  }
}
