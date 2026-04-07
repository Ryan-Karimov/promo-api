import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromocodeDto } from './dto/create-promocode.dto';
import { ActivatePromocodeDto } from './dto/activate-promocode.dto';
import type { Prisma } from '@prisma/client';

@Injectable()
export class PromocodesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePromocodeDto) {
    const expiresAt = new Date(dto.expiresAt);

    if (expiresAt <= new Date()) {
      throw new BadRequestException('expiresAt must be a future date');
    }

    try {
      return await this.prisma.promocode.create({
        data: {
          code: dto.code.toUpperCase(),
          discount: dto.discount,
          limit: dto.limit,
          expiresAt,
        },
      });
    } catch (e) {
      if ((e as any)?.code === 'P2002') {
        throw new ConflictException(`Promocode "${dto.code.toUpperCase()}" already exists`);
      }
      throw e;
    }
  }

  async findAll() {
    const promocodes = await this.prisma.promocode.findMany({
      include: {
        _count: { select: { activations: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return promocodes.map(({ _count, ...p }) => ({
      ...p,
      activationsUsed: _count.activations,
      activationsLeft: p.limit - _count.activations,
    }));
  }

  async findOne(id: string) {
    const promocode = await this.prisma.promocode.findUnique({
      where: { id },
      include: {
        _count: { select: { activations: true } },
        activations: {
          select: { id: true, email: true, activatedAt: true },
          orderBy: { activatedAt: 'desc' },
        },
      },
    });

    if (!promocode) {
      throw new NotFoundException(`Promocode with id "${id}" not found`);
    }

    const { _count, ...rest } = promocode;

    return {
      ...rest,
      activationsUsed: _count.activations,
      activationsLeft: rest.limit - _count.activations,
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.promocode.delete({ where: { id } });
    return { message: 'Promocode deleted successfully' };
  }

  async activate(code: string, dto: ActivatePromocodeDto) {
    const promocode = await this.prisma.promocode.findUnique({
      where: { code: code.toUpperCase() },
      include: { _count: { select: { activations: true } } },
    });

    if (!promocode) {
      throw new NotFoundException(`Promocode "${code.toUpperCase()}" not found`);
    }

    if (promocode.expiresAt < new Date()) {
      throw new UnprocessableEntityException('Promocode has expired');
    }

    if (promocode._count.activations >= promocode.limit) {
      throw new UnprocessableEntityException('Promocode activation limit reached');
    }

    try {
      const activation = await this.prisma.activation.create({
        data: {
          email: dto.email.toLowerCase(),
          promocodeId: promocode.id,
        },
        select: {
          id: true,
          email: true,
          activatedAt: true,
          promocode: {
            select: { code: true, discount: true },
          },
        },
      });

      return {
        message: 'Promocode activated successfully',
        activation,
      };
    } catch (e) {
      if ((e as any)?.code === 'P2002') {
        throw new ConflictException(
          `Email "${dto.email}" has already activated this promocode`,
        );
      }
      throw e;
    }
  }
}
