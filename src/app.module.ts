import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.validation';
import { buildDataSourceOptions } from './database/typeorm.config';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TeamsModule } from './teams/teams.module';
import { ProjectsModule } from './projects/projects.module';
import { EnvironmentsModule } from './environments/environments.module';
import { ServersModule } from './servers/servers.module';
import { ApplicationsModule } from './applications/applications.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { AlertRulesModule } from './alert-rules/alert-rules.module';
import { AlertsModule } from './alerts/alerts.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService): TypeOrmModuleOptions => {
        const options = buildDataSourceOptions(configService) as TypeOrmModuleOptions;
        return {
          ...options,
          autoLoadEntities: true,
          retryAttempts: Number(configService.get('DB_RETRY_ATTEMPTS', '10')),
          retryDelay: Number(configService.get('DB_RETRY_DELAY_MS', '3000')),
        };
      },
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        throttlers: [
          {
            name: 'default',
            ttl:
              Number(configService.get('RATE_LIMIT_TTL_SECONDS', '60')) * 1000,
            limit: Number(configService.get('RATE_LIMIT_MAX', '300')),
          },
          {
            name: 'auth',
            ttl:
              Number(
                configService.get('AUTH_RATE_LIMIT_TTL_SECONDS', '60'),
              ) * 1000,
            limit: Number(configService.get('AUTH_RATE_LIMIT_MAX', '10')),
          },
        ],
      }),
    }),
    AuthModule,
    UsersModule,
    TeamsModule,
    ProjectsModule,
    EnvironmentsModule,
    ServersModule,
    ApplicationsModule,
    MonitoringModule,
    AlertRulesModule,
    AlertsModule,
    DashboardModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
