import type { Metadata } from 'next';
import { TeamsClient } from './teams-client';

export const metadata: Metadata = {
  title: 'Teams',
  description: 'Manage teams, their members and owned projects.',
};

export default function TeamsPage() {
  return <TeamsClient />;
}
