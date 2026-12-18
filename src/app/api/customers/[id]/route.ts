import { NextResponse } from 'next/server';
import { container } from '@/infrastructure/container';
import { handleApiError, requireAdmin } from '@/app/api/_utils/handleError';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const customer = await container.customerUseCases.updateCustomer(id, body);
    return NextResponse.json({ customer });
  } catch (error) {
    return handleApiError(error);
  }
}
