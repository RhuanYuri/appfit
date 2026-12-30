import {
  computeTimerSnapshot,
  formatDurationMs,
  type TimestampTimerState,
} from '@pulsofit/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Flag, Pause, Play, Plus, SkipForward, Timer } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { apiFetch } from '../../src/lib/api';
import {
  cancelScheduledNotification,
  scheduleTimerNotification,
  triggerMobileHaptic,
} from '../../src/lib/feedback';
import {
  cacheGet,
  cacheSet,
  enqueueMutation,
  newUuid,
  timerStateLoad,
  timerStateSave,
} from '../../src/lib/sqlite';
import { AnimatedPressable } from '../../src/ui/AnimatedPressable';
import { ProgressRing } from '../../src/ui/AnimatedProgress';
import { Celebration } from '../../src/ui/Celebration';
import { FadeIn } from '../../src/ui/FadeIn';
import { Hero } from '../../src/ui/Hero';
import { gradients, shadow } from '../../src/ui/motion';

export default function SessionExecutionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, isOnline, tokens, refreshSync } = useAuth();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const [session, setSession] = useState<any>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [restNotifId, setRestNotifId] = useState<string | null>(null);
  const [celebrationMsg, setCelebrationMsg] = useState<string | null>(null);
  const [showExStopwatch, setShowExStopwatch] = useState(false);

  const [restTimer, setRestTimer] = useState<TimestampTimerState>({
    mode: 'countdown',
    targetMs: 60_000,
    running: false,
    startedAtMs: null,
    accumulatedMs: 0,
    alertTriggered: false,
  });

  const [exTimer, setExTimer] = useState<TimestampTimerState>({
    mode: 'auto_stop',
    targetMs: 45_000,
    running: false,
    startedAtMs: null,
    accumulatedMs: 0,
    alertTriggered: false,
  });

  const { data } = useQuery({
    queryKey: ['session', id],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ session: any }>(`/sessions/${id}`);
        await cacheSet(`session-${id}`, res.session);
        return res.session;
      } catch {
        return cacheGet<any>(`session-${id}`);
      }
    },
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (data) setSession(data);
  }, [data]);

  useEffect(() => {
    if (!id) return;
    timerStateLoad<TimestampTimerState>(`rest-${id}`).then((saved) => {
      if (saved) setRestTimer(saved);
    });
    timerStateLoad<TimestampTimerState>(`ex-${id}`).then((saved) => {
      if (saved) setExTimer(saved);
    });
  }, [id]);

  useEffect(() => {
    if (!id) return;
    void timerStateSave(`rest-${id}`, restTimer);
  }, [id, restTimer]);

  useEffect(() => {
    if (!id) return;
    void timerStateSave(`ex-${id}`, exTimer);
  }, [id, exTimer]);

  useEffect(() => {
    if (!restTimer.running && !exTimer.running) return;
    const interval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      if (restTimer.running) {
        const snap = computeTimerSnapshot(restTimer, current);
        if (snap.finished && !restTimer.alertTriggered) {
          void triggerMobileHaptic(me?.preferences.hapticsEnabled ?? true, 'success');
          setRestTimer((prev) => ({
            ...prev,
            running: false,
            startedAtMs: null,
            accumulatedMs: prev.targetMs,
            alertTriggered: true,
          }));
        }
      }

      if (exTimer.running) {
        const snap = computeTimerSnapshot(exTimer, current);
        if (snap.shouldAlert) {
          void triggerMobileHaptic(me?.preferences.hapticsEnabled ?? true, 'success');
        }
        if (snap.shouldAutoPause) {
          setExTimer((prev) => ({
            ...prev,
            running: false,
            startedAtMs: null,
            accumulatedMs: snap.elapsedMs,
            alertTriggered: true,
          }));
        } else if (snap.shouldAlert) {
          setExTimer((prev) => ({ ...prev, alertTriggered: true }));
        }
      }
    }, 250);
    return () => clearInterval(interval);
  }, [restTimer, exTimer, me?.preferences.hapticsEnabled]);

  if (!session) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: tokens.background,
        }}
      >
        <Text style={{ color: tokens.textMuted }}>Carregando treino...</Text>
      </View>
    );
  }

  const exercises = session.exercises ?? [];
  const currentEx = exercises[activeIdx];
  const restSnap = computeTimerSnapshot(restTimer, nowMs);
  const exSnap = computeTimerSnapshot(exTimer, nowMs);
  const restPct =
    restTimer.targetMs > 0
      ? Math.round(((restTimer.targetMs - restSnap.remainingMs) / restTimer.targetMs) * 100)
      : 100;

  async function saveSets(sessionExerciseId: string, updatedSets: any[]) {
    const nextSession = {
      ...session,
      exercises: exercises.map((ex: any) =>
        ex.id === sessionExerciseId ? { ...ex, sets: updatedSets } : ex,
      ),
    };
    setSession(nextSession);
    await cacheSet(`session-${session.id}`, nextSession);

    if (isOnline) {
      try {
        const res = await apiFetch<{ session: any }>(
          `/sessions/${session.id}/exercises/${sessionExerciseId}/sets`,
          { method: 'PUT', body: JSON.stringify({ sets: updatedSets }) },
        );
        setSession(res.session);
        qc.setQueryData(['session', id], res.session);
        return;
      } catch {
        // Offline fallback
      }
    }

    for (const s of updatedSets) {
      await enqueueMutation('workout_set_upsert', { ...s, sessionExerciseId });
    }
    await refreshSync();
  }

  async function startRestCountdown(seconds: number) {
    const now = Date.now();
    setNowMs(now);
    await cancelScheduledNotification(restNotifId);
    const notifId = await scheduleTimerNotification(
      me?.preferences.notificationsEnabled ?? true,
      'Descanso concluído!',
      'Pronto para a próxima série.',
      seconds,
    );
    setRestNotifId(notifId);
    setRestTimer({
      mode: 'countdown',
      targetMs: seconds * 1000,
      running: true,
      startedAtMs: now,
      accumulatedMs: 0,
      alertTriggered: false,
    });
  }

  async function toggleSet(setIdx: number) {
    if (!currentEx) return;
    await triggerMobileHaptic(me?.preferences.hapticsEnabled ?? true, 'light');
    const updated = currentEx.sets.map((s: any, i: number) =>
      i === setIdx ? { ...s, isCompleted: !s.isCompleted } : s,
    );
    const completedNow = updated[setIdx]?.isCompleted;
    await saveSets(currentEx.id, updated);
    if (completedNow && (me?.preferences.autoStartRestTimer ?? true)) {
      await startRestCountdown(currentEx.restSeconds ?? 60);
    }
  }

  async function finishSession(partial = false) {
    const status = partial ? 'completed_partial' : 'completed';
    const endedAt = new Date().toISOString();
    if (isOnline) {
      try {
        await apiFetch(`/sessions/${session.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status, endedAt }),
        });
        await qc.invalidateQueries({ queryKey: ['sessions'] });
        await qc.invalidateQueries({ queryKey: ['gamification'] });
        if (me?.preferences.gamificationMode === 'full') {
          await triggerMobileHaptic(me?.preferences.hapticsEnabled ?? true, 'success');
          setCelebrationMsg(partial ? 'Sessão parcial salva! Cada passo conta.' : 'Treino concluído! Excelente constância.');
          return;
        }
        router.replace('/(tabs)');
        return;
      } catch {
        // Offline fallback
      }
    }
    await enqueueMutation('workout_session_upsert', { ...session, status, endedAt });
    await refreshSync();
    router.replace('/(tabs)');
  }

  const card = [styles.card, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }];

  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 48, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Header */}
        <FadeIn index={0}>
          <Hero colors={gradients.hero}>
            <Text style={styles.heroKicker}>
              Exercício {exercises.length > 0 ? activeIdx + 1 : 0} de {exercises.length}
            </Text>
            <Text style={styles.heroTitle}>{session.templateNameSnapshot}</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <AnimatedPressable
                onPress={() => finishSession(true)}
                style={[styles.heroAction, { backgroundColor: 'rgba(255,255,255,0.2)' }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Parcial</Text>
              </AnimatedPressable>
              <AnimatedPressable onPress={() => finishSession(false)} style={{ flex: 1 }}>
                <LinearGradient colors={gradients.success} style={styles.heroAction}>
                  <Flag size={18} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>Finalizar</Text>
                </LinearGradient>
              </AnimatedPressable>
            </View>
          </Hero>
        </FadeIn>

        {/* Rest Countdown with Ring */}
        <FadeIn index={1}>
          <View style={[card, { backgroundColor: tokens.primaryLight, borderColor: tokens.primary }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <ProgressRing
                pct={restPct}
                size={84}
                stroke={8}
                color={tokens.primary}
                trackColor="rgba(124,58,237,0.18)"
              >
                <Text style={{ color: tokens.primaryDark, fontSize: 17, fontWeight: '900' }}>
                  {formatDurationMs(restSnap.remainingMs)}
                </Text>
              </ProgressRing>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: tokens.primaryDark, fontWeight: '800', fontSize: 15 }}>
                  Descanso entre séries
                </Text>
                <Text style={{ color: tokens.textMuted, fontSize: 12 }}>
                  Recuperação faz parte do treino.
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <AnimatedPressable
                onPress={() => setRestTimer((t) => ({ ...t, targetMs: Math.max(10_000, t.targetMs - 15_000) }))}
                style={[styles.smallBtn, { backgroundColor: tokens.surface }]}
              >
                <Text style={{ color: tokens.text, fontWeight: '700' }}>-15s</Text>
              </AnimatedPressable>
              <AnimatedPressable
                onPress={() => setRestTimer((t) => ({ ...t, targetMs: t.targetMs + 15_000 }))}
                style={[styles.smallBtn, { backgroundColor: tokens.surface }]}
              >
                <Text style={{ color: tokens.text, fontWeight: '700' }}>+15s</Text>
              </AnimatedPressable>
              <AnimatedPressable
                onPress={async () => {
                  await cancelScheduledNotification(restNotifId);
                  setRestTimer((t) => ({ ...t, running: false, startedAtMs: null, accumulatedMs: t.targetMs }));
                }}
                style={{ flex: 1 }}
              >
                <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.smallBtn}>
                  <SkipForward size={16} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Pular descanso</Text>
                </LinearGradient>
              </AnimatedPressable>
            </View>
          </View>
        </FadeIn>

        {/* Exercise Stopwatch (auto-shown for time/distance; compact button otherwise) */}
        {(currentEx?.trackingTypeSnapshot === 'time' ||
          currentEx?.trackingTypeSnapshot === 'distance' ||
          showExStopwatch ||
          exTimer.running) && (
          <FadeIn index={2}>
            <View style={card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Timer size={18} color={tokens.primary} />
                  <Text style={{ color: tokens.text, fontWeight: '800' }}>
                    Cronômetro ({exTimer.mode === 'auto_stop' ? 'Parada auto' : 'Contínuo'})
                  </Text>
                </View>
                <Text style={{ color: tokens.text, fontSize: 28, fontWeight: '900' }}>
                  {formatDurationMs(exSnap.elapsedMs)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <AnimatedPressable
                  onPress={() =>
                    setExTimer((t) => ({
                      ...t,
                      mode: t.mode === 'auto_stop' ? 'continuous' : 'auto_stop',
                    }))
                  }
                  style={[styles.smallBtn, { borderColor: tokens.border, borderWidth: 1 }]}
                >
                  <Text style={{ color: tokens.text, fontSize: 12, fontWeight: '600' }}>Alternar modo</Text>
                </AnimatedPressable>
                <AnimatedPressable
                  onPress={() => {
                    const now = Date.now();
                    setNowMs(now);
                    setExTimer((t) =>
                      t.running && t.startedAtMs
                        ? { ...t, running: false, startedAtMs: null, accumulatedMs: t.accumulatedMs + (now - t.startedAtMs) }
                        : { ...t, running: true, startedAtMs: now },
                    );
                  }}
                  style={{ flex: 1 }}
                >
                  <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.smallBtn}>
                    {exTimer.running ? <Pause size={16} color="#FFFFFF" /> : <Play size={16} color="#FFFFFF" />}
                    <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                      {exTimer.running ? 'Pausar' : 'Iniciar'}
                    </Text>
                  </LinearGradient>
                </AnimatedPressable>
              </View>
            </View>
          </FadeIn>
        )}
        {!(
          currentEx?.trackingTypeSnapshot === 'time' ||
          currentEx?.trackingTypeSnapshot === 'distance' ||
          showExStopwatch ||
          exTimer.running
        ) && (
          <AnimatedPressable
            onPress={() => setShowExStopwatch(true)}
            style={[
              styles.smallBtn,
              {
                alignSelf: 'flex-start',
                backgroundColor: tokens.surface,
                borderColor: tokens.border,
                borderWidth: 1,
              },
            ]}
          >
            <Timer size={16} color={tokens.primary} />
            <Text style={{ color: tokens.textMuted, fontSize: 13, fontWeight: '700' }}>
              Usar cronômetro do exercício
            </Text>
          </AnimatedPressable>
        )}

        {/* Current Exercise Sets (One-Handed Big Controls) */}
        {currentEx && (
          <FadeIn index={3}>
            <View style={card}>
              <Text style={{ color: tokens.text, fontSize: 20, fontWeight: '900' }}>
                {currentEx.exerciseNameSnapshot}
              </Text>
              {currentEx.previousSets?.length > 0 && (
                <Text style={{ color: tokens.textMuted, fontSize: 12 }}>
                  Referência anterior:{' '}
                  {currentEx.previousSets
                    .map((p: any) => `${p.reps ?? '-'}x ${p.loadKg ?? '-'}kg`)
                    .join(' · ')}
                </Text>
              )}

              {currentEx.sets.map((s: any, idx: number) => (
                <View
                  key={s.id}
                  style={[
                    styles.setRow,
                    {
                      backgroundColor: s.isCompleted ? 'rgba(21,128,61,0.12)' : tokens.surfaceAlt,
                      borderColor: s.isCompleted ? tokens.success : 'transparent',
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text style={{ color: tokens.textMuted, fontWeight: '800', width: 28 }}>#{s.setNumber}</Text>
                  <TextInput
                    keyboardType="decimal-pad"
                    placeholder="kg"
                    placeholderTextColor={tokens.textMuted}
                    value={s.loadKg != null ? String(s.loadKg) : ''}
                    onChangeText={(v) => {
                      const updated = currentEx.sets.map((item: any, i: number) =>
                        i === idx ? { ...item, loadKg: v ? Number(v) : null } : item,
                      );
                      void saveSets(currentEx.id, updated);
                    }}
                    style={[
                      styles.setInput,
                      { borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.surface },
                    ]}
                  />
                  <TextInput
                    keyboardType="number-pad"
                    placeholder="reps"
                    placeholderTextColor={tokens.textMuted}
                    value={s.reps != null ? String(s.reps) : ''}
                    onChangeText={(v) => {
                      const updated = currentEx.sets.map((item: any, i: number) =>
                        i === idx ? { ...item, reps: v ? Number(v) : null } : item,
                      );
                      void saveSets(currentEx.id, updated);
                    }}
                    style={[
                      styles.setInput,
                      { borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.surface },
                    ]}
                  />
                  <AnimatedPressable
                    onPress={() => toggleSet(idx)}
                    haptic={false}
                    style={[
                      styles.checkBtn,
                      { backgroundColor: s.isCompleted ? tokens.success : tokens.primary },
                    ]}
                  >
                    <Check size={22} color="#FFFFFF" />
                  </AnimatedPressable>
                </View>
              ))}

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
                <AnimatedPressable
                  onPress={() =>
                    saveSets(currentEx.id, [
                      ...currentEx.sets,
                      { id: newUuid(), setNumber: currentEx.sets.length + 1, reps: 10, loadKg: null, isCompleted: false },
                    ])
                  }
                  style={[styles.bigBtn, { flex: 1, borderWidth: 1, borderColor: tokens.border }]}
                >
                  <Plus size={18} color={tokens.text} />
                  <Text numberOfLines={1} style={{ color: tokens.text, fontWeight: '700' }}>
                    Série
                  </Text>
                </AnimatedPressable>
                {activeIdx < exercises.length - 1 && (
                  <AnimatedPressable onPress={() => setActiveIdx((i) => i + 1)} style={{ flex: 1 }}>
                    <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.bigBtn}>
                      <Text numberOfLines={1} style={{ color: '#FFFFFF', fontWeight: '800' }}>
                        Próximo ›
                      </Text>
                    </LinearGradient>
                  </AnimatedPressable>
                )}
              </View>
            </View>
          </FadeIn>
        )}
      </ScrollView>

      <Celebration
        visible={Boolean(celebrationMsg)}
        message={celebrationMsg ?? ''}
        onDone={() => {
          setCelebrationMsg(null);
          router.replace('/(tabs)');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heroKicker: { color: '#DDD6FE', fontSize: 13, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', letterSpacing: -0.4 },
  heroAction: {
    minHeight: 50,
    borderRadius: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  card: { borderRadius: 24, borderWidth: 1, padding: 18, gap: 12 },
  bigBtn: {
    minHeight: 56,
    borderRadius: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  smallBtn: {
    minHeight: 46,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, padding: 10 },
  setInput: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  checkBtn: { minHeight: 54, minWidth: 58, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
});
