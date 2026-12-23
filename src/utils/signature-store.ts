// Helper to store temporary signature sessions in memory.
// This works because the Next.js dev server runs in a single Node.js process (or we can use globalThis to prevent hot-reload wipes)

type SignatureSession = {
  status: 'pending' | 'completed';
  signatureUrl?: string;
  createdAt: number;
};

// Use globalThis to preserve cache across hot reloads in development
const globalForSignatures = globalThis as unknown as {
  signatureSessions: Map<string, SignatureSession>;
};

export const signatureSessions = globalForSignatures.signatureSessions || new Map<string, SignatureSession>();

// Juga di production, supaya kedua route tanda tangan pasti memakai Map yang sama.
globalForSignatures.signatureSessions = signatureSessions;

/** Bagian acak membuat link tanda tangan tidak bisa ditebak dari nomor pesanan. */
export const newSignatureSessionId = (orderId: string) => {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${orderId || 'TEMP'}_${random}`;
};

/** Link tanda tangan berlaku satu jam. */
export const cleanupSessions = () => {
  const now = Date.now();
  for (const [key, session] of signatureSessions.entries()) {
    if (now - session.createdAt > 3600000) {
      signatureSessions.delete(key);
    }
  }
};
