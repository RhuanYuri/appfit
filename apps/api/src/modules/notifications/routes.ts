import { and, desc, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import { notifications } from '../../db/schema.js';
import { requireAuth } from '../../plugins/auth.js';

export async function notificationsRoutes(app: FastifyInstance) {
  app.get(
    '/notifications',
    {
      preHandler: requireAuth,
      schema: { tags: ['Notifications'], summary: 'Listar notificações do usuário' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const items = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .limit(50);

      return { items };
    },
  );

  app.patch(
    '/notifications/:id/read',
    {
      preHandler: requireAuth,
      schema: { tags: ['Notifications'], summary: 'Marcar notificação como lida' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };

      await db
        .update(notifications)
        .set({ readAt: new Date() })
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));

      return { ok: true };
    },
  );
}
