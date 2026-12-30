import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyAccessToken } from '../utils/crypto.js';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code: string = 'APP_ERROR',
    public details?: unknown,
  ) {
    super(message);
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: {
      id: string;
      email: string;
    };
  }
}

export async function requireAuth(request: FastifyRequest, _reply: FastifyReply) {
  const header = request.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'Autenticação necessária.', 'UNAUTHORIZED');
  }
  const token = header.slice(7).trim();
  try {
    const verified = await verifyAccessToken(token);
    request.authUser = { id: verified.sub, email: verified.email };
  } catch {
    throw new AppError(401, 'Sessão expirada ou token inválido.', 'INVALID_TOKEN');
  }
}
