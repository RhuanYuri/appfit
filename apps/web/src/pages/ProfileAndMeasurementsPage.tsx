import { formatWeight, kgToLb, lbToKg } from '@pulsofit/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../lib/api.js';

export function ProfilePage() {
  const { me, refreshMe } = useAuth();
  const qc = useQueryClient();
  const [fullName, setFullName] = useState(me?.profile.fullName ?? '');
  const [phone, setPhone] = useState(me?.profile.phone ?? '');
  const [avatarUrl, setAvatarUrl] = useState(me?.profile.avatarUrl ?? '');
  const [heightCm, setHeightCm] = useState(me?.profile.heightCm ?? '');
  const [savedMsg, setSavedMsg] = useState('');

  // Optional body measurements (strictly private & decoupled from gamification)
  const [weightInput, setWeightInput] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [hipCm, setHipCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [leftArmCm, setLeftArmCm] = useState('');
  const [rightArmCm, setRightArmCm] = useState('');
  const [confirmSaveBody, setConfirmSaveBody] = useState(false);

  const weightUnit = me?.preferences.weightUnit ?? 'kg';

  const { data: measData } = useQuery({
    queryKey: ['measurements'],
    queryFn: () => apiFetch<any>('/measurements/summary'),
  });

  useEffect(() => {
    if (me) {
      setFullName(me.profile.fullName);
      setPhone(me.profile.phone);
      setAvatarUrl(me.profile.avatarUrl ?? '');
      setHeightCm(me.profile.heightCm ?? '');
    }
  }, [me]);

  useEffect(() => {
    if (measData?.latestWeight && !weightInput) {
      const val =
        weightUnit === 'lb'
          ? kgToLb(measData.latestWeight.weightKg)
          : measData.latestWeight.weightKg;
      setWeightInput(String(val));
    }
    if (measData?.latestMeasurement) {
      setWaistCm((prev) => prev || measData.latestMeasurement.waistCm || '');
      setHipCm((prev) => prev || measData.latestMeasurement.hipCm || '');
      setChestCm((prev) => prev || measData.latestMeasurement.chestCm || '');
      setLeftArmCm((prev) => prev || measData.latestMeasurement.leftArmCm || '');
      setRightArmCm((prev) => prev || measData.latestMeasurement.rightArmCm || '');
    }
  }, [measData, weightUnit, weightInput]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/users/me/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        fullName,
        phone,
        avatarUrl: avatarUrl || null,
        heightCm: heightCm ? Number(heightCm) : null,
      }),
    });
    await refreshMe();
    setSavedMsg('Perfil atualizado!');
  }

  async function handleEnableConsent() {
    await apiFetch('/users/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ consentBodyMetrics: true }),
    });
    await refreshMe();
    await qc.invalidateQueries({ queryKey: ['measurements'] });
  }

  async function handleSaveBodyRecords(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmSaveBody) return;

    if (weightInput) {
      const kg = weightUnit === 'lb' ? lbToKg(Number(weightInput)) : Number(weightInput);
      await apiFetch('/measurements/weight', {
        method: 'POST',
        body: JSON.stringify({ weightKg: kg, confirmed: true }),
      });
    }

    if (waistCm || hipCm || chestCm || leftArmCm || rightArmCm) {
      await apiFetch('/measurements/body', {
        method: 'POST',
        body: JSON.stringify({
          waistCm: waistCm ? Number(waistCm) : null,
          hipCm: hipCm ? Number(hipCm) : null,
          chestCm: chestCm ? Number(chestCm) : null,
          leftArmCm: leftArmCm ? Number(leftArmCm) : null,
          rightArmCm: rightArmCm ? Number(rightArmCm) : null,
          confirmed: true,
        }),
      });
    }

    setConfirmSaveBody(false);
    await qc.invalidateQueries({ queryKey: ['measurements'] });
  }

  async function handleReminderAction(action: 'snooze_7d' | 'dismiss' | 'disable') {
    await apiFetch('/measurements/reminder-action', {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    await qc.invalidateQueries({ queryKey: ['measurements'] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Perfil & Medidas Opcionais</h1>
        <p className="text-sm text-[var(--pf-text-muted)]">
          Gerencie seus dados pessoais com privacidade total.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={saveProfile}
        className="space-y-4 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6"
      >
        <h2 className="text-lg font-semibold">Informações pessoais</h2>
        {savedMsg && (
          <div role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm text-[var(--pf-success)]">
            {savedMsg}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="mb-1 block text-sm font-medium">
              Nome completo
            </label>
            <input
              id="prof-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="mb-1 block text-sm font-medium">
              Telefone
            </label>
            <input
              id="prof-phone"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div>
            <label htmlFor="prof-avatar" className="mb-1 block text-sm font-medium">
              URL da foto de perfil (opcional)
            </label>
            <input
              id="prof-avatar"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div>
            <label htmlFor="prof-height" className="mb-1 block text-sm font-medium">
              Altura (cm, opcional)
            </label>
            <input
              id="prof-height"
              type="number"
              step="0.5"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
        </div>
        <button
          type="submit"
          className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white"
        >
          Salvar perfil
        </button>
      </form>

      {/* Private Optional Body Measurements */}
      <section className="space-y-4 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Lock className="h-4.5 w-4.5 text-[var(--pf-primary)]" aria-hidden="true" />
              Área privada de peso e medidas (opcional)
            </h2>
            <p className="mt-1 text-xs text-[var(--pf-text-muted)]">
              Estes dados são estritamente privados e nunca influenciam XP, conquistas ou metas.
            </p>
          </div>
        </div>

        {measData?.reminderDue && (
          <div className="rounded-xl border border-[var(--pf-primary)]/40 bg-[var(--pf-primary-light)]/50 p-4 text-sm">
            <p className="font-medium">
              Lembrete opcional (30 dias): deseja atualizar seu registro corporal?
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleReminderAction('snooze_7d')}
                className="min-h-9 rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-xs"
              >
                Adiar 7 dias
              </button>
              <button
                type="button"
                onClick={() => handleReminderAction('dismiss')}
                className="min-h-9 rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-xs"
              >
                Ignorar este mês
              </button>
              <button
                type="button"
                onClick={() => handleReminderAction('disable')}
                className="min-h-9 rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-xs"
              >
                Desativar lembretes
              </button>
            </div>
          </div>
        )}

        {!measData?.consentGranted ? (
          <div className="rounded-2xl bg-[var(--pf-surface-alt)] p-4">
            <p className="text-sm">
              Para registrar peso e medidas corporais, confirme seu consentimento explícito de privacidade (LGPD).
            </p>
            <button
              type="button"
              onClick={handleEnableConsent}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Ativar área privada opcional
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveBodyRecords} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="meas-weight" className="mb-1 block text-xs font-medium">
                  Peso ({weightUnit})
                </label>
                <input
                  id="meas-weight"
                  type="number"
                  step="0.1"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
                />
              </div>
              <div>
                <label htmlFor="meas-waist" className="mb-1 block text-xs font-medium">
                  Cintura (cm)
                </label>
                <input
                  id="meas-waist"
                  type="number"
                  step="0.1"
                  value={waistCm}
                  onChange={(e) => setWaistCm(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
                />
              </div>
              <div>
                <label htmlFor="meas-hip" className="mb-1 block text-xs font-medium">
                  Quadril (cm)
                </label>
                <input
                  id="meas-hip"
                  type="number"
                  step="0.1"
                  value={hipCm}
                  onChange={(e) => setHipCm(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
                />
              </div>
              <div>
                <label htmlFor="meas-chest" className="mb-1 block text-xs font-medium">
                  Peitoral (cm)
                </label>
                <input
                  id="meas-chest"
                  type="number"
                  step="0.1"
                  value={chestCm}
                  onChange={(e) => setChestCm(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
                />
              </div>
              <div>
                <label htmlFor="meas-larm" className="mb-1 block text-xs font-medium">
                  Braço esquerdo (cm)
                </label>
                <input
                  id="meas-larm"
                  type="number"
                  step="0.1"
                  value={leftArmCm}
                  onChange={(e) => setLeftArmCm(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
                />
              </div>
              <div>
                <label htmlFor="meas-rarm" className="mb-1 block text-xs font-medium">
                  Braço direito (cm)
                </label>
                <input
                  id="meas-rarm"
                  type="number"
                  step="0.1"
                  value={rightArmCm}
                  onChange={(e) => setRightArmCm(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={confirmSaveBody}
                onChange={(e) => setConfirmSaveBody(e.target.checked)}
              />
              <span>Confirmo que revisei os valores de referência e desejo criar um novo registro.</span>
            </label>

            <button
              type="submit"
              disabled={!confirmSaveBody}
              className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Registrar medidas
            </button>

            {measData?.weightHistory?.length > 0 && (
              <div className="pt-2 text-xs text-[var(--pf-text-muted)]">
                Último peso salvo:{' '}
                {formatWeight(measData.weightHistory[0].weightKg, weightUnit)} em{' '}
                {new Date(measData.weightHistory[0].recordedAt).toLocaleDateString('pt-BR')}
              </div>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
