import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const SYNC_FILE = path.join(process.cwd(), 'sync_store.json');

// Helper to read/write state safely
function getSyncState() {
  try {
    if (fs.existsSync(SYNC_FILE)) {
      const data = fs.readFileSync(SYNC_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error("Error reading sync state:", e);
  }
  return {};
}

function setSyncState(state: any) {
  try {
    fs.writeFileSync(SYNC_FILE, JSON.stringify(state));
  } catch (e) {
    console.error("Error writing sync state:", e);
  }
}

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const session = searchParams.get('session');
  if (!session) return NextResponse.json({ error: 'No session' }, { status: 400 });

  const state = getSyncState();
  return NextResponse.json({ success: true, data: state[session] || null });
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const { session, action, payload, clear } = body;
    if (!session) return NextResponse.json({ error: 'No session' }, { status: 400 });

    const state = getSyncState();

    if (clear) {
      delete state[session];
    } else {
      state[session] = {
        action,
        payload,
        timestamp: Date.now()
      };
      
      // Cleanup old sessions (older than 1 hour)
      const now = Date.now();
      for (const key in state) {
        if (state[key].timestamp && now - state[key].timestamp > 3600000) {
          delete state[key];
        }
      }
    }

    setSyncState(state);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Sync API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
