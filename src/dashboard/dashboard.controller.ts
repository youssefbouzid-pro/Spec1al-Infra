import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { DashboardService } from './dashboard.service';
import { DashboardTrendsQueryDto } from './dto/dashboard-trends-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('dashboard')
@ApiBearerAuth()
@SkipThrottle({ auth: true })
@Roles(UserRole.ADMIN, UserRole.DEVOPS, UserRole.VIEWER)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Aggregated infrastructure dashboard summary' })
  @ApiOkResponse({ description: 'Counts, averages, recent incidents and 24h trends' })
  getSummary() {
    return this.dashboardService.getSummary();
  }

  @Get('trends')
  @ApiOperation({ summary: 'Aggregated CPU/RAM/uptime monitoring trends' })
  @ApiOkResponse({ description: 'Time-bucketed metrics' })
  getTrends(@Query() query: DashboardTrendsQueryDto) {
    return this.dashboardService.getTrends(query);
  }
}
