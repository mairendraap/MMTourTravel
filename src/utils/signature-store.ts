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

if (process.env.NODE_ENV !== 'production') {
  globalForSignatures.signatureSessions = signatureSessions;
}

// Optional cleanup for old sessions (e.g., > 1 hour)
export const cleanupSessions = () => {
  const now = Date.now();
  for (const [key, session] of signatureSessions.entries()) {
    if (now - session.createdAt > 3600000) {
      signatureSessions.delete(key);
    }
  }
};
