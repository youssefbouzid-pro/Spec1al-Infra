import type { UserRole } from '@/types/api';

export interface PermissionSet {
  manageUsers: boolean;
  manageTeams: boolean;
  manageProjects: boolean;
  manageEnvironments: boolean;
  manageServers: boolean;
  manageApplications: boolean;
  manageAlertRules: boolean;
  manageAlerts: boolean;
  collectMetrics: boolean;
}

export function getPermissions(role: UserRole | undefined): PermissionSet {
  const isAdmin = role === 'ADMIN';
  const isDevops = role === 'DEVOPS';
  return {
    manageUsers: isAdmin,
    manageTeams: isAdmin,
    manageProjects: isAdmin,
    manageEnvironments: isAdmin,
    manageServers: isAdmin || isDevops,
    manageApplications: isAdmin || isDevops,
    manageAlertRules: isAdmin || isDevops,
    manageAlerts: isAdmin || isDevops,
    collectMetrics: isAdmin || isDevops,
  };
}

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN: 'Full access including users, teams, projects and environments.',
  DEVOPS: 'Manages servers, applications, monitoring rules and incidents.',
  VIEWER: 'Read-only visibility across infrastructure and monitoring.',
};
