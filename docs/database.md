# Modelagem do Banco de Dados e DER — PulsoFit

## 1. Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    users ||--|| user_profiles : has
    users ||--|| user_preferences : has
    users ||--o{ refresh_tokens : owns
    users ||--o{ password_reset_tokens : requests
    users ||--o{ exercises : creates_custom
    exercises ||--o{ exercise_muscle_groups : targets
    muscle_groups ||--o{ exercise_muscle_groups : included_in

    users ||--o{ workout_templates : owns
    workout_templates ||--o{ workout_template_exercises : contains
    exercises ||--o{ workout_template_exercises : referenced_by

    users ||--o{ workout_schedules : plans
    workout_templates ||--o{ workout_schedules : scheduled_for

    users ||--o{ workout_sessions : performs
    workout_templates ||--o{ workout_sessions : snapshot_source
    workout_schedules ||--o{ workout_sessions : fulfills
    gyms ||--o{ workout_sessions : location_of

    workout_sessions ||--o{ workout_session_exercises : contains
    exercises ||--o{ workout_session_exercises : executed_as
    workout_session_exercises ||--o{ workout_sets : records
    workout_session_exercises ||--o{ rest_records : rests

    users ||--o{ weight_records : tracks_optional
    users ||--o{ body_measurements : tracks_optional

    gym_chains ||--o{ gyms : operates
    users ||--o{ gyms : creates_custom
    users ||--o{ user_favorite_gyms : favorites
    gyms ||--o{ user_favorite_gyms : favorited_by

    users ||--|| user_levels : progresses
    users ||--o{ experience_transactions : earns
    achievements ||--o{ user_achievements : unlocked_as
    users ||--o{ user_achievements : unlocks
    users ||--o{ personal_goals : sets
    users ||--o{ notifications : receives
    users ||--o{ sync_operations : deduplicates
```

## 2. Estratégias de Integridade, Auditoria e Exclusão

- **Chaves Primárias**: `uuid` gerado em aplicação (UUIDv4) ou `defaultRandom()`, garantindo compatibilidade total com geração offline.
- **Integridade Histórica**:
  - `workout_sessions.template_id` usa `ON DELETE SET NULL` e guarda `template_name_snapshot`.
  - `workout_session_exercises.exercise_id` usa `ON DELETE SET NULL` e guarda `exercise_name_snapshot` e `tracking_type_snapshot`.
  - Portanto, editar ou excluir um modelo de treino jamais corrompe o histórico passado.
- **Isolamento e Cascata de Exclusão LGPD**:
  - Tabelas de propriedade exclusiva do usuário usam `user_id REFERENCES users(id) ON DELETE CASCADE`, permitindo exclusão limpa e integral da conta.
- **Auditoria e Versionamento**:
  - Todas as entidades mutáveis possuem `created_at`, `updated_at` (UTC) e, nas sincronizáveis, `version` inteiro incremental + `client_updated_at`.
- **Índices Principais**:
  - Índices compostos em `(user_id, scheduled_date)`, `(user_id, started_at)`, `(user_id, recorded_at)`, `(exercise_id)`, `(city, state)` em `gyms` e `(slug)` único em `exercises`, `muscle_groups`, `achievements`, `gym_chains` e `gyms`.
