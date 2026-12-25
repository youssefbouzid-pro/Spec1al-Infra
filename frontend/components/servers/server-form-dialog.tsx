'use client';

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { serversApi, type CreateServerInput } from '@/services/servers.api';
import { projectsApi } from '@/services/projects.api';
import { queryKeys } from '@/lib/query-keys';
import { isProbablyIp } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { SERVER_STATUSES, type Server, type ServerStatus } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150, 'Name is too long'),
  provider: z.string().trim().min(2, 'Provider is required').max(100, 'Provider is too long'),
  region: z.string().trim().min(2, 'Region is required').max(100, 'Region is too long'),
  cpu: z.number().int('Enter a whole number').min(1, 'At least 1 vCPU').max(4096, 'Maximum 4096 vCPUs'),
  ram: z.number().int('Enter a whole number').min(1, 'At least 1 GB').max(65536, 'Maximum 65536 GB'),
  storage: z.number().int('Enter a whole number').min(1, 'At least 1 GB').max(1000000, 'Maximum 1000000 GB'),
  ip: z.string().trim().min(1, 'IP address is required').refine(isProbablyIp, 'Enter a valid IPv4 or IPv6 address'),
  hostname: z.string().trim().max(255, 'Hostname is too long'),
  publicIp: z.string().trim().refine((value) => value === '' || isProbablyIp(value), 'Enter a valid public IP address'),
  privateIp: z.string().trim().refine((value) => value === '' || isProbablyIp(value), 'Enter a valid private IP address'),
  sshPort: z.number().int('Enter a whole number').min(1, 'Port must be 1–65535').max(65535, 'Port must be 1–65535'),
  status: z.enum(SERVER_STATUSES),
  projectId: z.string().min(1, 'Select a project'),
});

type FormValues = z.infer<typeof schema>;

export function ServerFormDialog({
  open,
  onOpenChange,
  server,
  defaultProjectId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  server: Server | null;
  defaultProjectId?: number;
}) {
  const queryClient = useQueryClient();
  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: queryKeys.projects.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }),
    queryFn: ({ signal }) => projectsApi.list({ limit: 100, sortBy: 'name', sortOrder: 'ASC' }, signal),
    enabled: open,
  });
  const projects = projectsData?.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      provider: '',
      region: '',
      cpu: 2,
      ram: 4,
      storage: 40,
      ip: '',
      hostname: '',
      publicIp: '',
      privateIp: '',
      sshPort: 22,
      status: 'UNKNOWN',
      projectId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: server?.name ?? '',
      provider: server?.provider ?? '',
      region: server?.region ?? '',
      cpu: server?.cpu ?? 2,
      ram: server?.ram ?? 4,
      storage: server?.storage ?? 40,
      ip: server?.ip ?? '',
      hostname: server?.hostname ?? '',
      publicIp: server?.publicIp ?? '',
      privateIp: server?.privateIp ?? '',
      sshPort: server?.sshPort ?? 22,
      status: server?.status ?? 'UNKNOWN',
      projectId: String(server?.projectId ?? defaultProjectId ?? ''),
    });
  }, [open, server, defaultProjectId, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload: CreateServerInput = {
        name: values.name.trim(),
        provider: values.provider.trim(),
        region: values.region.trim(),
        cpu: values.cpu,
        ram: values.ram,
        storage: values.storage,
        ip: values.ip.trim(),
        hostname: values.hostname.trim() || undefined,
        publicIp: values.publicIp.trim() || undefined,
        privateIp: values.privateIp.trim() || undefined,
        sshPort: values.sshPort,
        status: values.status,
        projectId: Number(values.projectId),
      };
      return server ? serversApi.update(server.id, payload) : serversApi.create(payload);
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await mutation.mutateAsync(values);
      toast.success(server ? 'Server updated' : 'Server registered');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.servers.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      ]);
      onOpenChange(false);
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save server');
      setError('root', { message });
      toast.error(message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (!mutation.isPending ? onOpenChange(next) : undefined)}
    >
      <DialogContent className="max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{server ? 'Edit server' : 'Register server'}</DialogTitle>
          <DialogDescription>
            {server
              ? 'Update server metadata, network details or lifecycle status.'
              : 'Add a compute instance to the inventory so it can be monitored and targeted for deployments.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {errors.root?.message ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errors.root.message}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="server-name">Server name</Label>
              <Input
                id="server-name"
                placeholder="web-prod-01"
                autoFocus
                aria-invalid={errors.name ? true : undefined}
                {...register('name')}
              />
              {errors.name ? <p className="text-xs font-medium text-destructive">{errors.name.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-project">Project</Label>
              <Select
                value={watch('projectId') || undefined}
                onValueChange={(value) => setValue('projectId', value, { shouldValidate: true })}
                disabled={projectsLoading}
              >
                <SelectTrigger id="server-project" aria-invalid={errors.projectId ? true : undefined}>
                  <SelectValue placeholder={projectsLoading ? 'Loading projects…' : 'Select a project'} />
                </SelectTrigger>
                <SelectContent>
                  {projects.length === 0 ? (
                    <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                      No projects available
                    </div>
                  ) : (
                    projects.map((project) => (
                      <SelectItem key={project.id} value={String(project.id)}>
                        {project.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {errors.projectId ? (
                <p className="text-xs font-medium text-destructive">{errors.projectId.message}</p>
              ) : projects.length === 0 && !projectsLoading ? (
                <p className="text-xs text-muted-foreground">Create a project before registering servers.</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="server-provider">Provider</Label>
              <Input
                id="server-provider"
                placeholder="AWS"
                aria-invalid={errors.provider ? true : undefined}
                {...register('provider')}
              />
              {errors.provider ? <p className="text-xs font-medium text-destructive">{errors.provider.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-region">Region</Label>
              <Input
                id="server-region"
                placeholder="eu-west-1"
                aria-invalid={errors.region ? true : undefined}
                {...register('region')}
              />
              {errors.region ? <p className="text-xs font-medium text-destructive">{errors.region.message}</p> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="server-ip">Primary IP address</Label>
              <Input
                id="server-ip"
                placeholder="203.0.113.10"
                className="font-mono text-sm"
                aria-invalid={errors.ip ? true : undefined}
                {...register('ip')}
              />
              {errors.ip ? <p className="text-xs font-medium text-destructive">{errors.ip.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-hostname">Hostname</Label>
              <Input
                id="server-hostname"
                placeholder="web-prod-01.internal"
                aria-invalid={errors.hostname ? true : undefined}
                {...register('hostname')}
              />
              {errors.hostname ? <p className="text-xs font-medium text-destructive">{errors.hostname.message}</p> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="server-public-ip">Public IP</Label>
              <Input
                id="server-public-ip"
                placeholder="Optional"
                className="font-mono text-sm"
                aria-invalid={errors.publicIp ? true : undefined}
                {...register('publicIp')}
              />
              {errors.publicIp ? <p className="text-xs font-medium text-destructive">{errors.publicIp.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-private-ip">Private IP</Label>
              <Input
                id="server-private-ip"
                placeholder="Optional"
                className="font-mono text-sm"
                aria-invalid={errors.privateIp ? true : undefined}
                {...register('privateIp')}
              />
              {errors.privateIp ? (
                <p className="text-xs font-medium text-destructive">{errors.privateIp.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-ssh-port">SSH port</Label>
              <Input
                id="server-ssh-port"
                type="number"
                inputMode="numeric"
                min={1}
                max={65535}
                aria-invalid={errors.sshPort ? true : undefined}
                {...register('sshPort', { valueAsNumber: true })}
              />
              {errors.sshPort ? <p className="text-xs font-medium text-destructive">{errors.sshPort.message}</p> : null}
            </div>
          </div>
          {server ? (
            <p className="-mt-1 text-xs text-muted-foreground">
              Leave public or private IP blank to keep the current value. Hostname is updated when provided.
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="server-cpu">vCPUs</Label>
              <Input
                id="server-cpu"
                type="number"
                inputMode="numeric"
                min={1}
                max={4096}
                aria-invalid={errors.cpu ? true : undefined}
                {...register('cpu', { valueAsNumber: true })}
              />
              {errors.cpu ? <p className="text-xs font-medium text-destructive">{errors.cpu.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-ram">RAM (GB)</Label>
              <Input
                id="server-ram"
                type="number"
                inputMode="numeric"
                min={1}
                aria-invalid={errors.ram ? true : undefined}
                {...register('ram', { valueAsNumber: true })}
              />
              {errors.ram ? <p className="text-xs font-medium text-destructive">{errors.ram.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-storage">Storage (GB)</Label>
              <Input
                id="server-storage"
                type="number"
                inputMode="numeric"
                min={1}
                aria-invalid={errors.storage ? true : undefined}
                {...register('storage', { valueAsNumber: true })}
              />
              {errors.storage ? <p className="text-xs font-medium text-destructive">{errors.storage.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="server-status">Status</Label>
              <Select
                value={watch('status')}
                onValueChange={(value) => setValue('status', value as ServerStatus, { shouldValidate: true })}
              >
                <SelectTrigger id="server-status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {SERVER_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status === 'ONLINE'
                        ? 'Online'
                        : status === 'OFFLINE'
                          ? 'Offline'
                          : status === 'MAINTENANCE'
                            ? 'Maintenance'
                            : 'Unknown'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.status ? <p className="text-xs font-medium text-destructive">{errors.status.message}</p> : null}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending || projects.length === 0}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : null}
              {server ? 'Save changes' : 'Register server'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
