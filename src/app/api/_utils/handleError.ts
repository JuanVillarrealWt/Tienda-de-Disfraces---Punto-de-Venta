import { NextResponse } from 'next/server';
import {
  BusinessRuleError,
  DomainError,
  NotFoundError,
  ValidationError,
} from '@/domain/errors/DomainError';
import { isAdminAuthenticated } from '@/infrastructure/auth/adminAuth';

export async function requireAdmin(): Promise<NextResponse | null> {
  const ok = await isAdminAuthenticated();
  if (!ok) {
    return NextResponse.json(
      { error: 'Sesión no iniciada. Ingresa tu PIN de administradora.' },
      { status: 401 }
    );
  }
  return null;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
  }
  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 404 });
  }
  if (error instanceof BusinessRuleError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 409 });
  }
  if (error instanceof DomainError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
  }

  console.error('[API Error]', error);
  const message =
    error instanceof Error ? error.message : 'Ocurrió un error inesperado en el servidor.';
  return NextResponse.json({ error: message }, { status: 500 });
}
