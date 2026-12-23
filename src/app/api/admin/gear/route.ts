import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { createGear, deleteGear, listGearForEdit, updateGear } from '@/lib/catalog/edit-catalog';
import { CATALOG_TAG } from '@/lib/catalog/sheet-catalog';
import { ContentInputError } from '@/lib/content/validate';

export const dynamic = 'force-dynamic';

const failed = (error: unknown) => {
  if (error instanceof ContentInputError) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  console.error('Gagal memproses katalog alat:', error);
  return NextResponse.json({ success: false, error: 'Belum berhasil. Coba lagi sebentar.' }, { status: 502 });
};

/** Mode admin di landing: daftar alat beserta unitnya. */
export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    return NextResponse.json({ success: true, gear: await listGearForEdit() });
  } catch (error) {
    return failed(error);
  }
}

const change = (action: (input: Record<string, unknown>) => Promise<void>) => async (request: Request) => {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    await action((await request.json().catch(() => null)) ?? {});
    revalidateTag(CATALOG_TAG, { expire: 0 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return failed(error);
  }
};

export const POST = change(createGear);
export const PUT = change(updateGear);
export const DELETE = change((input) => deleteGear(input.id));
