import { Customer, CustomerStatus } from '../entities/types';

export interface CreateCustomerInput {
  fullName: string;
  documentId?: string | null;
  phone: string;
  secondaryPhone?: string | null;
  address: string;
  addressReference?: string | null;
  notes?: string | null;
}

export interface UpdateCustomerInput {
  fullName?: string;
  documentId?: string | null;
  phone?: string;
  secondaryPhone?: string | null;
  address?: string;
  addressReference?: string | null;
  notes?: string | null;
  status?: CustomerStatus;
}

export interface ICustomerRepository {
  findAll(search?: string): Promise<Customer[]>;
  findById(id: string): Promise<Customer | null>;
  findByPhoneOrDocument(phone: string, documentId?: string | null): Promise<Customer | null>;
  create(input: CreateCustomerInput): Promise<Customer>;
  update(id: string, input: UpdateCustomerInput): Promise<Customer>;
}
