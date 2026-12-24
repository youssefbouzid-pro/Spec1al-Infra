import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { Alert } from './entities/alert.entity';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import {
  AlertSeverity,
  AlertStatus,
  MetricType,
} from '../common/enums/alert.enum';
import { Metric } from '../monitoring/entities/metric.entity';
import { Server } from '../servers/entities/server.entity';

describe('AlertsService', () => {
  let service: AlertsService;

  const alertsRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const alertRulesRepository = {
    find: jest.fn(),
  };

  const server = {
    id: 1,
    name: 'web-prod-01',
  } as Server;

  const metric = (overrides: Partial<Metric> = {}): Metric =>
    ({
      id: 1,
      cpuUsage: 95,
      ramUsage: 50,
      isUp: true,
      ...overrides,
    }) as Metric;

  const rule = (overrides: Partial<AlertRule> = {}): AlertRule =>
    ({
      id: 1,
      serverId: 1,
      metricType: MetricType.CPU,
      threshold: 90,
      severity: AlertSeverity.CRITICAL,
      enabled: true,
      ...overrides,
    }) as AlertRule;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertsService,
        { provide: getRepositoryToken(Alert), useValue: alertsRepository },
        { provide: getRepositoryToken(AlertRule), useValue: alertRulesRepository },
      ],
    }).compile();

    service = module.get<AlertsService>(AlertsService);
    jest.clearAllMocks();
    alertsRepository.create.mockImplementation((data) => ({ id: 100, ...data }));
    alertsRepository.save.mockImplementation(async (entity) => entity);
  });

  describe('evaluateMetric', () => {
    it('creates an alert when CPU exceeds the threshold', async () => {
      alertRulesRepository.find.mockResolvedValue([rule()]);
      alertsRepository.findOne.mockResolvedValue(null);

      const created = await service.evaluateMetric(server, metric());

      expect(created).toHaveLength(1);
      expect(alertsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          alertRuleId: 1,
          severity: AlertSeverity.CRITICAL,
          status: AlertStatus.ACTIVE,
        }),
      );
      expect(created[0].message).toContain('95.00%');
      expect(created[0].message).toContain('90%');
    });

    it('does not create an alert when usage is below the threshold', async () => {
      alertRulesRepository.find.mockResolvedValue([rule()]);
      const created = await service.evaluateMetric(
        server,
        metric({ cpuUsage: 40 }),
      );
      expect(created).toHaveLength(0);
      expect(alertsRepository.save).not.toHaveBeenCalled();
    });

    it('prevents duplicate ACTIVE alerts for the same ongoing incident', async () => {
      alertRulesRepository.find.mockResolvedValue([rule()]);
      alertsRepository.findOne.mockResolvedValue({
        id: 55,
        alertRuleId: 1,
        status: AlertStatus.ACTIVE,
      });

      const created = await service.evaluateMetric(server, metric());
      expect(created).toHaveLength(0);
      expect(alertsRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ alertRuleId: 1 }),
        }),
      );
      expect(alertsRepository.save).not.toHaveBeenCalled();
    });

    it('treats an ACKNOWLEDGED alert as still open and avoids duplicates', async () => {
      alertRulesRepository.find.mockResolvedValue([rule()]);
      alertsRepository.findOne.mockResolvedValue({
        id: 56,
        alertRuleId: 1,
        status: AlertStatus.ACKNOWLEDGED,
      });
      const created = await service.evaluateMetric(server, metric());
      expect(created).toHaveLength(0);
    });

    it('creates an availability alert when a server is down', async () => {
      alertRulesRepository.find.mockResolvedValue([
        rule({ metricType: MetricType.AVAILABILITY, threshold: 0 }),
      ]);
      alertsRepository.findOne.mockResolvedValue(null);

      const created = await service.evaluateMetric(
        server,
        metric({ isUp: false }),
      );

      expect(created).toHaveLength(1);
      expect(created[0].message).toContain('unavailable');
    });

    it('does not create an availability alert when the server is up', async () => {
      alertRulesRepository.find.mockResolvedValue([
        rule({ metricType: MetricType.AVAILABILITY, threshold: 0 }),
      ]);
      const created = await service.evaluateMetric(server, metric({ isUp: true }));
      expect(created).toHaveLength(0);
    });

    it('creates an alert after a previous incident was resolved', async () => {
      alertRulesRepository.find.mockResolvedValue([rule()]);
      alertsRepository.findOne.mockResolvedValue(null);
      const created = await service.evaluateMetric(server, metric());
      expect(created).toHaveLength(1);
    });
  });

  describe('acknowledge / resolve', () => {
    it('acknowledges an ACTIVE alert and stores acknowledgedAt', async () => {
      const alert = {
        id: 1,
        status: AlertStatus.ACTIVE,
        acknowledgedAt: null,
        resolvedAt: null,
      };
      alertsRepository.findOne
        .mockResolvedValueOnce(alert)
        .mockResolvedValueOnce({ ...alert, status: AlertStatus.ACKNOWLEDGED });
      alertsRepository.save.mockImplementation(async (entity) => entity);

      const result = await service.acknowledge(1);

      const saved = alertsRepository.save.mock.calls[0][0];
      expect(saved.status).toBe(AlertStatus.ACKNOWLEDGED);
      expect(saved.acknowledgedAt).toBeInstanceOf(Date);
      expect(result).toBeDefined();
    });

    it('rejects acknowledging an already resolved alert', async () => {
      alertsRepository.findOne.mockResolvedValue({
        id: 1,
        status: AlertStatus.RESOLVED,
      });
      await expect(service.acknowledge(1)).rejects.toThrow(ConflictException);
    });

    it('resolves an acknowledged alert and stores resolvedAt', async () => {
      const alert = {
        id: 1,
        status: AlertStatus.ACKNOWLEDGED,
        acknowledgedAt: new Date(),
        resolvedAt: null,
      };
      alertsRepository.findOne
        .mockResolvedValueOnce(alert)
        .mockResolvedValueOnce({ ...alert, status: AlertStatus.RESOLVED });
      alertsRepository.save.mockImplementation(async (entity) => entity);

      await service.resolve(1);

      const saved = alertsRepository.save.mock.calls[0][0];
      expect(saved.status).toBe(AlertStatus.RESOLVED);
      expect(saved.resolvedAt).toBeInstanceOf(Date);
    });

    it('rejects resolving an already resolved alert', async () => {
      alertsRepository.findOne.mockResolvedValue({
        id: 1,
        status: AlertStatus.RESOLVED,
      });
      await expect(service.resolve(1)).rejects.toThrow(ConflictException);
    });

    it('throws NotFoundException for unknown alerts', async () => {
      alertsRepository.findOne.mockResolvedValue(null);
      await expect(service.resolve(123)).rejects.toThrow(NotFoundException);
    });
  });
});
