import { SimulatedMonitoringProvider } from './simulated-monitoring.provider';
import { Server } from '../../servers/entities/server.entity';

describe('SimulatedMonitoringProvider', () => {
  let provider: SimulatedMonitoringProvider;

  const makeServer = (cpu = 4, ram = 16): Server =>
    ({ id: 1, name: 'test', cpu, ram }) as Server;

  beforeEach(() => {
    provider = new SimulatedMonitoringProvider();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('produces realistic values in a normal cycle', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const sample = await provider.collect(makeServer());
    expect(sample.cpuUsage).toBe(40);
    expect(sample.ramUsage).toBe(55);
    expect(sample.isUp).toBe(true);
    expect(sample.timestamp).toBeInstanceOf(Date);
  });

  it('produces a CPU spike when the spike branch is selected', async () => {
    jest
      .spyOn(Math, 'random')
      .mockReturnValueOnce(0.01)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.99)
      .mockReturnValueOnce(0.5);
    const sample = await provider.collect(makeServer());
    expect(sample.cpuUsage).toBeGreaterThan(85);
    expect(sample.cpuUsage).toBeLessThanOrEqual(100);
  });

  it('reports an outage when the availability branch fails', async () => {
    jest
      .spyOn(Math, 'random')
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.01)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.5);
    const sample = await provider.collect(makeServer());
    expect(sample.isUp).toBe(false);
  });

  it('adds load pressure for small servers', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const sample = await provider.collect(makeServer(2, 4));
    expect(sample.cpuUsage).toBe(48);
    expect(sample.ramUsage).toBe(61);
  });

  it('always returns bounded values with at most two decimals', async () => {
    for (let i = 0; i < 200; i += 1) {
      const sample = await provider.collect(makeServer());
      expect(sample.cpuUsage).toBeGreaterThanOrEqual(0);
      expect(sample.cpuUsage).toBeLessThanOrEqual(100);
      expect(sample.ramUsage).toBeGreaterThanOrEqual(0);
      expect(sample.ramUsage).toBeLessThanOrEqual(100);
      expect(Number(sample.cpuUsage.toFixed(2))).toBe(sample.cpuUsage);
      expect(Number(sample.ramUsage.toFixed(2))).toBe(sample.ramUsage);
      expect(typeof sample.isUp).toBe('boolean');
    }
  });
});
