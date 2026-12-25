import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BellRing,
  Boxes,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Server,
  Settings,
  SlidersHorizontal,
  UsersRound,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Overview', href: '/', icon: LayoutDashboard, exact: true }],
  },
  {
    label: 'Infrastructure',
    items: [
      { label: 'Projects', href: '/projects', icon: FolderKanban },
      { label: 'Teams', href: '/teams', icon: UsersRound },
      { label: 'Environments', href: '/environments', icon: Layers },
      { label: 'Servers', href: '/servers', icon: Server },
      { label: 'Applications', href: '/applications', icon: Boxes },
    ],
  },
  {
    label: 'Observability',
    items: [
      { label: 'Monitoring', href: '/monitoring', icon: Activity },
      { label: 'Alerts', href: '/alerts', icon: BellRing },
      { label: 'Alert Rules', href: '/alert-rules', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'Workspace',
    items: [{ label: 'Settings', href: '/settings', icon: Settings }],
  },
];

const SEGMENT_LABELS: Record<string, string> = {
  projects: 'Projects',
  teams: 'Teams',
  environments: 'Environments',
  servers: 'Servers',
  applications: 'Applications',
  monitoring: 'Monitoring',
  alerts: 'Alerts',
  'alert-rules': 'Alert Rules',
  settings: 'Settings',
  login: 'Sign in',
  register: 'Setup',
};

export function getBreadcrumbs(pathname: string): Array<{ label: string; href: string }> {
  if (pathname === '/') return [{ label: 'Overview', href: '/' }];
  const segments = pathname.split('/').filter(Boolean);
  const crumbs: Array<{ label: string; href: string }> = [{ label: 'Overview', href: '/' }];
  let accumulated = '';
  segments.forEach((segment, index) => {
    accumulated += `/${segment}`;
    const previous = segments[index - 1];
    if (/^\d+$/.test(segment)) {
      const singular = previous ? SEGMENT_LABELS[previous]?.replace(/s$/, '') : 'Item';
      crumbs.push({ label: `${singular ?? 'Item'} #${segment}`, href: accumulated });
    } else {
      crumbs.push({ label: SEGMENT_LABELS[segment] ?? segment, href: accumulated });
    }
  });
  return crumbs;
}
