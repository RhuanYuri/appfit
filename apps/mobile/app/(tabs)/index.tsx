import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  Award,
  CheckCircle2,
  Flame,
  MapPin,
  Play,
  Plus,
  Sparkles,
  Target,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { apiFetch } from '../../src/lib/api';
import { cacheGet, cacheSet, enqueueMutation, newUuid } from '../../src/lib/sqlite';
import { AnimatedPressable } from '../../src/ui/AnimatedPressable';
import { AnimatedProgressBar, ProgressRing } from '../../src/ui/AnimatedProgress';
import { FadeIn } from '../../src/ui/FadeIn';
import { Hero } from '../../src/ui/Hero';
import { shadow } from '../../src/ui/motion';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function HomeTab() {
  const { me, isOnline, pendingSync, tokens, refreshSync } = useAuth();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [openModalVisible, setOpenModalVisible] = useState(false);
  const [busyAction, setBusyAction] = useState<'finish' | 'new' | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const { data: workouts } = useQuery({
    queryKey: ['workouts'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: any[] }>('/workouts');
        await cacheSet('workouts', res);
        return res;
      } catch {
        return (await cacheGet<{ items: any[] }>('workouts')) ?? { items: [] };
      }
    },
  });

  const { data: sessions } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: any[] }>('/sessions');
        await cacheSet('sessions', res);
        return res;
      } catch {
        return (await cacheGet<{ items: any[] }>('sessions')) ?? { items: [] };
      }
    },
  });

  const { data: calendar } = useQuery({
    queryKey: ['calendar', today, nextWeek],
    queryFn: () => apiFetch<{ items: any[] }>(`/calendar?from=${today}&to=${nextWeek}`),
    enabled: isOnline,
  });

  const { data: gamification } = useQuery({
    queryKey: ['gamification'],
    queryFn: () => apiFetch<any>('/gamification/summary'),
    enabled: isOnline,
  });

  const nextPlanned = calendar?.items?.find(
    (i) => i.scheduleType === 'workout' && i.visualStatus === 'planned',
  );
  const openSession = (sessions?.items ?? []).find(
    (s: any) => s.status === 'in_progress' || s.status === 'paused',
  );
  const suggestedWorkout = workouts?.items?.[0];
  const activeGoals = (gamification?.goals ?? []).filter((g: any) => g.status === 'active');
  const goalPct = activeGoals.length
    ? Math.round(
        (activeGoals.reduce(
          (acc: number, g: any) => acc + Math.min(1, g.currentValue / Math.max(1, g.targetValue)),
          0,
        ) /
          activeGoals.length) *
          100,
      )
    : 0;
  const unlocked = (gamification?.achievements ?? []).filter((a: any) => a.unlocked);
  const showGamification = me?.preferences.gamificationMode !== 'off';

  async function createNewSession() {
    setBusyAction('new');
    try {
      if (isOnline) {
        try {
          const res = await apiFetch<{ session: any }>('/sessions', {
            method: 'POST',
            body: JSON.stringify({
              templateId: nextPlanned?.templateId ?? suggestedWorkout?.id ?? null,
              scheduleId: nextPlanned?.scheduleId ?? null,
              isUnplanned: !nextPlanned,
            }),
          });
          await cacheSet(`session-${res.session.id}`, res.session);
          await qc.invalidateQueries({ queryKey: ['sessions'] });
          setOpenModalVisible(false);
          router.push(`/session/${res.session.id}`);
          return;
        } catch {
          // Fallback offline
        }
      }

      const offlineId = newUuid();
      const tpl = suggestedWorkout;
      const offlineSession = {
        id: offlineId,
        templateId: tpl?.id ?? null,
        templateNameSnapshot: tpl?.name ?? 'Treino Offline',
        status: 'in_progress',
        isUnplanned: !tpl,
        startedAt: new Date().toISOString(),
        exercises: (tpl?.exercises ?? []).map((ex: any, idx: number) => ({
          id: newUuid(),
          exerciseId: ex.exerciseId,
          exerciseNameSnapshot: ex.exerciseName,
          trackingTypeSnapshot: ex.trackingType,
          sortOrder: idx,
          restSeconds: ex.restSeconds ?? 60,
          previousSets: [],
          sets: Array.from({ length: ex.targetSets ?? 3 }, (_, i) => ({
            id: newUuid(),
            setNumber: i + 1,
            reps: ex.targetReps ? parseInt(ex.targetReps, 10) || 10 : 10,
            loadKg: ex.targetLoadKg ?? null,
            isCompleted: false,
          })),
        })),
      };
      await cacheSet(`session-${offlineId}`, offlineSession);
      await enqueueMutation('workout_session_upsert', offlineSession);
      await refreshSync();
      setOpenModalVisible(false);
      router.push(`/session/${offlineId}`);
    } finally {
      setBusyAction(null);
    }
  }

  async function finishPreviousAndStartNew() {
    if (!openSession) {
      await createNewSession();
      return;
    }
    setBusyAction('finish');
    const endedAt = new Date().toISOString();
    try {
      if (isOnline) {
        try {
          await apiFetch(`/sessions/${openSession.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'completed', endedAt }),
          });
          await qc.invalidateQueries({ queryKey: ['gamification'] });
        } catch {
          await enqueueMutation('workout_session_upsert', {
            ...openSession,
            status: 'completed',
            endedAt,
          });
          await refreshSync();
        }
      } else {
        await enqueueMutation('workout_session_upsert', {
          ...openSession,
          status: 'completed',
          endedAt,
        });
        await refreshSync();
      }
      await qc.invalidateQueries({ queryKey: ['sessions'] });
      await createNewSession();
    } finally {
      setBusyAction(null);
    }
  }

  function handleStartPress() {
    if (openSession) {
      setOpenModalVisible(true);
      return;
    }
    void createNewSession();
  }

  const firstName = me?.profile.fullName.split(' ')[0] ?? 'Atleta';
  const card = [styles.card, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 130, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <FadeIn index={0} style={styles.topRow}>
        <View style={[styles.pill, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          {isOnline ? <Wifi size={14} color={tokens.success} /> : <WifiOff size={14} color={tokens.warning} />}
          <Text style={{ color: tokens.text, fontSize: 12, fontWeight: '700' }}>
            {isOnline ? 'Sincronizado' : `Offline · ${pendingSync} pendente(s)`}
          </Text>
        </View>
        <AnimatedPressable
          onPress={() => router.push('/gyms')}
          style={[styles.pill, { backgroundColor: tokens.primaryLight, borderColor: tokens.primaryLight }]}
        >
          <MapPin size={14} color={tokens.primary} />
          <Text style={{ color: tokens.primary, fontSize: 12, fontWeight: '800' }}>Academias</Text>
        </AnimatedPressable>
      </FadeIn>

      <FadeIn index={1}>
        <Hero>
          <Text style={styles.heroKicker}>{greeting()} 👋</Text>
          <Text style={styles.heroGreet}>{firstName}, vamos no seu ritmo!</Text>
          <Text style={styles.heroSub}>
            {nextPlanned
              ? `Próximo: ${nextPlanned.templateName} · ${nextPlanned.date}`
              : suggestedWorkout
                ? `Sugestão de hoje: ${suggestedWorkout.name}`
                : 'Crie seu primeiro treino ou comece uma atividade livre.'}
          </Text>
          <AnimatedPressable onPress={handleStartPress} style={styles.heroBtn} scaleTo={0.94}>
            <Play size={20} color="#5B21B6" fill="#5B21B6" />
            <Text style={styles.heroBtnText}>
              {openSession ? 'Continuar ou iniciar treino' : 'Iniciar treino agora'}
            </Text>
          </AnimatedPressable>
        </Hero>
      </FadeIn>

      <FadeIn index={2} style={styles.statsRow}>
        <View style={[styles.stat, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <Flame size={20} color="#F97316" />
          <Text style={[styles.statValue, { color: tokens.text }]}>{gamification?.level.consistentWeeks ?? 0}</Text>
          <Text style={[styles.statLabel, { color: tokens.textMuted }]}>semanas ativas</Text>
        </View>
        <View style={[styles.stat, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <Sparkles size={20} color={tokens.primary} />
          <Text style={[styles.statValue, { color: tokens.text }]}>{(sessions?.items ?? []).length}</Text>
          <Text style={[styles.statLabel, { color: tokens.textMuted }]}>sessões</Text>
        </View>
        <View style={[styles.stat, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <Award size={20} color="#F59E0B" />
          <Text style={[styles.statValue, { color: tokens.text }]}>{unlocked.length}</Text>
          <Text style={[styles.statLabel, { color: tokens.textMuted }]}>conquistas</Text>
        </View>
      </FadeIn>

      <FadeIn index={3}>
        <View style={card}>
          <View style={styles.cardHeader}>
            <Target size={18} color={tokens.primary} />
            <Text style={[styles.cardTitle, { color: tokens.text }]}>Metas pessoais</Text>
          </View>
          {activeGoals.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <ProgressRing pct={goalPct} color={tokens.primary} trackColor={tokens.primaryLight} size={88}>
                <Text style={{ color: tokens.text, fontWeight: '900', fontSize: 18 }}>{goalPct}%</Text>
              </ProgressRing>
              <View style={{ flex: 1, gap: 8 }}>
                {activeGoals.slice(0, 3).map((g: any) => (
                  <View key={g.id} style={{ gap: 4 }}>
                    <Text style={{ color: tokens.text, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>
                      {g.title} · {g.currentValue}/{g.targetValue}
                    </Text>
                    <AnimatedProgressBar
                      pct={(g.currentValue / Math.max(1, g.targetValue)) * 100}
                      trackColor={tokens.primaryLight}
                      height={6}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Text style={{ color: tokens.textMuted, fontSize: 13 }}>
              Crie metas leves e pausáveis na aba Evolução. Sem pressão.
            </Text>
          )}
        </View>
      </FadeIn>

      {showGamification && gamification && (
        <FadeIn index={4}>
          <View style={card}>
            <View style={styles.cardHeader}>
              <Award size={18} color={tokens.primary} />
              <Text style={[styles.cardTitle, { color: tokens.text }]}>
                Nível {gamification.level.level} · {gamification.level.title}
              </Text>
            </View>
            <AnimatedProgressBar
              pct={gamification.level.progressPct}
              trackColor={tokens.primaryLight}
              colors={['#C4B5FD', gamification.level.color ?? '#7C3AED']}
              height={12}
            />
            <Text style={{ color: tokens.textMuted, fontSize: 12 }}>
              {gamification.level.totalXp} XP
              {gamification.level.nextLevelXp ? ` / ${gamification.level.nextLevelXp} XP` : ' · nível máximo'}
            </Text>
            {unlocked.length > 0 && (
              <View style={styles.chips}>
                {unlocked.slice(0, 3).map((a: any) => (
                  <View key={a.id} style={[styles.chip, { backgroundColor: tokens.primaryLight }]}>
                    <Sparkles size={12} color={tokens.primary} />
                    <Text style={{ color: tokens.primaryDark, fontSize: 12, fontWeight: '700' }}>{a.title}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </FadeIn>
      )}

      <FadeIn index={5}>
        <View style={card}>
          <Text style={[styles.cardTitle, { color: tokens.text }]}>Atividades recentes</Text>
          {(sessions?.items ?? []).slice(0, 3).map((s) => (
            <AnimatedPressable
              key={s.id}
              onPress={() => router.push(`/session/${s.id}`)}
              style={[styles.rowItem, { backgroundColor: tokens.surfaceAlt }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: tokens.text, fontWeight: '700' }} numberOfLines={1}>
                  {s.templateNameSnapshot}
                </Text>
                <Text style={{ color: tokens.textMuted, fontSize: 12 }}>
                  {new Date(s.startedAt).toLocaleDateString('pt-BR')} · {s.locationLabel ?? 'Sem local'}
                </Text>
              </View>
              <Text style={{ color: tokens.primary, fontWeight: '800', fontSize: 12 }}>Abrir ›</Text>
            </AnimatedPressable>
          ))}
          {(sessions?.items ?? []).length === 0 && (
            <Text style={{ color: tokens.textMuted, fontSize: 13 }}>
              Nenhuma sessão ainda. Comece quando se sentir confortável. 💜
            </Text>
          )}
        </View>
      </FadeIn>
      <Modal
        visible={openModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!busyAction) setOpenModalVisible(false);
        }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => {
            if (!busyAction) setOpenModalVisible(false);
          }}
        >
          <Pressable
            style={[
              styles.modalCard,
              shadow.strong,
              { backgroundColor: tokens.surface, borderColor: tokens.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: tokens.text }]}>
                Você tem um treino aberto
              </Text>
              <AnimatedPressable
                onPress={() => setOpenModalVisible(false)}
                disabled={Boolean(busyAction)}
                style={styles.modalClose}
              >
                <X size={20} color={tokens.textMuted} />
              </AnimatedPressable>
            </View>
            <Text style={{ color: tokens.textMuted, fontSize: 14, lineHeight: 20 }}>
              <Text style={{ color: tokens.text, fontWeight: '800' }}>
                {openSession?.templateNameSnapshot ?? 'Treino em andamento'}
              </Text>{' '}
              ainda está {openSession?.status === 'paused' ? 'pausado' : 'em andamento'}. O que você deseja fazer?
            </Text>

            <View style={{ gap: 10, marginTop: 6 }}>
              <AnimatedPressable
                disabled={Boolean(busyAction)}
                onPress={() => {
                  setOpenModalVisible(false);
                  if (openSession) router.push(`/session/${openSession.id}`);
                }}
                style={[styles.modalBtn, { backgroundColor: tokens.primary }]}
              >
                <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
                <Text style={styles.modalBtnPrimaryText}>Continuar treino aberto</Text>
              </AnimatedPressable>

              <AnimatedPressable
                disabled={Boolean(busyAction)}
                onPress={() => void finishPreviousAndStartNew()}
                style={[styles.modalBtn, { backgroundColor: tokens.primaryLight }]}
              >
                <CheckCircle2 size={18} color={tokens.primary} />
                <Text style={{ color: tokens.primary, fontSize: 15, fontWeight: '800' }}>
                  {busyAction === 'finish'
                    ? 'Finalizando e iniciando...'
                    : 'Finalizar anterior e iniciar novo'}
                </Text>
              </AnimatedPressable>

              <AnimatedPressable
                disabled={Boolean(busyAction)}
                onPress={() => void createNewSession()}
                style={[
                  styles.modalBtn,
                  { backgroundColor: tokens.surfaceAlt, borderWidth: 1, borderColor: tokens.border },
                ]}
              >
                <Plus size={18} color={tokens.text} />
                <Text style={{ color: tokens.text, fontSize: 15, fontWeight: '700' }}>
                  {busyAction === 'new' ? 'Iniciando...' : 'Iniciar novo treino'}
                </Text>
              </AnimatedPressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroKicker: { color: '#DDD6FE', fontSize: 14, fontWeight: '700' },
  heroGreet: { color: '#FFFFFF', fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
  heroSub: { color: '#EDE9FE', fontSize: 14, lineHeight: 20 },
  heroBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
  heroBtnText: { color: '#5B21B6', fontSize: 16, fontWeight: '900' },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, borderRadius: 20, borderWidth: 1, padding: 14, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 24, fontWeight: '900' },
  statLabel: { fontSize: 11, fontWeight: '600' },
  card: { borderRadius: 24, borderWidth: 1, padding: 18, gap: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  rowItem: { borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 12, 18, 0.62)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitle: { fontSize: 19, fontWeight: '900', flex: 1 },
  modalClose: { padding: 4 },
  modalBtn: {
    minHeight: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  modalBtnPrimaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
