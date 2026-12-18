import { Costume } from '@/domain/entities/types';
import {
  CreateCostumeInput,
  ICostumeRepository,
  UpdateCostumeInput,
} from '@/domain/repositories/ICostumeRepository';
import { prisma } from './prismaClient';

export class PrismaCostumeRepository implements ICostumeRepository {
  async findAll(filters?: {
    search?: string;
    category?: string;
    activeOnly?: boolean;
  }): Promise<Costume[]> {
    const where: Record<string, unknown> = {};
    if (filters?.activeOnly) {
      where.active = true;
    }
    if (filters?.category && filters.category !== 'ALL') {
      where.category = filters.category;
    }
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { code: { contains: filters.search, mode: 'insensitive' } },
        { category: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return prisma.costume.findMany({
      where,
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async findById(id: string): Promise<Costume | null> {
    return prisma.costume.findUnique({ where: { id } });
  }

  async listCategories(): Promise<string[]> {
    const rows = await prisma.costume.findMany({
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    const defaults = ['Superhéroes', 'Princesas', 'Típicos', 'Terror', 'Infantil', 'Animales', 'General'];
    const merged = new Set([...defaults, ...rows.map((r) => r.category)]);
    return Array.from(merged);
  }

  async create(input: CreateCostumeInput): Promise<Costume> {
    return prisma.costume.create({
      data: {
        code: input.code,
        name: input.name,
        category: input.category,
        size: input.size,
        standardPieces: input.standardPieces,
        piecesDescription: input.piecesDescription ?? null,
        suggestedPrice: input.suggestedPrice,
        stockTotal: input.stockTotal,
        stockAvailable: input.stockTotal,
      },
    });
  }

  async update(id: string, input: UpdateCostumeInput): Promise<Costume> {
    return prisma.costume.update({
      where: { id },
      data: input,
    });
  }

  async adjustAvailableStock(id: string, delta: number): Promise<void> {
    await prisma.costume.update({
      where: { id },
      data: {
        stockAvailable: {
          increment: delta,
        },
      },
    });
  }
}
