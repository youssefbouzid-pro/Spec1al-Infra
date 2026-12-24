import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ServersService } from './servers.service';
import { Server } from './entities/server.entity';
import { Application } from '../applications/entities/application.entity';
import { ProjectsService } from '../projects/projects.service';
import { ServerStatus } from '../common/enums/server-status.enum';

describe('ServersService', () => {
  let service: ServersService;

  const serversRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const applicationsRepository = { count: jest.fn() };
  const projectsService = { findById: jest.fn() };

  const baseDto = {
    name: 'web-prod-01',
    provider: 'AWS',
    region: 'eu-west-1',
    cpu: 4,
    ram: 16,
    storage: 200,
    ip: '203.0.113.10',
    projectId: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServersService,
        { provide: getRepositoryToken(Server), useValue: serversRepository },
        {
          provide: getRepositoryToken(Application),
          useValue: applicationsRepository,
        },
        { provide: ProjectsService, useValue: projectsService },
      ],
    }).compile();

    service = module.get<ServersService>(ServersService);
    jest.clearAllMocks();
    projectsService.findById.mockResolvedValue({ id: 1, name: 'Payments' });
  });

  it('registers a server with a generated agent identifier and no token hash exposed', async () => {
    serversRepository.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 10,
        ...baseDto,
        name: 'web-prod-01',
        status: ServerStatus.UNKNOWN,
        agentIdentifier: 'uuid-value',
        project: { id: 1 },
      });
    serversRepository.create.mockImplementation((data) => ({ ...data }));
    serversRepository.save.mockImplementation(async (entity) => ({
      id: 10,
      ...entity,
    }));

    const result = await service.create(baseDto);

    expect(serversRepository.save).toHaveBeenCalled();
    const saved = serversRepository.save.mock.calls[0][0];
    expect(saved.agentIdentifier).toBeDefined();
    expect(saved.sshPort).toBe(22);
    expect(saved.agentTokenHash).toBeUndefined();
    expect(result.id).toBe(10);
  });

  it('rejects a duplicate server name inside the same project', async () => {
    serversRepository.findOne.mockResolvedValue({ id: 3, name: 'web-prod-01' });
    await expect(service.create(baseDto)).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException for a missing server', async () => {
    serversRepository.findOne.mockResolvedValue(null);
    await expect(service.findById(999)).rejects.toThrow(NotFoundException);
  });

  it('updates server metadata', async () => {
    const server = {
      id: 10,
      ...baseDto,
      name: 'web-prod-01',
      status: ServerStatus.UNKNOWN,
    };
    serversRepository.findOne
      .mockResolvedValueOnce(server)
      .mockResolvedValueOnce({ ...server, cpu: 8, status: ServerStatus.MAINTENANCE });
    serversRepository.save.mockImplementation(async (entity) => entity);

    const result = await service.update(10, {
      cpu: 8,
      status: ServerStatus.MAINTENANCE,
    });

    expect(serversRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ cpu: 8, status: ServerStatus.MAINTENANCE }),
    );
    expect(result.cpu).toBe(8);
  });

  it('refuses to delete a server that still hosts applications', async () => {
    serversRepository.findOne.mockResolvedValue({ id: 10, name: 'web-prod-01' });
    applicationsRepository.count.mockResolvedValue(2);
    await expect(service.remove(10)).rejects.toThrow(ConflictException);
    expect(serversRepository.remove).not.toHaveBeenCalled();
  });

  it('deletes a server without applications', async () => {
    const server = { id: 10, name: 'web-prod-01' };
    serversRepository.findOne.mockResolvedValue(server);
    applicationsRepository.count.mockResolvedValue(0);
    await service.remove(10);
    expect(serversRepository.remove).toHaveBeenCalledWith(server);
  });
});
