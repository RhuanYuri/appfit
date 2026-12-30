import { Download, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { ModalDialog } from '../components/ModalDialog.js';
import { PasswordInput } from '../components/PasswordInput.js';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../lib/api.js';

export function SettingsPage() {
  const { me, refreshMe, logout } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePwd, setDeletePwd] = useState('');
  const [deleteErr, setDeleteErr] = useState('');

  if (!me) return null;
  const prefs = me.preferences;

  async function updatePref(patch: Record<string, unknown>) {
    await apiFetch('/users/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await refreshMe();
  }

  async function exportData() {
    const data = await apiFetch<Record<string, unknown>>('/users/me/export');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulsofit-dados-pessoais-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function confirmDelete(e: React.FormEvent) {
    e.preventDefault();
    setDeleteErr('');
    try {
      await apiFetch('/users/me', {
        method: 'DELETE',
        body: JSON.stringify({ password: deletePwd }),
      });
      await logout();
    } catch (err) {
      setDeleteErr(err instanceof Error ? err.message : 'Erro ao excluir conta');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configurações & Privacidade</h1>
        <p className="text-sm text-[var(--pf-text-muted)]">
          Personalize unidades, aparência, acessibilidade e direitos LGPD.
        </p>
      </div>

      <section className="space-y-4 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6">
        <h2 className="text-lg font-semibold">Unidades e Aparência</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="set-weight" className="mb-1 block text-sm font-medium">
              Unidade de peso
            </label>
            <select
              id="set-weight"
              value={prefs.weightUnit}
              onChange={(e) => updatePref({ weightUnit: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
            >
              <option value="kg">Quilogramas (kg)</option>
              <option value="lb">Libras (lb)</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-theme" className="mb-1 block text-sm font-medium">
              Tema visual
            </label>
            <select
              id="set-theme"
              value={prefs.theme}
              onChange={(e) => updatePref({ theme: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
            >
              <option value="system">Automático do sistema</option>
              <option value="light">Claro</option>
              <option value="dark">Escuro</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-gam" className="mb-1 block text-sm font-medium">
              Nível de gamificação
            </label>
            <select
              id="set-gam"
              value={prefs.gamificationMode}
              onChange={(e) => updatePref({ gamificationMode: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
            >
              <option value="full">Completa (XP, conquistas, celebrações)</option>
              <option value="minimal">Reduzida (sem animações/popups)</option>
              <option value="off">Desativada</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={prefs.autoStartRestTimer}
              onChange={(e) => updatePref({ autoStartRestTimer: e.target.checked })}
            />
            <span>Iniciar temporizador de descanso automaticamente ao marcar série concluída</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={prefs.soundEnabled}
              onChange={(e) => updatePref({ soundEnabled: e.target.checked })}
            />
            <span>Avisos sonoros nos cronômetros e temporizadores</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={prefs.hapticsEnabled}
              onChange={(e) => updatePref({ hapticsEnabled: e.target.checked })}
            />
            <span>Feedback tátil (vibração quando suportado)</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={prefs.reducedMotion}
              onChange={(e) => updatePref({ reducedMotion: e.target.checked })}
            />
            <span>Reduzir movimentos e animações</span>
          </label>
          {!me.user.isTeenAccount && (
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={prefs.bodyMetricsReminderEnabled}
                onChange={(e) => updatePref({ bodyMetricsReminderEnabled: e.target.checked })}
              />
              <span>Lembrete discreto a cada 30 dias para atualizar medidas opcionais</span>
            </label>
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6">
        <h2 className="text-lg font-semibold">Seus dados e LGPD</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportData}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--pf-border)] px-4 text-sm font-medium hover:border-[var(--pf-primary)]"
          >
            <Download className="h-4 w-4 text-[var(--pf-primary)]" aria-hidden="true" />
            Exportar todos os meus dados (JSON)
          </button>

          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--pf-danger)] px-4 text-sm font-medium text-[var(--pf-danger)]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Excluir minha conta permanentemente
          </button>
        </div>
      </section>

      <ModalDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Confirmar exclusão definitiva da conta"
      >
        <form onSubmit={confirmDelete} className="space-y-4">
          <p className="text-sm text-[var(--pf-text-muted)]">
            Esta ação apaga seus treinos, histórico, medidas e dados pessoais de forma irreversível.
          </p>
          {deleteErr && (
            <div role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-[var(--pf-danger)]">
              {deleteErr}
            </div>
          )}
          <div>
            <label htmlFor="del-pwd" className="mb-1 block text-sm font-medium">
              Digite sua senha para confirmar
            </label>
            <PasswordInput
              id="del-pwd"
              autoComplete="current-password"
              required
              value={deletePwd}
              onChange={(e) => setDeletePwd(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--pf-border)] px-4 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-[var(--pf-danger)] px-5 text-sm font-semibold text-white"
            >
              Excluir conta
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
