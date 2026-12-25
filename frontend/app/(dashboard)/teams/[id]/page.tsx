import type { Metadata } from 'next';
import { TeamDetailClient } from './team-detail-client';

export const metadata: Metadata = {
  title: 'Team details',
};

export default async function TeamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TeamDetailClient id={Number(id)} />;
}
