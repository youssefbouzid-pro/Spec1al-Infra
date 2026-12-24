import { Injectable, NotImplementedException } from '@nestjs/common';
import { Server } from '../../servers/entities/server.entity';
import {
  MetricSample,
  MonitoringProvider,
} from '../interfaces/monitoring-provider.interface';

/**
 * Extension point for real infrastructure monitoring.
 *
 * Intended design for a later iteration:
 *  - A lightweight agent runs on each Linux VPS/VM and authenticates with a
 *    per-server token bound to the server's agentIdentifier.
 *  - The agent periodically posts CPU/RAM/disk/availability metrics to the
 *    secured ingest endpoint.
 *  - The ingest endpoint validates the token and feeds the sample into
 *    MonitoringService.processSample(), reusing storage and alerting.
 *
 * Pull-based collection from this provider is intentionally not implemented
 * in the academic MVP (no SSH remote execution or provisioning).
 */
@Injectable()
export class AgentMonitoringProvider implements MonitoringProvider {
  readonly name = 'agent';

  collect(_server: Server): Promise<MetricSample> {
    throw new NotImplementedException(
      'AgentMonitoringProvider is not enabled yet. Use MONITORING_PROVIDER=simulated for the MVP or implement the agent ingestion pipeline.',
    );
  }
}
