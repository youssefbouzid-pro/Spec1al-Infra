export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const jwtSecret = String(config.JWT_SECRET ?? '');
  const nodeEnv = String(config.NODE_ENV ?? 'development');

  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  if (nodeEnv === 'production' && jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production');
  }

  const port = Number(config.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  const monitoringInterval = Number(config.MONITORING_INTERVAL_SECONDS ?? 30);
  if (!Number.isFinite(monitoringInterval) || monitoringInterval < 1) {
    throw new Error('MONITORING_INTERVAL_SECONDS must be a number >= 1');
  }

  const provider = String(config.MONITORING_PROVIDER ?? 'simulated');
  if (!['simulated', 'agent'].includes(provider)) {
    throw new Error('MONITORING_PROVIDER must be "simulated" or "agent"');
  }

  return config;
}
