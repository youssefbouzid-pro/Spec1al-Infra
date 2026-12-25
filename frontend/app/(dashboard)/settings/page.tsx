import type { Metadata } from 'next';
import { SettingsClient, type SettingsTab } from './settings-client';

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Manage your profile, password, appearance and team accounts.',
};

const TABS: SettingsTab[] = ['profile', 'security', 'appearance', 'users'];

function parseTab(value: string | string[] | undefined): SettingsTab {
  const raw = Array.isArray(value) ? value[0] : value;
  return TABS.includes(raw as SettingsTab) ? (raw as SettingsTab) : 'profile';
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <SettingsClient initialTab={parseTab(params.tab)} />;
}
