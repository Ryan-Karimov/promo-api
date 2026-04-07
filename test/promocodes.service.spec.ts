import { Test, TestingModule } from '@nestjs/testing';
import { PromocodesService } from '../src/promocodes/promocodes.service';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  NotFoundException,
  ConflictException,
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';

const mockPrisma = {
  promocode: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    delete: jest.fn(),
  },
  activation: {
    create: jest.fn(),
  },
};

describe('PromocodesService', () => {
  let service: PromocodesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PromocodesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PromocodesService>(PromocodesService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    const dto = {
      code: 'TEST10',
      discount: 10,
      limit: 5,
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };

    it('creates a promocode successfully', async () => {
      mockPrisma.promocode.create.mockResolvedValue({ id: 'uuid', ...dto, code: 'TEST10' });
      const result = await service.create(dto);
      expect(result).toHaveProperty('id');
      expect(mockPrisma.promocode.create).toHaveBeenCalledTimes(1);
    });

    it('throws BadRequestException for past expiresAt', async () => {
      await expect(
        service.create({ ...dto, expiresAt: '2020-01-01T00:00:00.000Z' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when promocode not found', async () => {
      mockPrisma.promocode.findUnique.mockResolvedValue(null);
      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });

    it('returns promocode with activations stats', async () => {
      mockPrisma.promocode.findUnique.mockResolvedValue({
        id: 'uuid',
        code: 'TEST10',
        discount: 10,
        limit: 5,
        expiresAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        activations: [],
        _count: { activations: 2 },
      });

      const result = await service.findOne('uuid');
      expect(result.activationsUsed).toBe(2);
      expect(result.activationsLeft).toBe(3);
    });
  });

  describe('activate', () => {
    const activePromocode = {
      id: 'uuid',
      code: 'TEST10',
      discount: 10,
      limit: 5,
      expiresAt: new Date(Date.now() + 86400000),
      _count: { activations: 2 },
    };

    it('throws NotFoundException for unknown code', async () => {
      mockPrisma.promocode.findUnique.mockResolvedValue(null);
      await expect(service.activate('INVALID', { email: 'a@b.com' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws UnprocessableEntityException when expired', async () => {
      mockPrisma.promocode.findUnique.mockResolvedValue({
        ...activePromocode,
        expiresAt: new Date('2020-01-01'),
      });
      await expect(service.activate('TEST10', { email: 'a@b.com' })).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('throws UnprocessableEntityException when limit reached', async () => {
      mockPrisma.promocode.findUnique.mockResolvedValue({
        ...activePromocode,
        limit: 2,
        _count: { activations: 2 },
      });
      await expect(service.activate('TEST10', { email: 'a@b.com' })).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('activates successfully', async () => {
      mockPrisma.promocode.findUnique.mockResolvedValue(activePromocode);
      mockPrisma.activation.create.mockResolvedValue({
        id: 'act-uuid',
        email: 'user@example.com',
        activatedAt: new Date(),
        promocode: { code: 'TEST10', discount: 10 },
      });

      const result = await service.activate('TEST10', { email: 'user@example.com' });
      expect(result.message).toBe('Promocode activated successfully');
      expect(result.activation.email).toBe('user@example.com');
    });

    it('throws ConflictException on duplicate activation', async () => {
      mockPrisma.promocode.findUnique.mockResolvedValue(activePromocode);
      const prismaError = Object.assign(new Error(), { code: 'P2002' });
      mockPrisma.activation.create.mockRejectedValue(prismaError);

      await expect(
        service.activate('TEST10', { email: 'user@example.com' }),
      ).rejects.toThrow(ConflictException);
    });
  });
});
