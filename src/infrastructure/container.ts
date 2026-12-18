import { CostumeUseCases } from '@/application/use-cases/costumes/CostumeUseCases';
import { CustomerUseCases } from '@/application/use-cases/customers/CustomerUseCases';
import { FinanceUseCases } from '@/application/use-cases/finance/FinanceUseCases';
import { ParseRentalFromChatUseCase } from '@/application/use-cases/rentals/ParseRentalFromChatUseCase';
import { RentalUseCases } from '@/application/use-cases/rentals/RentalUseCases';
import { GeminiRentalParser } from '@/infrastructure/ai/GeminiRentalParser';
import { PrismaCostumeRepository } from '@/infrastructure/database/PrismaCostumeRepository';
import { PrismaCustomerRepository } from '@/infrastructure/database/PrismaCustomerRepository';
import {
  PrismaAuditLogRepository,
  PrismaFinanceRepository,
} from '@/infrastructure/database/PrismaFinanceRepository';
import { PrismaRentalRepository } from '@/infrastructure/database/PrismaRentalRepository';

const customerRepo = new PrismaCustomerRepository();
const costumeRepo = new PrismaCostumeRepository();
const rentalRepo = new PrismaRentalRepository();
const financeRepo = new PrismaFinanceRepository();
const auditRepo = new PrismaAuditLogRepository();
const aiParser = new GeminiRentalParser();

export const container = {
  customerUseCases: new CustomerUseCases(customerRepo, auditRepo),
  costumeUseCases: new CostumeUseCases(costumeRepo, auditRepo),
  rentalUseCases: new RentalUseCases(
    rentalRepo,
    customerRepo,
    costumeRepo,
    financeRepo,
    auditRepo
  ),
  financeUseCases: new FinanceUseCases(financeRepo, auditRepo),
  parseRentalUseCase: new ParseRentalFromChatUseCase(aiParser),
};
