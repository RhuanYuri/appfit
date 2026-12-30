export const EXERCISE_CATEGORIES = [
  { slug: 'peito', label: 'Peito' },
  { slug: 'costas', label: 'Costas' },
  { slug: 'biceps', label: 'Bíceps' },
  { slug: 'triceps', label: 'Tríceps' },
  { slug: 'ombros', label: 'Ombros' },
  { slug: 'quadriceps', label: 'Quadríceps' },
  { slug: 'posteriores_coxa', label: 'Posteriores de coxa' },
  { slug: 'gluteos', label: 'Glúteos' },
  { slug: 'panturrilhas', label: 'Panturrilhas' },
  { slug: 'abdomen', label: 'Abdômen' },
  { slug: 'cardio', label: 'Cardio' },
  { slug: 'mobilidade', label: 'Mobilidade' },
  { slug: 'alongamento', label: 'Alongamento' },
  { slug: 'funcional', label: 'Exercícios funcionais' },
] as const;

export type ExerciseCategorySlug = (typeof EXERCISE_CATEGORIES)[number]['slug'];

export const TRACKING_TYPES = [
  'sets_reps',
  'sets_reps_load',
  'time',
  'distance',
  'bodyweight',
  'free',
] as const;

export type TrackingType = (typeof TRACKING_TYPES)[number];

export const TRACKING_TYPE_LABELS: Record<TrackingType, string> = {
  sets_reps: 'Séries e repetições',
  sets_reps_load: 'Séries, repetições e carga',
  time: 'Tempo (cronômetro)',
  distance: 'Distância',
  bodyweight: 'Peso corporal',
  free: 'Registro livre',
};

export const CALENDAR_STATUSES = [
  'planned',
  'in_progress',
  'completed',
  'partial',
  'rest',
] as const;

export type CalendarVisualStatus = (typeof CALENDAR_STATUSES)[number];

export const GAMIFICATION_DAILY_XP_CAP = 120;
export const GAMIFICATION_MAX_SESSIONS_XP_PER_DAY = 2;

export const XP_ACTIONS = {
  first_workout_template: 40,
  weekly_schedule_organized: 30,
  session_completed: 50,
  session_partial: 30,
  new_exercise_tried: 15,
  session_note_logged: 10,
  rest_day_respected: 25,
  feature_explored: 15,
  comeback_session: 35,
} as const;

export type XpActionCode = keyof typeof XP_ACTIONS;

export const LEVEL_DEFINITIONS = [
  { level: 1, title: 'Explorador(a) Iniciante', minXp: 0, color: '#7C3AED' },
  { level: 2, title: 'Ritmo em Construção', minXp: 100, color: '#6D28D9' },
  { level: 3, title: 'Rotina Estruturada', minXp: 250, color: '#5B21B6' },
  { level: 4, title: 'Consistência Consciente', minXp: 500, color: '#0D9488' },
  { level: 5, title: 'Equilíbrio & Recuperação', minXp: 850, color: '#0284C7' },
  { level: 6, title: 'Mestre da Própria Jornada', minXp: 1300, color: '#D97706' },
  { level: 7, title: 'Guardião(ã) do Hábito', minXp: 1900, color: '#DB2777' },
] as const;

export const ACHIEVEMENT_CATALOG = [
  {
    code: 'first_session',
    title: 'Primeiro Passo',
    description: 'Registrou sua primeira sessão de treino.',
    category: 'milestone',
    icon: 'sparkles',
  },
  {
    code: 'first_routine',
    title: 'Arquiteto de Treinos',
    description: 'Criou seu primeiro modelo de treino personalizado.',
    category: 'planning',
    icon: 'layers',
  },
  {
    code: 'first_custom_exercise',
    title: 'Criador Personalizado',
    description: 'Adicionou um exercício exclusivo à sua biblioteca.',
    category: 'exploration',
    icon: 'plus-circle',
  },
  {
    code: 'exercise_explorer',
    title: 'Explorador de Movimentos',
    description: 'Experimentou 10 exercícios diferentes ao longo das sessões.',
    category: 'exploration',
    icon: 'compass',
  },
  {
    code: 'weekly_planner',
    title: 'Semana Planejada',
    description: 'Organizou sua rotina no calendário respeitando o equilíbrio.',
    category: 'planning',
    icon: 'calendar',
  },
  {
    code: 'comeback',
    title: 'Retorno às Atividades',
    description: 'Retomou os treinos no seu tempo após uma pausa.',
    category: 'resilience',
    icon: 'refresh-cw',
  },
  {
    code: 'rest_guardian',
    title: 'Descanso é Treino',
    description: 'Respeitou 3 dias de recuperação planejados no calendário.',
    category: 'wellbeing',
    icon: 'moon',
  },
  {
    code: 'first_month',
    title: 'Primeiro Mês Ativo',
    description: 'Manteve o vínculo com seus cuidados após 30 dias de jornada.',
    category: 'consistency',
    icon: 'award',
  },
] as const;
