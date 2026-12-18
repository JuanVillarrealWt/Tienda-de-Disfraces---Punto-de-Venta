import { Costume } from '../entities/types';

export interface CreateCostumeInput {
  code: string;
  name: string;
  category: string;
  size: string;
  standardPieces: number;
  piecesDescription?: string | null;
  suggestedPrice: number;
  stockTotal: number;
}

export interface UpdateCostumeInput {
  name?: string;
  category?: string;
  size?: string;
  standardPieces?: number;
  piecesDescription?: string | null;
  suggestedPrice?: number;
  stockTotal?: number;
  stockAvailable?: number;
  active?: boolean;
}

export interface ICostumeRepository {
  findAll(filters?: { search?: string; category?: string; activeOnly?: boolean }): Promise<Costume[]>;
  findById(id: string): Promise<Costume | null>;
  listCategories(): Promise<string[]>;
  create(input: CreateCostumeInput): Promise<Costume>;
  update(id: string, input: UpdateCostumeInput): Promise<Costume>;
  adjustAvailableStock(id: string, delta: number): Promise<void>;
}
