import { NextResponse } from 'next/server';
import { saveUpload } from '@/lib/uploads';
import { signatureSessions, cleanupSessions } from '@/utils/signature-store';

export async function POST(request: Request) {
  try {
    const { sessionId, base64Data } = await request.json();

    // Halaman ini dibuka pelanggan tanpa login, jadi hanya sesi yang baru dibuka kasir dan belum diisi yang diterima.
    cleanupSessions();
    if (typeof sessionId !== 'string' || signatureSessions.get(sessionId)?.status !== 'pending') {
      return NextResponse.json({ success: false, error: 'Link tanda tangan sudah tidak berlaku. Minta kasir membuat QR baru.' }, { status: 403 });
    }
    if (typeof base64Data !== 'string' || !base64Data.startsWith('data:image/png;base64,') || base64Data.length > 2_000_000) {
      return NextResponse.json({ success: false, error: 'Gambar tanda tangan tidak valid.' }, { status: 400 });
    }

    // Save image to disk
    const signatureUrl = saveUpload(`signature_${sessionId}_${Date.now()}.png`, base64Data);

    // Update session
    signatureSessions.set(sessionId, {
      status: 'completed',
      signatureUrl,
      createdAt: Date.now()
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Gagal menyimpan tanda tangan:', error);
    return NextResponse.json({ success: false, error: 'Tanda tangan belum tersimpan. Coba lagi.' }, { status: 500 });
  }
}
