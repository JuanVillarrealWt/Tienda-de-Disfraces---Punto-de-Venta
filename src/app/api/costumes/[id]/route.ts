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
    const costume = await container.costumeUseCases.updateCostume(id, {
      name: body.name,
      category: body.category,
      size: body.size,
      standardPieces: body.standardPieces != null ? Number(body.standardPieces) : undefined,
      piecesDescription: body.piecesDescription,
      suggestedPrice: body.suggestedPrice != null ? Number(body.suggestedPrice) : undefined,
      stockTotal: body.stockTotal != null ? Number(body.stockTotal) : undefined,
      stockAvailable: body.stockAvailable != null ? Number(body.stockAvailable) : undefined,
      active: body.active,
    });
    return NextResponse.json({ costume });
  } catch (error) {
    return handleApiError(error);
  }
}
