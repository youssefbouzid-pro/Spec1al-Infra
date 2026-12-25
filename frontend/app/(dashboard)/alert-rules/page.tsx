import type { Metadata } from 'next';
import { AlertRulesClient } from './alert-rules-client';
import { METRIC_TYPES, type MetricType } from '@/types/api';

export const metadata: Metadata = {
  title: 'Alert Rules',
  description: 'Configure metric thresholds that trigger infrastructure alerts.',
};

function parseId(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseMetric(value: string | string[] | undefined): MetricType | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return METRIC_TYPES.includes(raw as MetricType) ? (raw as MetricType) : undefined;
}

export default async function AlertRulesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <AlertRulesClient initialServerId={parseId(params.serverId)} initialMetricType={parseMetric(params.metricType)} />;
}
