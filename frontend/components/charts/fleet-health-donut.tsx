'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Server } from 'lucide-react';
import { formatNumber } from '@/lib/format';

interface FleetHealthDonutProps {
  online: number;
  offline: number;
  other: number;
  height?: number;
}

export function FleetHealthDonut({ online, offline, other, height = 196 }: FleetHealthDonutProps) {
  const total = online + offline + other;
  const data = [
    { name: 'Online', value: online, color: 'hsl(var(--chart-3))' },
    { name: 'Offline', value: offline, color: 'hsl(var(--chart-5))' },
    { name: 'Other', value: other, color: 'hsl(220 9% 62%)' },
  ].filter((item) => item.value > 0);

  if (total === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 px-4 text-center"
        style={{ height }}
      >
        <Server className="mb-2 size-6 text-muted-foreground/70" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">No servers registered yet.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="relative mx-auto" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="66%"
              outerRadius="88%"
              paddingAngle={3}
              stroke="hsl(var(--card))"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: '0.6rem',
                border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--popover))',
                color: 'hsl(var(--popover-foreground))',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-semibold tracking-tight">{formatNumber(total)}</span>
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            servers
          </span>
        </div>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          { label: 'Online', value: online, dot: 'bg-[hsl(var(--chart-3))]' },
          { label: 'Offline', value: offline, dot: 'bg-[hsl(var(--chart-5))]' },
          { label: 'Other', value: other, dot: 'bg-slate-400' },
        ].map((item) => (
          <li key={item.label} className="rounded-lg bg-muted/40 px-2 py-2">
            <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <span className={`size-2 rounded-full ${item.dot}`} aria-hidden="true" />
              {item.label}
            </div>
            <div className="mt-0.5 text-sm font-semibold text-foreground">{item.value}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
