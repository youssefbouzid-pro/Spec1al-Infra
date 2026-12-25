'use client';

import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartNoAxesColumn } from 'lucide-react';
import { formatAxisTime } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
}

interface TrendAreaChartProps {
  data: Array<Record<string, string | number | boolean | null>>;
  series: ChartSeries[];
  xKey?: string;
  height?: number;
  yDomain?: [number, number];
  yTicks?: number[];
  yAxisWidth?: number;
  valueFormatter?: (value: number) => string;
  emptyMessage?: string;
  showLegend?: boolean;
  step?: boolean;
  className?: string;
}

export function TrendAreaChart({
  data,
  series,
  xKey = 'timestamp',
  height = 260,
  yDomain = [0, 100],
  yTicks,
  yAxisWidth = 42,
  valueFormatter = (value) => `${Math.round(value)}%`,
  emptyMessage = 'No monitoring data available for this period yet.',
  showLegend = series.length > 1,
  step = false,
  className,
}: TrendAreaChartProps) {
  const gradientPrefix = useId().replace(/:/g, '');

  if (!data.length) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 px-4 text-center',
          className,
        )}
        style={{ height }}
      >
        <ChartNoAxesColumn className="mb-2 size-6 text-muted-foreground/70" aria-hidden="true" />
        <p className="max-w-xs text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((item, index) => (
              <linearGradient
                key={item.key}
                id={`${gradientPrefix}-${index}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor={item.color} stopOpacity={0.28} />
                <stop offset="95%" stopColor={item.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="hsl(var(--border))"
          />
          <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            minTickGap={36}
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            tickFormatter={(value) => formatAxisTime(String(value))}
          />
          <YAxis
            width={yAxisWidth}
            domain={yDomain}
            ticks={yTicks}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            tickFormatter={(value) => valueFormatter(Number(value))}
          />
          <Tooltip
            cursor={{ stroke: 'hsl(var(--border))', strokeWidth: 1 }}
            contentStyle={{
              borderRadius: '0.6rem',
              border: '1px solid hsl(var(--border))',
              background: 'hsl(var(--popover))',
              color: 'hsl(var(--popover-foreground))',
              boxShadow: '0 10px 30px -8px rgb(15 23 42 / 0.18)',
              fontSize: '12px',
            }}
            labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600, marginBottom: 4 }}
            labelFormatter={(label) => formatAxisTime(String(label))}
            formatter={(value, name) => [valueFormatter(Number(value)), String(name)]}
          />
          {showLegend ? (
            <Legend
              verticalAlign="top"
              align="right"
              height={28}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))' }}
            />
          ) : null}
          {series.map((item, index) => (
            <Area
              key={item.key}
              type={step ? 'stepAfter' : 'monotone'}
              dataKey={item.key}
              name={item.label}
              stroke={item.color}
              strokeWidth={2}
              fill={`url(#${gradientPrefix}-${index})`}
              fillOpacity={1}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
