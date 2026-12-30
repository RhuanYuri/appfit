# Especificação do Sistema de Gamificação — PulsoFit

## 1. Sistema de Experiência (XP)

Ações positivas concedem XP com **teto diário máximo de 120 XP/dia** e **limite de sessões pontuadas (máx. 2 sessões/dia)** para desencorajar excessos:

| Código da Ação | Descrição | XP | Regra / Limite |
| :--- | :--- | :---: | :--- |
| `first_workout_template` | Criar o primeiro modelo de treino | 40 | Único por usuário |
| `weekly_schedule_organized` | Organizar rotina semanal (2+ dias planejados) | 30 | Máx. 1x por semana |
| `session_completed` | Concluir sessão de treino | 50 | Máx. 2x/dia (inclui parcial >= 50% com bônus proporcional 30 XP) |
| `new_exercise_tried` | Registrar um exercício novo no histórico | 15 | 1x por exercício único (máx. 3/dia) |
| `session_note_logged` | Registrar observação de treino/exercício | 10 | Máx. 2x/dia |
| `rest_day_respected` | Respeitar dia de descanso planejado | 25 | 1x por dia de descanso planejado |
| `feature_explored` | Explorar funcionalidades (ex.: relatório, academia favorita) | 15 | 1x por marco |
| `comeback_session` | Retornar após >= 7 dias sem sessões | 35 | Máx. 1x a cada 14 dias |

> **Regra de ouro**: Cargas maiores, número de repetições ou peso corporal **nunca** multiplicam ou alteram o XP ganho.

## 2. Níveis e Títulos Desbloqueáveis

Representam **familiaridade com a plataforma e constância saudável**, nunca superioridade física:

| Nível | Título | XP Acumulado Mínimo | Cor / Emblema Cosmético |
| :---: | :--- | :---: | :--- |
| 1 | Explorador(a) Iniciante | 0 | `#7C3AED` (Lavanda) |
| 2 | Ritmo em Construção | 100 | `#6D28D9` (Ametista) |
| 3 | Rotina Estruturada | 250 | `#5B21B6` (Violeta) |
| 4 | Consistência Consciente | 500 | `#0D9488` (Esmeralda) |
| 5 | Equilíbrio & Recuperação | 850 | `#0284C7` (Safira) |
| 6 | Mestre da Própria Jornada | 1.300 | `#D97706` (Âmbar) |
| 7 | Guardião(ã) do Hábito | 1.900 | `#DB2777` (Rubi) |

## 3. Conquistas (Badges)

| Código | Nome | Categoria | Critério |
| :--- | :--- | :--- | :--- |
| `first_session` | Primeiro Passo | `milestone` | Registrar a 1ª sessão concluída |
| `first_routine` | Arquiteto de Treinos | `planning` | Criar o 1º modelo de treino |
| `first_custom_exercise` | Criador Personalizado | `exploration` | Cadastrar 1 exercício personalizado |
| `exercise_explorer` | Explorador de Movimentos | `exploration` | Executar 10 exercícios distintos |
| `weekly_planner` | Semana Planejada | `planning` | Planejar treinos e descansos da semana |
| `comeback` | Retorno às Atividades | `resilience` | Concluir uma sessão após pausa >= 7 dias |
| `rest_guardian` | Descanso é Treino | `wellbeing` | Cumprir 3 dias de descanso planejados |
| `first_month` | Primeiro Mês Ativo | `consistency` | Ter atividade registrada após 30 dias do cadastro |

## 4. Consistência Adaptada (Healthy Streak)

Diferente de streaks diários punitivos:
- Calcula-se em **semanas consistentes** e **dias ativos + dias de descanso planejados**.
- Se o usuário planejou 3 treinos na semana e concluiu 3 (ou respeitou os dias de descanso), sua sequência semanal avança.
- Pausas por viagem, descanso ou imprevistos não zeram o histórico de semanas totais consistentes (`total_consistent_weeks`), e o retorno é sempre celebrado.

## 5. Metas Pessoais Flexíveis

O usuário cria metas voluntárias como:
- *"Organizar treinos da semana"* (ex.: 3 sessões/semana)
- *"Reservar dias de descanso"* (ex.: 2 dias/semana)
- *"Experimentar nova modalidade"* (ex.: 1 exercício novo no mês)

Qualquer meta pode ser **editada, pausada (`status = 'paused'`) ou removida/desativada** a qualquer momento, sem penalidade.

## 6. Modo Reduzido / Desativado

Em `user_preferences.gamification_mode`:
- `full`: XP, níveis, conquistas, metas e celebrações discretas (confete leve).
- `minimal`: Apenas registro de metas e consistência, sem popups de XP ou animações de confete.
- `off`: Oculta elementos de XP, níveis e conquistas da interface principal, mantendo apenas os dados de treino e saúde.
