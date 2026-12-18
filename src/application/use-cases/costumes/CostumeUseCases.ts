import { Costume } from '@/domain/entities/types';
import { NotFoundError, ValidationError } from '@/domain/errors/DomainError';
import {
  CreateCostumeInput,
  ICostumeRepository,
  UpdateCostumeInput,
} from '@/domain/repositories/ICostumeRepository';
import { IAuditLogRepository } from '@/domain/repositories/IFinanceRepository';

export class CostumeUseCases {
  constructor(
    private readonly costumeRepo: ICostumeRepository,
    private readonly auditRepo: IAuditLogRepository
  ) {}

  async listCostumes(filters?: { search?: string; category?: string; activeOnly?: boolean }): Promise<Costume[]> {
    return this.costumeRepo.findAll(filters);
  }

  async listCategories(): Promise<string[]> {
    return this.costumeRepo.listCategories();
  }

  async createCostume(input: CreateCostumeInput): Promise<Costume> {
    const name = input.name?.trim();
    const category = input.category?.trim() || 'General';
    const size = input.size?.trim() || 'Única';

    if (!name) throw new ValidationError('El nombre del disfraz es obligatorio.');
    if (input.standardPieces < 1) throw new ValidationError('El número de piezas debe ser al menos 1.');
    if (input.suggestedPrice < 0) throw new ValidationError('El precio sugerido no puede ser negativo.');
    if (input.stockTotal < 1) throw new ValidationError('El stock total debe ser al menos 1.');

    const code =
      input.code?.trim() ||
      `DIS-${Date.now().toString(36).toUpperCase().slice(-5)}`;

    const created = await this.costumeRepo.create({
      ...input,
      code,
      name,
      category,
      size,
      piecesDescription: input.piecesDescription?.trim() || null,
    });

    await this.auditRepo.log({
      entityType: 'Costume',
      entityId: created.id,
      action: 'CREATE',
      summary: `Disfraz agregado: ${created.name} (${created.category}, ${created.standardPieces} piezas)`,
    });

    return created;
  }

  async updateCostume(id: string, input: UpdateCostumeInput): Promise<Costume> {
    const existing = await this.costumeRepo.findById(id);
    if (!existing) throw new NotFoundError('Disfraz no encontrado.');

    const updated = await this.costumeRepo.update(id, input);
    await this.auditRepo.log({
      entityType: 'Costume',
      entityId: updated.id,
      action: 'UPDATE',
      summary: `Disfraz actualizado: ${updated.name}`,
    });
    return updated;
  }
}
