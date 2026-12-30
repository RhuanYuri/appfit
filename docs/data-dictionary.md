# Dicionário de Dados — PulsoFit

| Tabela | Coluna | Tipo PostgreSQL | Restrições / Padrão | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `users` | `id` | `uuid` | PK | Identificador único do usuário |
| `users` | `email` | `varchar(255)` | UNIQUE, NOT NULL | E-mail de acesso |
| `users` | `password_hash` | `text` | NOT NULL | Hash `scrypt` (`salt:hash`) |
| `users` | `is_teen_account` | `boolean` | NOT NULL, `false` | Ativa proteções extras para adolescentes |
| `users` | `created_at` / `updated_at` | `timestamptz` | NOT NULL, `now()` | Auditoria temporal |
| `user_profiles` | `user_id` | `uuid` | PK, FK → `users.id` (CASCADE) | Relação 1:1 com usuário |
| `user_profiles` | `full_name` | `varchar(150)` | NOT NULL | Nome completo |
| `user_profiles` | `phone` | `varchar(30)` | NOT NULL | Telefone |
| `user_profiles` | `avatar_url` | `text` | NULL | URL ou data-URI segura da foto |
| `user_profiles` | `height_cm` | `numeric(5,2)` | NULL | Altura opcional em centímetros |
| `user_profiles` | `initial_weight_kg` | `numeric(5,2)` | NULL | Peso inicial opcional em kg |
| `user_preferences` | `user_id` | `uuid` | PK, FK → `users.id` (CASCADE) | Preferências por usuário |
| `user_preferences` | `weight_unit` | `varchar(8)` | NOT NULL, `'kg'` | `'kg'` ou `'lb'` |
| `user_preferences` | `distance_unit` | `varchar(8)` | NOT NULL, `'km'` | `'km'` ou `'mi'` |
| `user_preferences` | `measurement_unit` | `varchar(8)` | NOT NULL, `'cm'` | `'cm'` ou `'in'` |
| `user_preferences` | `theme` | `varchar(16)` | NOT NULL, `'system'` | `'light'`, `'dark'`, `'system'` |
| `user_preferences` | `reduced_motion` | `boolean` | NOT NULL, `false` | Reduz animações |
| `user_preferences` | `gamification_mode` | `varchar(16)` | NOT NULL, `'full'` | `'full'`, `'minimal'`, `'off'` |
| `user_preferences` | `auto_start_rest_timer` | `boolean` | NOT NULL, `true` | Inicia descanso ao marcar série |
| `user_preferences` | `sound_enabled` / `haptics_enabled` | `boolean` | NOT NULL, `true` | Avisos sonoros e táteis |
| `user_preferences` | `notifications_enabled` | `boolean` | NOT NULL, `true` | Notificações gerais |
| `user_preferences` | `body_metrics_reminder_enabled` | `boolean` | NOT NULL, `false` | Lembrete de 30 dias |
| `user_preferences` | `body_metrics_next_reminder_at` | `timestamptz` | NULL | Próxima data sugerida |
| `user_preferences` | `consent_body_metrics` | `boolean` | NOT NULL, `false` | Consentimento LGPD corporal |
| `user_preferences` | `consent_location` | `boolean` | NOT NULL, `false` | Consentimento LGPD localização |
| `muscle_groups` | `id` | `uuid` | PK | Identificador do grupo muscular |
| `muscle_groups` | `slug` / `name` | `varchar` | UNIQUE, NOT NULL | Ex.: `peito` / `Peito` |
| `exercises` | `id` | `uuid` | PK | Identificador do exercício |
| `exercises` | `slug` | `varchar(140)` | UNIQUE NULL | Slug idempotente para catálogo padrão |
| `exercises` | `name` | `varchar(160)` | NOT NULL | Nome em PT-BR |
| `exercises` | `alternative_names` | `jsonb` | NOT NULL, `[]` | Sinônimos populares |
| `exercises` | `description` / `instructions` | `text` / `jsonb` | NOT NULL | Descrição e passo a passo |
| `exercises` | `category` | `varchar(40)` | NOT NULL | Uma das 14 categorias |
| `exercises` | `equipment` | `varchar(60)` | NOT NULL | Equipamento principal |
| `exercises` | `tracking_type` | `varchar(24)` | NOT NULL | `sets_reps_load`, `time`, `distance`, etc. |
| `exercises` | `media_url` | `text` | NULL | Imagem/SVG opcional |
| `exercises` | `is_public` | `boolean` | NOT NULL, `false` | `false` para personalizados |
| `exercises` | `created_by_user_id` | `uuid` | FK → `users.id` (CASCADE) | Dono do exercício privado |
| `exercise_muscle_groups` | `exercise_id`, `muscle_group_id`, `role` | `uuid`, `uuid`, `varchar` | PK composta | `'primary'` ou `'secondary'` |
| `workout_templates` | `id`, `user_id`, `name`, `description`, `color_hex`, `notes`, `archived_at`, `version` | — | PK, FK → `users.id` | Modelos de treino reutilizáveis |
| `workout_template_exercises` | `id`, `template_id`, `exercise_id`, `sort_order`, `target_sets`, `target_reps`, `target_load_kg`, `target_duration_sec`, `target_distance_m`, `rest_seconds`, `notes` | — | PK, FKs | Configuração de cada exercício no modelo |
| `workout_schedules` | `id`, `user_id`, `template_id`, `schedule_type`, `scheduled_date`, `recurrence_weekdays`, `recurrence_end_date`, `notes` | — | PK, FKs | Planejamento diário/recorrente e dias de descanso |
| `workout_sessions` | `id`, `user_id`, `template_id`, `schedule_id`, `gym_id`, `template_name_snapshot`, `location_label`, `status`, `started_at`, `ended_at`, `paused_ms`, `notes`, `version` | — | PK, FKs | Instância real executada pelo usuário |
| `workout_session_exercises` | `id`, `session_id`, `exercise_id`, `exercise_name_snapshot`, `tracking_type_snapshot`, `sort_order`, `status`, `timer_mode`, `target_duration_sec`, `elapsed_duration_sec`, `rest_seconds`, `notes` | — | PK, FKs | Exercícios da sessão (independente do modelo) |
| `workout_sets` | `id`, `session_exercise_id`, `set_number`, `reps`, `load_kg`, `duration_sec`, `distance_m`, `is_completed`, `completed_at`, `notes` | — | PK, FK → `workout_session_exercises.id` | Séries executadas |
| `rest_records` | `id`, `session_exercise_id`, `set_number`, `planned_seconds`, `actual_seconds`, `was_skipped`, `started_at`, `ended_at` | — | PK, FK | Histórico real dos descansos |
| `weight_records` | `id`, `user_id`, `weight_kg`, `recorded_at`, `notes` | — | PK, FK → `users.id` | Registros opcionais privados de peso |
| `body_measurements` | `id`, `user_id`, `recorded_at`, `waist_cm`, `hip_cm`, `chest_cm`, `left_arm_cm`, `right_arm_cm`, `left_forearm_cm`, `right_forearm_cm`, `left_thigh_cm`, `right_thigh_cm`, `left_calf_cm`, `right_calf_cm`, `custom_metrics` (`jsonb`), `notes` | — | PK, FK → `users.id` | Medidas corporais opcionais privadas |
| `gym_chains` | `id`, `slug`, `name`, `website` | — | PK, UNIQUE(`slug`) | Redes (ex.: Selfit Academias) |
| `gyms` | `id`, `chain_id`, `slug`, `name`, `address`, `neighborhood`, `city`, `state`, `zip_code`, `latitude`, `longitude`, `opening_hours` (`jsonb`), `source`, `source_url`, `last_verified_at`, `is_custom`, `created_by_user_id` | — | PK, FK | Academias verificadas e locais manuais |
| `user_favorite_gyms` | `user_id`, `gym_id`, `is_primary`, `created_at` | — | PK composta | Favoritas do usuário |
| `achievements` | `id`, `code`, `title`, `description`, `category`, `icon` | — | PK, UNIQUE(`code`) | Catálogo de conquistas |
| `user_achievements` | `id`, `user_id`, `achievement_id`, `unlocked_at` | — | PK, UNIQUE(`user_id`, `achievement_id`) | Conquistas desbloqueadas |
| `experience_transactions` | `id`, `user_id`, `action_code`, `xp_amount`, `reference_id`, `earned_date`, `created_at` | — | PK, FK | Ledger de XP com controle de teto diário |
| `user_levels` | `user_id`, `total_xp`, `current_level`, `title`, `consistent_weeks`, `last_activity_date`, `updated_at` | — | PK, FK | Nível e consistência adaptada |
| `personal_goals` | `id`, `user_id`, `title`, `goal_type`, `target_value`, `current_value`, `unit`, `status`, `period`, `created_at`, `updated_at` | — | PK, FK | Metas pessoais flexíveis e pausáveis |
| `notifications` | `id`, `user_id`, `type`, `title`, `body`, `read_at`, `metadata`, `created_at` | — | PK, FK | Notificações in-app |
| `refresh_tokens` | `id`, `user_id`, `token_hash`, `family_id`, `expires_at`, `revoked_at`, `created_at` | — | PK, FK | Controle de rotação de sessão |
| `password_reset_tokens` | `id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at` | — | PK, FK | Tokens temporários de redefinição |
| `sync_operations` | `id`, `user_id`, `client_mutation_id`, `entity_type`, `processed_at` | — | PK, UNIQUE(`user_id`, `client_mutation_id`) | Idempotência na sincronização offline |
