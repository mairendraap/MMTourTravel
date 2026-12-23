import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { contentSpecs, type ContentSection } from '@/lib/content/fields';
import { CONTENT_TAG, saveContent } from '@/lib/content/sheet-content';
import { buildContent } from '@/lib/content/site-content';
import { cleanContent, ContentInputError } from '@/lib/content/validate';

export const dynamic = 'force-dynamic';

const defaults = buildContent({ catalog: [], rows: [] });
const KNOWN_IDS: Record<Exclude<ContentSection, 'faq'>, string[]> = {
  package: defaults.packages.map((item) => item.id),
  bundle: defaults.bundles.map((item) => item.id),
  destination: defaults.destinations.map((item) => item.id),
  contact: ['utama'],
};

/** Mode admin di landing: menyimpan satu bagian, atau seluruh daftar tanya jawab lewat `items`. */
export async function PUT(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const { section, id, values, items } = await request.json().catch(() => ({}));
    if (!Object.hasOwn(contentSpecs, String(section))) throw new ContentInputError('Bagian tidak dikenal.');

    if (section === 'faq') {
      if (!Array.isArray(items) || items.length < 1 || items.length > 30) throw new ContentInputError('Tanya jawab harus berisi 1 sampai 30 pertanyaan.');
      await saveContent('faq', items.map((item, index) => ({ id: String(index + 1), values: cleanContent('faq', item) })), true);
    } else {
      if (!KNOWN_IDS[section as keyof typeof KNOWN_IDS].includes(id)) throw new ContentInputError('Data tidak dikenal.');
      await saveContent(section, [{ id, values: cleanContent(section, values) }]);
    }
    revalidateTag(CONTENT_TAG, { expire: 0 });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof ContentInputError) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    console.error('Gagal menyimpan isi landing:', error);
    return NextResponse.json({ success: false, error: 'Belum tersimpan. Coba lagi sebentar.' }, { status: 502 });
  }
}
