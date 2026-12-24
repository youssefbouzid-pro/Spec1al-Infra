import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from './entities/alert-rule.entity';
import { ServersModule } from '../servers/servers.module';
import { AlertRulesService } from './alert-rules.service';
import { AlertRulesController } from './alert-rules.controller';

@Module({
  imports: [TypeOrmModule.forFeature([AlertRule]), ServersModule],
  controllers: [AlertRulesController],
  providers: [AlertRulesService],
  exports: [AlertRulesService],
})
export class AlertRulesModule {}
