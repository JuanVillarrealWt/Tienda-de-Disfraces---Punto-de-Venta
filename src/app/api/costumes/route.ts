import { NextResponse } from 'next/server';
import { container } from '@/infrastructure/container';
import { handleApiError, requireAdmin } from '@/app/api/_utils/handleError';

export async function GET(req: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const category = searchParams.get('category') || undefined;
    const [costumes, categories] = await Promise.all([
      container.costumeUseCases.listCostumes({ search, category, activeOnly: true }),
      container.costumeUseCases.listCategories(),
    ]);
    return NextResponse.json({ costumes, categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const body = await req.json();
    const costume = await container.costumeUseCases.createCostume({
      code: body.code || '',
      name: body.name,
      category: body.category,
      size: body.size || 'Única',
      standardPieces: Number(body.standardPieces || 1),
      piecesDescription: body.piecesDescription,
      suggestedPrice: Number(body.suggestedPrice || 0),
      stockTotal: Number(body.stockTotal || 1),
    });
    return NextResponse.json({ costume }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
