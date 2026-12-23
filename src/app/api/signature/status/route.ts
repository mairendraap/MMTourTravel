import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { signatureSessions, cleanupSessions } from '@/utils/signature-store';

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');

  if (!sessionId) {
    return NextResponse.json({ success: false, error: 'Missing sessionId' }, { status: 400 });
  }

  // Initialize session if not exists
  if (!signatureSessions.has(sessionId)) {
    cleanupSessions();
    signatureSessions.set(sessionId, {
      status: 'pending',
      createdAt: Date.now()
    });
  }

  const session = signatureSessions.get(sessionId);

  return NextResponse.json({ success: true, session });
}
