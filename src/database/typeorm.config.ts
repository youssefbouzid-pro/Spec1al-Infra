import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { DataSourceOptions } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Team } from '../teams/entities/team.entity';
import { Project } from '../projects/entities/project.entity';
import { Environment } from '../environments/entities/environment.entity';
import { Server } from '../servers/entities/server.entity';
import { Application } from '../applications/entities/application.entity';
import { Metric } from '../monitoring/entities/metric.entity';
import { AlertRule } from '../alert-rules/entities/alert-rule.entity';
import { Alert } from '../alerts/entities/alert.entity';

export const ENTITIES = [
  User,
  Team,
  Project,
  Environment,
  Server,
  Application,
  Metric,
  AlertRule,
  Alert,
];

interface DatabaseEnv {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  logging: boolean;
  migrationsRun: boolean;
  allowPublicKeyRetrieval: boolean;
}

function readDatabaseEnv(get: (key: string, fallback?: string) => string): DatabaseEnv {
  return {
    host: get('DB_HOST', 'localhost'),
    port: Number.parseInt(get('DB_PORT', '3306'), 10),
    username: get('DB_USERNAME', 'spec1al'),
    password: get('DB_PASSWORD', 'spec1al_dev_password'),
    database: get('DB_DATABASE', 'spec1al_infra'),
    logging: get('DB_LOGGING', 'false') === 'true',
    migrationsRun: get('DB_MIGRATIONS_RUN', 'false') === 'true',
    allowPublicKeyRetrieval: get('DB_ALLOW_PUBLIC_KEY_RETRIEVAL', 'false') === 'true',
  };
}

export function buildDataSourceOptionsFromEnv(
  get: (key: string, fallback?: string) => string,
): DataSourceOptions {
  const env = readDatabaseEnv(get);
  return {
    type: 'mysql',
    host: env.host,
    port: env.port,
    username: env.username,
    password: env.password,
    database: env.database,
    charset: 'utf8mb4',
    timezone: 'Z',
    entities: ENTITIES,
    migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
    synchronize: false,
    migrationsRun: env.migrationsRun,
    logging: env.logging ? ['query', 'error', 'warn'] : ['error'],
    extra: {
      connectionLimit: 10,
      ...(env.allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
    },
  };
}

export function buildDataSourceOptions(
  configService: ConfigService,
): DataSourceOptions {
  return buildDataSourceOptionsFromEnv((key, fallback) =>
    configService.get<string>(key, fallback as string),
  );
}
