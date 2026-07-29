import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const res = await fetch('http://localhost:3001/logout', { method: 'POST' });
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
