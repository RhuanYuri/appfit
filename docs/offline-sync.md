# Funcionamento Offline e Sincronização — PulsoFit

## 1. Cenário de Uso
Academias frequentemente apresentam sinal instável (subsolos, estruturas metálicas, áreas fechadas). O usuário precisa consultar seus treinos, iniciar uma sessão, registrar séries/cargas/reps, usar cronômetros e finalizar o treino sem depender de conexão ativa.

## 2. Estratégia por Plataforma

### Mobile (`apps/mobile` — Expo SQLite)
- **Banco local SQLite (`expo-sqlite`)**:
  - `local_kv_cache`: Cache estruturado de catálogo de exercícios, academias, treinos, agendamentos e perfil.
  - `local_sessions`: Cópia local imediata da sessão em andamento e sessões recentes.
  - `sync_outbox`: Fila persistente de mutações (`id`, `entity_type`, `operation`, `client_mutation_id`, `payload_json`, `created_at`, `attempts`, `status`, `last_error`).
  - `local_timer_state`: Estado dos cronômetros e temporizadores baseado em timestamps absolutos (`started_at_ms`, `paused_accumulated_ms`, `target_ms`).

### Web (`apps/web` — PWA + IndexedDB + Service Worker)
- **IndexedDB (`pulsofit-offline-db`)**: Stores `cache` (treinos, exercícios, sessões, academias) e `outbox` (fila de operações pendentes).
- **Service Worker + Manifest (`manifest.webmanifest`)**: Faz precache dos assets estáticos da aplicação (`App Shell`) e aplica estratégia *Network-First com fallback para cache* em consultas de catálogo, permitindo abrir o app e executar treinos offline no navegador.

## 3. Protocolo de Sincronização Idempotente

1. **Identificadores UUIDv4 gerados no cliente**: Toda nova sessão, exercício da sessão, série, registro de descanso, treino personalizado ou agendamento nasce com UUID próprio.
2. **Chave de idempotência (`clientMutationId`)**: Cada item da fila carrega um UUID único de mutação. A tabela `sync_operations` no PostgreSQL (ou `id` + `updated_at` LWW) garante que o reenvio após falha de rede não duplique séries ou sessões.
3. **Resolução de Conflitos**:
   - **Séries e sessões (`workout_sessions`, `workout_sets`, `rest_records`)**: Modelo *append/upsert by UUID* com comparação de `client_updated_at` (*Last-Write-Wins* seguro por registro). Como sessões pertencem a um único usuário, conflitos entre dispositivos diferentes resolvem preservando o registro mais recente por timestamp UTC.
   - **Catálogo e modelos (`workout_templates`)**: Versionamento incremental (`version` + `updated_at`).
4. **Ciclo de Vida**:
   - Ao detectar mudança para estado online (`NetInfo` no mobile / evento `online` no browser) ou ao focar a tela, o `SyncEngine` drena o `outbox` em ordem FIFO em lote via `POST /api/v1/sync/push` e atualiza o cache via `GET /api/v1/sync/pull?since=...`.
   - Um indicador visual discreto no topo informa: *Sincronizado*, *Sincronizando...* ou *Offline (N alterações pendentes)*.
