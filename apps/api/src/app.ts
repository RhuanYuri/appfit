import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { ZodError } from 'zod';
import { env } from './config/env.js';
import { authRoutes } from './modules/auth/routes.js';
import { calendarRoutes } from './modules/calendar/routes.js';
import { exercisesRoutes } from './modules/exercises/routes.js';
import { gamificationRoutes } from './modules/gamification/routes.js';
import { gymsRoutes } from './modules/gyms/routes.js';
import { measurementsRoutes } from './modules/measurements/routes.js';
import { notificationsRoutes } from './modules/notifications/routes.js';
import { reportsRoutes } from './modules/reports/routes.js';
import { sessionsRoutes } from './modules/sessions/routes.js';
import { syncRoutes } from './modules/sync/routes.js';
import { usersRoutes } from './modules/users/routes.js';
import { workoutsRoutes } from './modules/workouts/routes.js';
import { AppError } from './plugins/auth.js';

export async function buildApp(options?: { logger?: boolean }) {
  const app = Fastify({
    logger:
      options?.logger === false
        ? false
        : {
            redact: [
              'req.headers.authorization',
              'req.body.password',
              'req.body.newPassword',
              'req.body.refreshToken',
              'req.body.phone',
              'req.body.weightKg',
            ],
          },
  });

  await app.register(helmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production',
  });

  await app.register(cors, {
    origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'ngrok-skip-browser-warning',
      'x-client-platform',
    ],
  });

  await app.register(rateLimit, {
    max: 300,
    timeWindow: '1 minute',
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'PulsoFit API',
        description: 'API REST centralizada para gerenciamento de treinos e acompanhamento esportivo.',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: error.errors[0]?.message ?? 'Dados inválidos.',
        issues: error.errors,
      });
    }
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
        details: error.details,
      });
    }
    if ((error as { statusCode?: number }).statusCode === 429) {
      return reply.status(429).send({
        error: 'RATE_LIMIT',
        message: 'Muitas requisições em sequência. Aguarde um instante.',
      });
    }
    app.log.error(error);
    return reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno inesperado.',
    });
  });

  app.get('/health', async () => ({ status: 'ok', service: 'pulsofit-api' }));

  await app.register(
    async (v1) => {
      await v1.register(authRoutes);
      await v1.register(usersRoutes);
      await v1.register(exercisesRoutes);
      await v1.register(workoutsRoutes);
      await v1.register(calendarRoutes);
      await v1.register(sessionsRoutes);
      await v1.register(reportsRoutes);
      await v1.register(measurementsRoutes);
      await v1.register(gymsRoutes);
      await v1.register(gamificationRoutes);
      await v1.register(notificationsRoutes);
      await v1.register(syncRoutes);
    },
    { prefix: '/api/v1' },
  );

  return app;
}
