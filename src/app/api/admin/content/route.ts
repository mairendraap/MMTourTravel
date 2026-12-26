import { randomBytes } from 'crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { defaultPackages } from '@/content/packages';
import { destinations } from '@/content/destinations';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { contentSpecs, isListSection, LISTS, type ContentSection, type ContentValues, type ListSection } from '@/lib/content/fields';
import { CONTENT_TAG, readSiteContent, saveContent } from '@/lib/content/sheet-content';
import { VISIBILITY, type SiteContent } from '@/lib/content/site-content';
import { bankAccount } from '@/lib/orders/payment';
import { cleanContent, ContentInputError } from '@/lib/content/validate';

export const dynamic = 'force-dynamic';

/** Data bawaan di kode. Kalau dihapus, statusnya dicatat supaya tidak muncul lagi. */
const BUILT_IN: Record<ListSection, string[]> = {
  package: defaultPackages.map((item) => item.id),
  destination: destinations.map((item) => item.id),
  bundle: [],
};

const parseSection = (value: unknown) => {
  if (!Object.hasOwn(contentSpecs, String(value))) throw new ContentInputError('Bagian tidak dikenal.');
  return value as ContentSection;
};

/** Landing tidak boleh kosong, jadi data terakhir yang tampil tidak bisa disembunyikan atau dihapus. */
const assertOthersVisible = (content: SiteContent, section: ListSection, id: string | undefined) => {
  const others = content.all[section].filter((item) => item.id !== id && !item.hidden).length;
  if (others < LISTS[section].min) throw new ContentInputError(`Sisakan minimal satu ${contentSpecs[section].label.toLowerCase()} yang tampil.`);
};

const respond = async (action: () => Promise<unknown>) => {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    await action();
    revalidateTag(CONTENT_TAG, { expire: 0 });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof ContentInputError) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    console.error('Gagal menyimpan isi landing:', error);
    return NextResponse.json({ success: false, error: 'Belum tersimpan. Coba lagi sebentar.' }, { status: 502 });
  }
};

/** Data usaha untuk nota dan tagihan di dashboard. */
export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const [{ contact }, bank] = await Promise.all([readSiteContent(), bankAccount()]);
    return NextResponse.json({ success: true, business: { address: contact.address, phone: contact.whatsapp.label, signer: contact.signer, bank } });
  } catch (error) {
    console.error('Gagal membaca data usaha:', error);
    return NextResponse.json({ success: false, error: 'Data usaha belum bisa dibaca.' }, { status: 502 });
  }
}

/** Menyimpan satu data. Tanpa `id` di bagian berupa daftar berarti data baru. Tanya jawab dikirim utuh lewat `items`. */
export const PUT = (request: Request) =>
  respond(async () => {
    const { section: rawSection, id, values, items } = await request.json().catch(() => ({}));
    const section = parseSection(rawSection);

    if (section === 'faq') {
      if (!Array.isArray(items) || items.length < 1 || items.length > 30) throw new ContentInputError('Tanya jawab harus berisi 1 sampai 30 pertanyaan.');
      return saveContent('faq', items.map((item, index) => ({ id: String(index + 1), values: cleanContent('faq', item) })), true);
    }

    const clean = cleanContent(section, values);
    if (!isListSection(section)) return saveContent(section, [{ id: 'utama', values: clean }]);

    return saveContent(section, (current) => {
      const list = current.all[section];
      const { prefix, max } = LISTS[section];
      if (id === undefined && list.length >= max) throw new ContentInputError(`Maksimal ${max} ${contentSpecs[section].label.toLowerCase()}. Hapus salah satu dulu.`);
      if (id !== undefined && !list.some((item) => item.id === id)) throw new ContentInputError('Data ini sudah dihapus. Muat ulang halaman.');
      if (!BUILT_IN[section].includes(id) && !clean.photo.id) throw new ContentInputError('Unggah fotonya dulu.');
      if (clean.visible.id === VISIBILITY.hidden) assertOthersVisible(current, section, id);
      return [{ id: id ?? `${prefix}-${randomBytes(3).toString('hex')}`, values: clean }];
    });
  });

/** Menghapus satu paket wisata, paket alat, atau tempat ikonik. */
export const DELETE = (request: Request) =>
  respond(async () => {
    const { section: rawSection, id } = await request.json().catch(() => ({}));
    const section = parseSection(rawSection);
    if (!isListSection(section)) throw new ContentInputError('Bagian ini tidak bisa dihapus.');
    return saveContent(section, (current) => {
      if (!current.all[section].some((item) => item.id === id)) throw new ContentInputError('Data ini sudah dihapus. Muat ulang halaman.');
      assertOthersVisible(current, section, id);
      const values: ContentValues = BUILT_IN[section].includes(id) ? { visible: { id: VISIBILITY.deleted, en: '' } } : {};
      return [{ id, values }];
    });
  });
