import type { Metadata } from 'next';
import { ProjectsClient } from './projects-client';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Organize servers, environments and applications by project.',
};

export default function ProjectsPage() {
  return <ProjectsClient />;
}
