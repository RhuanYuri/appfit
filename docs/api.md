# Referência da API REST — PulsoFit (`/api/v1`)

Documentação interativa disponível via Swagger UI em `/docs` e especificação OpenAPI JSON em `/docs/json` ao iniciar o servidor (`apps/api`).

## 1. Autenticação e Sessão
- `POST /api/v1/auth/register` — Cadastro simples (`fullName`, `email`, `phone`, `password`, opcionais `heightCm`, `weightKg`, `isTeenAccount`).
- `POST /api/v1/auth/login` — Autenticação com retorno de `accessToken`, `refreshToken` e dados do usuário.
- `POST /api/v1/auth/refresh` — Rotação segura de refresh token com detecção de reuso.
- `POST /api/v1/auth/logout` — Revoga o refresh token atual.
- `POST /api/v1/auth/forgot-password` — Gera token temporário de recuperação.
- `POST /api/v1/auth/reset-password` — Redefine senha usando token válido.

## 2. Usuários e Privacidade (LGPD)
- `GET /api/v1/users/me` — Perfil completo e preferências.
- `PATCH /api/v1/users/me/profile` — Atualiza nome, telefone, avatar, altura e peso inicial.
- `PATCH /api/v1/users/me/preferences` — Unidades (`kg`/`lb`, `cm`/`in`, `km`/`mi`), tema, movimento reduzido, som/háptico, notificações, modo de gamificação e consentimentos LGPD.
- `GET /api/v1/users/me/export` — Exportação completa de dados pessoais em JSON.
- `DELETE /api/v1/users/me` — Exclusão definitiva da conta (confirmação de senha).

## 3. Biblioteca de Exercícios
- `GET /api/v1/exercises` — Busca por texto (`q`), categoria (`category`), grupo muscular (`muscleGroup`), equipamento (`equipment`) e escopo (`all` | `mine`).
- `GET /api/v1/exercises/muscle-groups` — Lista todos os grupos musculares.
- `POST /api/v1/exercises` — Cria exercício personalizado (privado por padrão).
- `PATCH /api/v1/exercises/:id` — Atualiza exercício próprio.
- `DELETE /api/v1/exercises/:id` — Remove exercício próprio.

## 4. Modelos de Treino
- `GET /api/v1/workouts` — Lista treinos do usuário (ativos ou arquivados `?archived=true`).
- `POST /api/v1/workouts` — Cria modelo de treino com lista de exercícios configurados.
- `GET /api/v1/workouts/:id` — Detalhes do modelo com exercícios ordenados.
- `PATCH /api/v1/workouts/:id` — Atualiza metadados, reordena ou substitui exercícios.
- `POST /api/v1/workouts/:id/duplicate` — Duplica um treino existente.
- `POST /api/v1/workouts/:id/archive` — Arquiva ou desarquiva treino.
- `DELETE /api/v1/workouts/:id` — Exclui modelo (preservando sessões históricas).

## 5. Calendário
- `GET /api/v1/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD` — Retorna agendamentos expandidos (incluindo recorrência semanal), sessões realizadas e dias de descanso com status visual calculado.
- `POST /api/v1/calendar/schedules` — Agenda treino único, recorrente ou dia de descanso.
- `PATCH /api/v1/calendar/schedules/:id` — Reagenda ou altera observações.
- `DELETE /api/v1/calendar/schedules/:id` — Remove agendamento.

## 6. Sessões de Execução
- `GET /api/v1/sessions` — Lista histórico de sessões com filtros (`from`, `to`, `templateId`, `gymId`, `status`).
- `POST /api/v1/sessions` — Inicia sessão (a partir de um `templateId` ou treino livre avulso), incluindo últimas cargas/reps de referência por exercício.
- `GET /api/v1/sessions/:id` — Detalhe completo da sessão, exercícios, séries e descansos.
- `PATCH /api/v1/sessions/:id` — Atualiza status (`in_progress`, `paused`, `completed`, `completed_partial`), academia ou observações.
- `POST /api/v1/sessions/:id/exercises` — Adiciona ou substitui exercício durante a execução.
- `PATCH /api/v1/sessions/:id/exercises/:sessionExerciseId` — Atualiza timer/observações/status do exercício.
- `PUT /api/v1/sessions/:id/exercises/:sessionExerciseId/sets` — Upsert de séries (`workout_sets`).
- `POST /api/v1/sessions/:id/exercises/:sessionExerciseId/rests` — Registra intervalo de descanso (`rest_records`).

## 7. Relatórios e Evolução
- `GET /api/v1/reports/overview` — Frequência, consistência, distribuição por grupo muscular, duração média e descanso médio com filtros (`from`, `to`, `exerciseId`, `templateId`, `gymId`).
- `GET /api/v1/reports/exercise-progression?exerciseId=...` — Evolução de carga, volume e recordes pessoais do próprio usuário ao longo do tempo.

## 8. Peso e Medidas Corporais (Opcional e Privado)
- `GET /api/v1/measurements/summary` — Últimos valores de peso/medidas, status de lembrete de 30 dias e histórico.
- `POST /api/v1/measurements/weight` — Registra peso (exige consentimento e confirmação).
- `POST /api/v1/measurements/body` — Registra medidas corporais opcionais.
- `POST /api/v1/measurements/reminder-action` — Adia (`snooze_7d`), ignora (`dismiss`) ou desativa (`disable`) o lembrete.

## 9. Academias e Localização
- `GET /api/v1/gyms` — Busca unidades por nome/bairro/cidade/rede (`q`, `city`, `neighborhood`, `chainSlug`), com cálculo opcional de distância quando `lat`/`lng` são enviados pontualmente pelo cliente.
- `POST /api/v1/gyms` — Cadastra academia manual ou local personalizado (ex.: Casa).
- `POST /api/v1/gyms/:id/favorite` — Marca/desmarca academia favorita.
- `GET /api/v1/gyms/:id/sessions` — Histórico de sessões realizadas naquela academia.

## 10. Gamificação e Notificações
- `GET /api/v1/gamification/summary` — XP total, nível atual, título, semanas consistentes, conquistas e metas pessoais.
- `POST /api/v1/gamification/goals` / `PATCH /api/v1/gamification/goals/:id` / `DELETE /api/v1/gamification/goals/:id` — Gerenciamento de metas pessoais flexíveis.
- `GET /api/v1/notifications` / `PATCH /api/v1/notifications/:id/read` — Central de notificações.

## 11. Sincronização Offline
- `POST /api/v1/sync/push` — Processa lote de mutações offline com deduplicação por `clientMutationId`.
- `GET /api/v1/sync/pull?since=ISO8601` — Retorna deltas sincronizados do usuário.
