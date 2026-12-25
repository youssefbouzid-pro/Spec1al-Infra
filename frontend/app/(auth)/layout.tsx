import Image from 'next/image';
import { Server, ShieldCheck, Activity } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/theme-toggle';

const FEATURES = [
  {
    icon: Server,
    title: 'Unified infrastructure inventory',
    description: 'Projects, environments, servers and applications in one operational view.',
  },
  {
    icon: Activity,
    title: 'Proactive monitoring & alerting',
    description: 'Track CPU, memory and availability trends before incidents escalate.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-based access control',
    description: 'Clear permissions for admins, DevOps engineers and read-only viewers.',
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-background">
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <aside className="relative hidden overflow-hidden bg-sidebar px-12 py-12 text-sidebar-foreground lg:flex lg:flex-col xl:px-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full bg-primary/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-40 -left-24 size-[360px] rounded-full bg-sky-500/10 blur-3xl"
          />

          <div className="relative z-10">
            <Image
              src="/brand/special-infra-logo-reversed.svg"
              alt="Spec1al-Infra"
              width={364}
              height={84}
              unoptimized
              priority
              className="h-10 w-auto"
            />
            <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-sidebar-muted">
              Infrastructure console
            </p>
          </div>

          <div className="relative z-10 my-auto max-w-lg py-12">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-sidebar-foreground/80">
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Production-ready operations workspace
            </p>
            <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight text-white xl:text-[2.75rem]">
              Infrastructure clarity, without the noise.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-sidebar-foreground/70">
              Manage projects, teams, servers and applications from a single control plane — with
              live health signals and alerting built for operations teams.
            </p>

            <ul className="mt-10 space-y-5">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.title} className="flex gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-sidebar-foreground">
                      <Icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium text-white">{feature.title}</span>
                      <span className="mt-1 block text-sm leading-relaxed text-sidebar-foreground/60">
                        {feature.description}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="relative z-10 text-xs text-sidebar-muted">
            © {new Date().getFullYear()} Spec1al-Infra. All systems operational.
          </p>
        </aside>

        <main className="flex flex-col px-4 py-10 sm:px-8">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
            <div className="mb-8 lg:hidden">
              <Image
                src="/brand/special-infra-logo-primary.svg"
                alt="Spec1al-Infra"
                width={364}
                height={84}
                unoptimized
                priority
                className="h-9 w-auto dark:hidden"
              />
              <Image
                src="/brand/special-infra-logo-reversed.svg"
                alt="Spec1al-Infra"
                width={364}
                height={84}
                unoptimized
                priority
                className="hidden h-9 w-auto dark:block"
              />
              <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                Infrastructure console
              </p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
