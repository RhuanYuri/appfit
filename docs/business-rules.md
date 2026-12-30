# Regras de Negócio — PulsoFit

## 1. Usuários e Privacidade
1. **Cadastro mínimo sem atrito**: Exige apenas nome completo, e-mail, telefone e senha. Altura e peso são opcionais no cadastro e podem ser informados ou editados posteriormente.
2. **Isolamento de dados**: Todo recurso pertencente a usuário (`workout_templates`, `workout_sessions`, `workout_schedules`, `body_measurements`, `weight_records`, `personal_goals`, `notifications`, exercícios personalizados e academias personalizadas) é estritamente filtrado por `user_id` extraído do token JWT autenticado.
3. **Conformidade LGPD e Adolescentes**:
   - Coleta mínima de dados; localização e medidas corporais exigem consentimento explícito e granular (`consent_location`, `consent_body_metrics`).
   - Flag opcional `is_teen_account` (ou data de nascimento/faixa etária declarada) ativa proteções extras: nenhuma exposição social, lembretes corporais desativados por padrão, sem alertas de peso e linguagem estritamente educativa/saudável.
   - Usuário pode exportar todos os seus dados pessoais em JSON (`GET /users/me/export`) e excluir permanentemente sua conta (`DELETE /users/me`).

## 2. Biblioteca de Exercícios
1. Exercícios padrão da seed possuem `is_public = true` e `created_by_user_id = null`.
2. Exercícios criados pelo usuário possuem `is_public = false` e `created_by_user_id = user.id` (privados por padrão).
3. Categorias suportadas: `peito`, `costas`, `biceps`, `triceps`, `ombros`, `quadriceps`, `posteriores_coxa`, `gluteos`, `panturrilhas`, `abdomen`, `cardio`, `mobilidade`, `alongamento`, `funcional`.
4. Tipos de acompanhamento (`tracking_type`):
   - `sets_reps`: Séries e repetições
   - `sets_reps_load`: Séries, repetições e carga
   - `time`: Tempo (cronômetro)
   - `distance`: Distância (e tempo opcional)
   - `bodyweight`: Peso corporal (séries e repetições com carga adicional opcional)
   - `free`: Registro livre (observações e métricas flexíveis)
5. O usuário pode cadastrar um exercício personalizado diretamente de dentro do modal/drawer de seleção ao montar um treino, sem perder o estado da montagem.

## 3. Modelos de Treino vs. Sessões Realizadas
1. **Modelos (`workout_templates`)** definem o plano: nome, cor hex, descrição, observações e lista ordenada (`sort_order`) de `workout_template_exercises`.
2. Um treino pode ser **duplicado** (gerando novo UUID e nova cópia independente dos exercícios configurados) ou **arquivado** (`archived_at`), ocultando-o da lista ativa sem quebrar referências históricas.
3. **Sessões (`workout_sessions`)** são instâncias reais de execução. Editar, reordenar ou excluir um modelo **nunca** altera sessões já iniciadas ou concluídas.
4. Ao iniciar um exercício na sessão, a API/cliente fornece os valores da **última sessão concluída** daquele exercício pelo mesmo usuário apenas como **referência visual**; **não há** progressão automática ou imposição de carga.

## 4. Calendário e Consistência
1. Um dia pode conter **zero, um ou múltiplos treinos** agendados (`workout_schedules`), além de sessões não planejadas registradas avulsamente.
2. Dias podem ser marcados como **dia de descanso** (`schedule_type = 'rest'`).
3. Estados visuais no calendário:
   - `planned`: Agendado para a data, ainda não iniciado
   - `in_progress`: Sessão vinculada com status `in_progress` ou `paused`
   - `completed`: Sessão concluída integralmente
   - `partial`: Sessão finalizada antecipadamente (`completed_partial`) ou com exercícios pendentes/pulados
   - `rest`: Dia de descanso programado
   - Dias passados sem agendamento são exibidos de forma neutra — **nunca como falha ou erro**.
4. Recorrência semanal suportada via dias da semana (`recurrence_weekdays`, ex. `[1, 3, 5]` para Seg/Qua/Sex) com data de início e fim opcional.

## 5. Execução de Treinos e Temporizadores
1. Durante a execução, cada alteração (concluir série, editar carga/reps, pular/substituir exercício, adicionar série, anotar observação, pausar) é persistida localmente de imediato e enfileirada para sincronização.
2. **Cronômetro de exercício**:
   - Modo `auto_stop`: conta de `0` até `target_seconds`, emite alerta sonoro/tátil e pausa automaticamente.
   - Modo `continuous`: conta a partir de `0`, emite alerta sonoro/tátil ao cruzar `target_seconds`, mas continua contando até ação do usuário.
3. **Temporizador de descanso**:
   - Contagem regressiva a partir do `rest_seconds` configurado no exercício (ou padrão do usuário).
   - Pode iniciar automaticamente ao concluir uma série (se habilitado nas preferências).
   - Permite `+15s` / `-15s` (ou incremento configurável), pausar, reiniciar e pular/encerrar antecipadamente.
   - O tempo real de descanso é salvo em `rest_records`.

## 6. Peso e Medidas Corporais
1. Funcionalidade **100% opcional e privada**, protegida por flag de habilitação/consentimento.
2. Nenhuma medida corporal gera XP, medalhas, streaks, metas obrigatórias ou comparações.
3. O lembrete periódico ocorre no máximo a cada **30 dias** somente se `body_metrics_reminder_enabled = true`. O usuário pode adiar (ex.: +7 dias), ignorar ou desativar permanentemente.
4. O formulário pré-preenche os últimos valores como referência visual, mas exige confirmação explícita do usuário antes de gravar um novo registro.

## 7. Academias e Localização
1. O usuário pode treinar em uma unidade **Selfit** (seed verificada), em outra academia cadastrada manualmente, em um local personalizado (ex.: "Casa", "Parque"), ou **sem informar localização** (`gym_id = null`, `location_label = null`).
2. A localização GPS do dispositivo só é consultada mediante permissão e ação explícita do usuário (ex.: botão "Centralizar na minha posição" ou ordenar por distância), sem rastreamento em segundo plano e sem compartilhamento público.
