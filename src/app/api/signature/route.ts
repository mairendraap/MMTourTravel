import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { signatureSessions, cleanupSessions } from '@/utils/signature-store';

export async function POST(request: Request) {
  try {
    const { sessionId, base64Data } = await request.json();

    if (!sessionId || !base64Data) {
      return NextResponse.json({ success: false, error: 'Missing parameters' }, { status: 400 });
    }

    // Save image to disk
    const base64String = base64Data.split(',')[1] || base64Data;
    const buffer = Buffer.from(base64String, 'base64');
    
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    const filename = `signature_${sessionId}_${Date.now()}.png`;
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, buffer);
    
    const signatureUrl = `/uploads/${filename}`;

    // Update session
    cleanupSessions(); // Clean old sessions to avoid memory leak
    signatureSessions.set(sessionId, {
      status: 'completed',
      signatureUrl,
      createdAt: Date.now()
    });

    return NextResponse.json({ success: true, signatureUrl });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
