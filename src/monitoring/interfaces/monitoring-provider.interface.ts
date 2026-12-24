import { Server } from '../../servers/entities/server.entity';

export const MONITORING_PROVIDER = Symbol('MONITORING_PROVIDER');

export interface MetricSample {
  cpuUsage: number;
  ramUsage: number;
  isUp: boolean;
  timestamp?: Date;
}

/**
 * Abstraction over metric collection.
 *
 * The MVP uses SimulatedMonitoringProvider. A future AgentMonitoringProvider
 * (or a provider that reads from a queue/database fed by agents) can implement
 * this interface without changing the processing and alerting pipeline.
 */
export interface MonitoringProvider {
  readonly name: string;
  collect(server: Server): Promise<MetricSample>;
}
