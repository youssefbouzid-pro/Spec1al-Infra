import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';
import { buildDataSourceOptionsFromEnv } from './typeorm.config';

loadEnv({ quiet: true });

export const dataSourceOptions: DataSourceOptions =
  buildDataSourceOptionsFromEnv((key, fallback) => process.env[key] ?? fallback ?? '');

const dataSource = new DataSource(dataSourceOptions);
export default dataSource;
