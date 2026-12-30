# Arquitetura da Plataforma PulsoFit

## 1. Visão Geral

A plataforma **PulsoFit** é um ecossistema completo de gerenciamento de treinos e acompanhamento esportivo composto por:

1. **API REST Centralizada (`apps/api`)** — Node.js 24, TypeScript, Fastify, Drizzle ORM, PostgreSQL 17, Zod e OpenAPI/Swagger.
2. **Aplicação Web (`apps/web`)** — React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, React Hook Form, Zod, IndexedDB + Service Worker (PWA offline-capable) e mapas Leaflet/OpenStreetMap.
3. **Aplicativo Mobile (`apps/mobile`)** — React Native, Expo, Expo Router, TypeScript, TanStack Query, Expo SQLite (offline-first com fila de sincronização), `expo-haptics`, `expo-av` / `expo-audio`, `expo-notifications` e `expo-location` (opt-in sob demanda).
4. **Pacotes Compartilhados (`packages/*`)**:
   - `@pulsofit/shared` (`packages/shared`): Schemas Zod canônicos, tipos TypeScript, constantes de domínio (categorias de exercícios, grupos musculares, gamificação, níveis, conquistas), lógica pura de consistência/XP/conversão de unidades e utilitários de tempo.
   - `@pulsofit/ui` (`packages/ui`): Design Tokens (Apple HIG + Material + WCAG 2.2 AA), paleta clara/escura, tipografia, espaçamentos e definições de tema reutilizáveis entre Web e Mobile.
   - `@pulsofit/config` (`packages/config`): Configurações compartilhadas de TypeScript (`tsconfig.base.json`).

```
                      ┌─────────────────────────────────┐
                      │         @pulsofit/shared        │
                      │  Zod schemas · Types · Domain   │
                      └──────────┬──────────┬───────────┘
                                 │          │
        ┌────────────────────────▼──┐    ┌──▼────────────────────────┐
        │         apps/api          │    │       @pulsofit/ui        │
        │  Fastify + Drizzle + PG   │    │  Design Tokens & Themes   │
        └──────────▲──────────▲─────┘    └──┬─────────────────────┬──┘
                   │          │             │                     │
      HTTPS / REST │          │ REST + Sync │                     │
                   │          │             ▼                     ▼
        ┌──────────┴───┐   ┌──┴─────────────────┐       ┌──────────────────┐
        │   apps/web   │   │    apps/mobile     │       │  Offline Layer   │
        │ React + Vite │   │ Expo + Expo Router │       │ IndexedDB/SQLite │
        │  PWA + SW    │   │  Haptics + Audio   │       │  UUID + Outbox   │
        └──────────────┘   └────────────────────┘       └──────────────────┘
```

## 2. Arquitetura Modular da API (`apps/api`)

Organizada por domínios de negócio (`src/modules/<domain>`), seguindo separação clara de responsabilidades (**Route/Controller → Service → Repository/Drizzle**):

- **`auth`**: Registro simples, login, rotação de refresh tokens (`refresh_tokens`), recuperação/redefinição de senha com tokens temporários de uso único, logout e revogação de sessões.
- **`users`**: Perfil, foto de perfil (upload seguro ou avatar URL validado), preferências de notificação, unidades de medida (`kg`/`lb`, `cm`/`in`), configurações de gamificação (redução/desativação), exportação LGPD (JSON completo) e exclusão de conta.
- **`exercises`**: Catálogo global (seed idempotente em PT-BR) + exercícios personalizados privados por usuário, busca por nome/sinônimos/grupo muscular/equipamento e categorias.
- **`workouts`**: Modelos de treino (`workout_templates`) com exercícios ordenados (`workout_template_exercises`), duplicação, substituição de exercício, reordenação (drag & drop) e arquivamento (`archived_at`).
- **`calendar`**: Agendamentos (`workout_schedules`), recorrência semanal, múltiplos treinos no dia, reagendamento, dias de descanso planejados e status visual calculado (planejado, em andamento, concluído, parcialmente concluído, descanso).
- **`sessions`**: Execução independente dos modelos (`workout_sessions`, `workout_session_exercises`, `workout_sets`, `rest_records`). Alterações em `workout_templates` nunca afetam sessões passadas porque cada sessão fotografa os dados do treino/exercício no momento da execução.
- **`reports`**: Agregações SQL seguras para progressão de carga por exercício, histórico de séries/reps/PR pessoal, frequência semanal/mensal, distribuição por grupo muscular e duração/descanso, com filtros por período, exercício, treino e academia.
- **`measurements`**: Área privada e opcional para peso (`weight_records`) e medidas corporais (`body_measurements`), completamente desacoplada da gamificação, com controle de consentimento e lembrete opcional de 30 dias.
- **`gyms`**: Redes de academias (`gym_chains`), unidades verificadas (ex.: Selfit São Luís/MA), locais personalizados do usuário, favoritos (`user_favorite_gyms`) e consulta de histórico de sessões por academia.
- **`gamification`**: Sistema ético de XP (`experience_transactions`), níveis (`user_levels`), conquistas (`achievements`, `user_achievements`), metas pessoais flexíveis (`personal_goals`) e consistência adaptada ao descanso.
- **`notifications`**: Central in-app de notificações (`notifications`), respeitando preferências do usuário, incluindo lembrete opcional de 30 dias para medidas e marcos positivos.
- **`sync`**: Endpoints idempotentes (`/sync/push`, `/sync/pull`) baseados em UUIDs gerados no cliente e controle de versão/timestamp para reconciliação offline-first.

## 3. Fluxos de Navegação

### Aplicativo Mobile (Expo Router)
Barra de navegação inferior com 5 abas principais:
1. **Início (`/(tabs)/index`)**: Saudação personalizada, próximo treino planejado, CTA grande para iniciar sessão, resumo de atividades recentes, progresso de metas pessoais, conquistas recentes e seletor rápido de academia.
2. **Treinos (`/(tabs)/workouts`)**: Lista de treinos ativos/arquivados, criação/edição com reordenação e seletor pesquisável de exercícios (+ criação inline).
3. **Calendário (`/(tabs)/calendar`)**: Visualizações mensal, semanal e diária, programação recorrente, dias de descanso e início rápido de sessão.
4. **Evolução (`/(tabs)/progress`)**: Relatórios de progressão de carga, frequência e tempo, além do acesso opcional e discreto a peso/medidas corporais e gamificação.
5. **Perfil (`/(tabs)/profile`)**: Dados pessoais, preferências de unidades, notificações, redução de gamificação, academias favoritas, exportação LGPD e exclusão de conta.

Rotas modais/dedicadas fora das abas:
- `/session/[id]`: Modo de execução do treino (botões grandes, uma mão, cronômetro de exercício e temporizador de descanso em segundo plano).
- `/gyms`: Mapa/lista de academias e cadastro manual.

### Aplicação Web (React + Vite)
Sidebar responsiva (colapsável em tablet/desktop e drawer acessível em mobile) com acesso direto a:
- **Dashboard** (`/`)
- **Meus Treinos** (`/workouts`)
- **Biblioteca de Exercícios** (`/exercises`)
- **Calendário** (`/calendar`)
- **Histórico** (`/history`)
- **Relatórios** (`/reports`)
- **Academias** (`/gyms`)
- **Conquistas** (`/achievements`)
- **Perfil** (`/profile`)
- **Configurações** (`/settings`)
- Rota dedicada de execução: `/session/:id` (tela limpa focada na execução com temporizadores e Wake Lock API quando suportada).

## 4. Decisões Arquiteturais Principais

- **Separação Modelo vs. Sessão**: `workout_sessions` armazena `template_id` (opcional/nullable com `ON DELETE SET NULL`) e cópias de `name_snapshot` e `exercise_name_snapshot`, garantindo integridade histórica imutável mesmo se o modelo for editado ou arquivado.
- **UUIDv4 gerado no cliente para entidades offline**: Sessões, séries, registros de descanso e treinos criados offline nascem com UUID válido, permitindo `UPSERT` idempotente no servidor sem colisões.
- **Timers baseados em timestamps (`startedAt`, `pausedAccumulatedMs`, `targetDurationMs`)**: Nunca dependem apenas de `setInterval` acumulando ticks; ao minimizar o app/aba ou restaurar após crash, o tempo decorrido ou restante é recalculado a partir de `Date.now()`.
- **Proteção contra gamificação tóxica**: Nenhuma regra de XP ou conquista lê `weight_records` ou `body_measurements`. Limites diários de XP impedem recompensas por excesso de treino.
