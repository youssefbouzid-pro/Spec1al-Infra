import { Injectable } from '@nestjs/common';
import { Server } from '../../servers/entities/server.entity';
import {
  MetricSample,
  MonitoringProvider,
} from '../interfaces/monitoring-provider.interface';

/**
 * Generates realistic pseudo-random metrics for the academic MVP.
 * No network connection to the registered server is attempted.
 */
@Injectable()
export class SimulatedMonitoringProvider implements MonitoringProvider {
  readonly name = 'simulated';

  async collect(server: Server): Promise<MetricSample> {
    const cpuSpike = Math.random() < 0.08;
    const ramSpike = Math.random() < 0.06;
    const isUp = Math.random() >= 0.04;

    let cpuUsage = cpuSpike
      ? 85 + Math.random() * 14.9
      : 15 + Math.random() * 50;
    let ramUsage = ramSpike
      ? 82 + Math.random() * 17.5
      : 35 + Math.random() * 40;

    // Smaller servers tend to be more loaded by the same workload.
    if (server.cpu <= 2 && !cpuSpike) {
      cpuUsage = Math.min(100, cpuUsage + 8);
    }
    if (server.ram <= 4 && !ramSpike) {
      ramUsage = Math.min(100, ramUsage + 6);
    }

    return {
      cpuUsage: this.round(clamp(cpuUsage, 0, 100)),
      ramUsage: this.round(clamp(ramUsage, 0, 100)),
      isUp,
      timestamp: new Date(),
    };
  }

  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
