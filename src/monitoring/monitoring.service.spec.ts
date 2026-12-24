import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SchedulerRegistry } from '@nestjs/schedule';
import { BadRequestException } from '@nestjs/common';
import { Not } from 'typeorm';
import { MonitoringService } from './monitoring.service';
import { Server } from '../servers/entities/server.entity';
import { Metric } from './entities/metric.entity';
import { AlertsService } from '../alerts/alerts.service';
import { MONITORING_PROVIDER } from './interfaces/monitoring-provider.interface';
import {
  ConnectionStatus,
  ServerStatus,
} from '../common/enums/server-status.enum';

describe('MonitoringService', () => {
  let service: MonitoringService;

  const serversRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };
  const metricsRepository = {
    create: jest.fn((data) => ({ ...data })),
    save: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const alertsService = { evaluateMetric: jest.fn() };
  const provider = { name: 'simulated', collect: jest.fn() };
  const schedulerRegistry = {
    addInterval: jest.fn(),
    deleteInterval: jest.fn(),
    getIntervals: jest.fn(),
  };
  const configService = {
    get: jest.fn((_key: string, fallback?: string) => fallback),
  };

  const makeServer = (overrides: Partial<Server> = {}): Server =>
    ({
      id: 1,
      name: 'web-prod-01',
      cpu: 4,
      ram: 16,
      status: ServerStatus.UNKNOWN,
      connectionStatus: ConnectionStatus.UNKNOWN,
      lastSeenAt: null,
      ...overrides,
    }) as Server;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MonitoringService,
        { provide: ConfigService, useValue: configService },
        { provide: getRepositoryToken(Server), useValue: serversRepository },
        { provide: getRepositoryToken(Metric), useValue: metricsRepository },
        { provide: AlertsService, useValue: alertsService },
        { provide: MONITORING_PROVIDER, useValue: provider },
        { provide: SchedulerRegistry, useValue: schedulerRegistry },
      ],
    }).compile();

    service = module.get<MonitoringService>(MonitoringService);
    jest.clearAllMocks();
    configService.get.mockImplementation(
      (_key: string, fallback?: string) => fallback,
    );
    metricsRepository.save.mockImplementation(async (entity) => ({
      id: 1,
      ...entity,
    }));
    alertsService.evaluateMetric.mockResolvedValue([]);
    schedulerRegistry.getIntervals.mockReturnValue([]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('processSample', () => {
    it('stores the metric, marks the server ONLINE and evaluates alerts', async () => {
      const server = makeServer();
      const timestamp = new Date('2026-12-24T12:00:00Z');
      const sample = {
        cpuUsage: 95.555,
        ramUsage: 80.004,
        isUp: true,
        timestamp,
      };

      const result = await service.processSample(server, sample);

      expect(metricsRepository.create).toHaveBeenCalledWith({
        serverId: 1,
        cpuUsage: 95.56,
        ramUsage: 80,
        isUp: true,
        timestamp,
      });
      expect(serversRepository.update).toHaveBeenCalledWith(
        { id: 1 },
        {
          lastSeenAt: timestamp,
          connectionStatus: ConnectionStatus.CONNECTED,
          status: ServerStatus.ONLINE,
        },
      );
      expect(alertsService.evaluateMetric).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, status: ServerStatus.ONLINE }),
        expect.objectContaining({ cpuUsage: 95.56 }),
      );
      expect(result.metric.cpuUsage).toBe(95.56);
      expect(result.alertsCreated).toBe(0);
    });

    it('marks the server OFFLINE and reports created alerts when down', async () => {
      const server = makeServer();
      alertsService.evaluateMetric.mockResolvedValue([{ id: 1 }, { id: 2 }]);

      const result = await service.processSample(server, {
        cpuUsage: 10,
        ramUsage: 20,
        isUp: false,
      });

      expect(serversRepository.update).toHaveBeenCalledWith(
        { id: 1 },
        expect.objectContaining({
          connectionStatus: ConnectionStatus.DISCONNECTED,
          status: ServerStatus.OFFLINE,
        }),
      );
      expect(result.alertsCreated).toBe(2);
    });

    it('clamps out-of-range values into 0..100', async () => {
      await service.processSample(makeServer(), {
        cpuUsage: 150,
        ramUsage: -5,
        isUp: true,
      });
      expect(metricsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ cpuUsage: 100, ramUsage: 0 }),
      );
    });
  });

  describe('runScheduledCollection', () => {
    it('skips MAINTENANCE servers and processes the rest', async () => {
      const activeServer = makeServer({ id: 1 });
      serversRepository.find.mockResolvedValue([activeServer]);
      provider.collect.mockResolvedValue({
        cpuUsage: 42,
        ramUsage: 55,
        isUp: true,
      });

      await service.runScheduledCollection();

      expect(serversRepository.find).toHaveBeenCalledWith({
        where: { status: Not(ServerStatus.MAINTENANCE) },
      });
      expect(provider.collect).toHaveBeenCalledTimes(1);
      expect(metricsRepository.save).toHaveBeenCalledTimes(1);
    });

    it('continues with other servers when one collection fails', async () => {
      const serverA = makeServer({ id: 1 });
      const serverB = makeServer({ id: 2 });
      serversRepository.find.mockResolvedValue([serverA, serverB]);
      provider.collect
        .mockRejectedValueOnce(new Error('collector failure'))
        .mockResolvedValueOnce({ cpuUsage: 20, ramUsage: 30, isUp: true });

      await service.runScheduledCollection();

      expect(provider.collect).toHaveBeenCalledTimes(2);
      expect(metricsRepository.save).toHaveBeenCalledTimes(1);
    });

    it('does not run overlapping cycles', async () => {
      let resolveFind: (servers: Server[]) => void = () => undefined;
      serversRepository.find.mockReturnValue(
        new Promise<Server[]>((resolve) => {
          resolveFind = resolve;
        }),
      );

      const first = service.runScheduledCollection();
      const second = service.runScheduledCollection();
      resolveFind([]);
      await Promise.all([first, second]);

      expect(serversRepository.find).toHaveBeenCalledTimes(1);
    });
  });

  describe('collectNow', () => {
    it('rejects manual collection for servers in MAINTENANCE', async () => {
      serversRepository.findOne.mockResolvedValue(
        makeServer({ status: ServerStatus.MAINTENANCE }),
      );
      await expect(service.collectNow(1)).rejects.toThrow(BadRequestException);
      expect(provider.collect).not.toHaveBeenCalled();
    });

    it('collects and processes a sample on demand', async () => {
      serversRepository.findOne.mockResolvedValue(makeServer());
      provider.collect.mockResolvedValue({
        cpuUsage: 33,
        ramUsage: 44,
        isUp: true,
      });

      const result = await service.collectNow(1);
      expect(provider.collect).toHaveBeenCalledTimes(1);
      expect(result.metric.cpuUsage).toBe(33);
    });

    it('throws NotFoundException for unknown servers', async () => {
      serversRepository.findOne.mockResolvedValue(null);
      await expect(service.collectNow(404)).rejects.toThrow('Server #404 not found');
    });
  });

  describe('scheduler lifecycle', () => {
    it('registers the configured interval on bootstrap and removes it on shutdown', () => {
      jest.useFakeTimers();
      configService.get.mockImplementation((key: string, fallback?: string) => {
        if (key === 'MONITORING_ENABLED') return 'true';
        if (key === 'MONITORING_INTERVAL_SECONDS') return '60';
        return fallback;
      });
      schedulerRegistry.getIntervals.mockReturnValue(['server-monitoring']);

      service.onApplicationBootstrap();
      expect(schedulerRegistry.addInterval).toHaveBeenCalledWith(
        'server-monitoring',
        expect.anything(),
      );

      service.onApplicationShutdown();
      expect(schedulerRegistry.deleteInterval).toHaveBeenCalledWith(
        'server-monitoring',
      );
    });

    it('does not schedule when monitoring is disabled', () => {
      configService.get.mockImplementation((key: string, fallback?: string) =>
        key === 'MONITORING_ENABLED' ? 'false' : fallback,
      );
      service.onApplicationBootstrap();
      expect(schedulerRegistry.addInterval).not.toHaveBeenCalled();
    });
  });
});
