import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Clock, Moon, Play, Plus, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ModalDialog } from '../components/ModalDialog.js';
import { apiFetch } from '../lib/api.js';

const WEEKDAYS_PT = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sáb' },
];

const STATUS_META: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  planned: {
    label: 'Planejado',
    className: 'bg-[var(--pf-primary-light)] text-[var(--pf-primary-dark)]',
    icon: <CalendarDays className="h-3 w-3" aria-hidden="true" />,
  },
  in_progress: {
    label: 'Em andamento',
    className: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    icon: <Clock className="h-3 w-3" aria-hidden="true" />,
  },
  completed: {
    label: 'Concluído',
    className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
  },
  partial: {
    label: 'Parcial',
    className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    icon: <Clock className="h-3 w-3" aria-hidden="true" />,
  },
  rest: {
    label: 'Descanso',
    className: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    icon: <Moon className="h-3 w-3" aria-hidden="true" />,
  },
};

export function CalendarPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [cursorDate, setCursorDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [modalOpen, setModalOpen] = useState(false);

  const [scheduleType, setScheduleType] = useState<'workout' | 'rest'>('workout');
  const [templateId, setTemplateId] = useState<string>('');
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recurrenceWeekdays, setRecurrenceWeekdays] = useState<number[]>([]);
  const [notes, setNotes] = useState('');

  const { rangeFrom, rangeTo, daysList } = useMemo(() => {
    const base = new Date(`${cursorDate}T00:00:00Z`);
    if (view === 'day') {
      return { rangeFrom: cursorDate, rangeTo: cursorDate, daysList: [cursorDate] };
    }
    if (view === 'week') {
      const dow = base.getUTCDay();
      const start = new Date(base);
      start.setUTCDate(base.getUTCDate() - dow);
      const list: string[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setUTCDate(start.getUTCDate() + i);
        list.push(d.toISOString().slice(0, 10));
      }
      return { rangeFrom: list[0]!, rangeTo: list[6]!, daysList: list };
    }
    const first = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1));
    const last = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0));
    const list: string[] = [];
    for (let d = new Date(first); d <= last; d.setUTCDate(d.getUTCDate() + 1)) {
      list.push(d.toISOString().slice(0, 10));
    }
    return {
      rangeFrom: first.toISOString().slice(0, 10),
      rangeTo: last.toISOString().slice(0, 10),
      daysList: list,
    };
  }, [cursorDate, view]);

  const { data: calData } = useQuery({
    queryKey: ['calendar', rangeFrom, rangeTo],
    queryFn: () => apiFetch<{ items: any[] }>(`/calendar?from=${rangeFrom}&to=${rangeTo}`),
  });

  const { data: workoutsData } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => apiFetch<{ items: any[] }>('/workouts'),
  });

  async function saveSchedule(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/calendar/schedules', {
      method: 'POST',
      body: JSON.stringify({
        scheduleType,
        templateId: scheduleType === 'workout' ? templateId || null : null,
        scheduledDate,
        recurrenceWeekdays,
        notes: notes || null,
      }),
    });
    setModalOpen(false);
    setRecurrenceWeekdays([]);
    setNotes('');
    await qc.invalidateQueries({ queryKey: ['calendar'] });
    await qc.invalidateQueries({ queryKey: ['gamification'] });
  }

  async function startFromCalendar(item: any) {
    if (item.sessionId) {
      navigate(`/session/${item.sessionId}`);
      return;
    }
    const res = await apiFetch<{ session: { id: string } }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({
        templateId: item.templateId,
        scheduleId: item.scheduleId,
        isUnplanned: false,
      }),
    });
    navigate(`/session/${res.session.id}`);
  }

  async function logUnplannedToday() {
    const res = await apiFetch<{ session: { id: string } }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({
        nameSnapshot: 'Atividade não planejada',
        isUnplanned: true,
      }),
    });
    navigate(`/session/${res.session.id}`);
  }

  async function deleteSchedule(scheduleId: string) {
    await apiFetch(`/calendar/schedules/${scheduleId}`, { method: 'DELETE' });
    await qc.invalidateQueries({ queryKey: ['calendar'] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Calendário de treinos</h1>
          <p className="text-sm text-[var(--pf-text-muted)]">
            Planeje seus treinos e dias de descanso. Dias livres fazem parte do equilíbrio e nunca contam como falha.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={logUnplannedToday}
            className="min-h-11 rounded-xl border border-[var(--pf-border)] px-3.5 text-sm font-medium"
          >
            + Atividade avulsa
          </button>
          <button
            type="button"
            onClick={() => {
              setScheduledDate(cursorDate);
              setModalOpen(true);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Agendar / Descanso
          </button>
        </div>
      </div>

      {/* Controls & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4">
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Data de referência do calendário"
            value={cursorDate}
            onChange={(e) => setCursorDate(e.target.value)}
            className="min-h-10 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-sm"
          />
          <div className="flex rounded-xl bg-[var(--pf-surface-alt)] p-1 text-xs font-medium">
            {(['month', 'week', 'day'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setView(m)}
                className={`rounded-lg px-3 py-1.5 ${
                  view === m ? 'bg-[var(--pf-primary)] text-white' : 'text-[var(--pf-text-muted)]'
                }`}
              >
                {m === 'month' ? 'Mensal' : m === 'week' ? 'Semanal' : 'Diária'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {Object.entries(STATUS_META).map(([k, m]) => (
            <span
              key={k}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium ${m.className}`}
            >
              {m.icon} {m.label}
            </span>
          ))}
        </div>
      </div>

      {/* Calendar Grid */}
      <div
        className={`grid gap-3 ${
          view === 'day'
            ? 'grid-cols-1'
            : view === 'week'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-7'
              : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
        }`}
      >
        {daysList.map((dateStr) => {
          const dayItems = (calData?.items ?? []).filter((i) => i.date === dateStr);
          const isToday = dateStr === new Date().toISOString().slice(0, 10);
          const dateObj = new Date(`${dateStr}T12:00:00Z`);

          return (
            <div
              key={dateStr}
              className={`min-h-32 rounded-2xl border p-3 ${
                isToday
                  ? 'border-[var(--pf-primary)] bg-[var(--pf-primary-light)]/20'
                  : 'border-[var(--pf-border)] bg-[var(--pf-surface)]'
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold">
                  {dateObj.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: view === 'day' ? 'long' : '2-digit',
                    weekday: 'short',
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setScheduledDate(dateStr);
                    setModalOpen(true);
                  }}
                  aria-label={`Adicionar evento em ${dateStr}`}
                  className="rounded-lg px-1.5 py-0.5 text-[var(--pf-primary)] hover:bg-[var(--pf-surface-alt)]"
                >
                  +
                </button>
              </div>

              <div className="space-y-1.5">
                {dayItems.map((item, idx) => {
                  const meta = STATUS_META[item.visualStatus] ?? STATUS_META.planned!;
                  return (
                    <div
                      key={`${item.scheduleId ?? item.sessionId}-${idx}`}
                      className="rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface-alt)] p-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-semibold">{item.templateName}</span>
                        {item.scheduleId && (
                          <button
                            type="button"
                            onClick={() => deleteSchedule(item.scheduleId)}
                            aria-label="Remover agendamento"
                            className="text-[var(--pf-text-muted)] hover:text-[var(--pf-danger)]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${meta.className}`}>
                          {meta.icon} {meta.label}
                        </span>
                        {item.scheduleType === 'workout' && (
                          <button
                            type="button"
                            onClick={() => startFromCalendar(item)}
                            className="inline-flex items-center gap-0.5 font-semibold text-[var(--pf-primary)] hover:underline"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            {item.sessionId ? 'Abrir' : 'Iniciar'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Programar treino ou descanso"
      >
        <form onSubmit={saveSchedule} className="space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setScheduleType('workout')}
              className={`min-h-11 flex-1 rounded-xl border font-medium ${
                scheduleType === 'workout'
                  ? 'border-[var(--pf-primary)] bg-[var(--pf-primary-light)] text-[var(--pf-primary-dark)]'
                  : 'border-[var(--pf-border)]'
              }`}
            >
              Treino
            </button>
            <button
              type="button"
              onClick={() => setScheduleType('rest')}
              className={`min-h-11 flex-1 rounded-xl border font-medium ${
                scheduleType === 'rest'
                  ? 'border-[var(--pf-primary)] bg-[var(--pf-primary-light)] text-[var(--pf-primary-dark)]'
                  : 'border-[var(--pf-border)]'
              }`}
            >
              Dia de descanso
            </button>
          </div>

          {scheduleType === 'workout' && (
            <div>
              <label htmlFor="cal-tpl" className="mb-1 block text-sm font-medium">
                Modelo de treino
              </label>
              <select
                id="cal-tpl"
                required
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
              >
                <option value="">Selecione um treino...</option>
                {(workoutsData?.items ?? []).map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="cal-date" className="mb-1 block text-sm font-medium">
              Data inicial
            </label>
            <input
              id="cal-date"
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium">
              Recorrência semanal (opcional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS_PT.map((wd) => {
                const active = recurrenceWeekdays.includes(wd.value);
                return (
                  <button
                    key={wd.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setRecurrenceWeekdays((prev) =>
                        active ? prev.filter((d) => d !== wd.value) : [...prev, wd.value],
                      )
                    }
                    className={`min-h-10 rounded-xl border px-3 text-xs font-medium ${
                      active
                        ? 'border-[var(--pf-primary)] bg-[var(--pf-primary)] text-white'
                        : 'border-[var(--pf-border)]'
                    }`}
                  >
                    {wd.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="cal-notes" className="mb-1 block text-sm font-medium">
              Observações (opcional)
            </label>
            <input
              id="cal-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--pf-border)] px-4 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white"
            >
              Salvar agendamento
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
