import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { CheckCircle2, Clock, Moon, Play, Plus, CalendarDays } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { apiFetch } from '../../src/lib/api';
import { AnimatedPressable } from '../../src/ui/AnimatedPressable';
import { FadeIn } from '../../src/ui/FadeIn';
import { shadow } from '../../src/ui/motion';

const WEEKDAYS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

const STATUS: Record<string, { label: string; color: string; Icon: React.ComponentType<any> }> = {
  planned: { label: 'Planejado', color: '#7C3AED', Icon: CalendarDays },
  in_progress: { label: 'Em andamento', color: '#0284C7', Icon: Clock },
  completed: { label: 'Concluído', color: '#15803D', Icon: CheckCircle2 },
  partial: { label: 'Parcial', color: '#B45309', Icon: Clock },
  rest: { label: 'Descanso', color: '#0D9488', Icon: Moon },
};

export default function CalendarTab() {
  const { tokens } = useAuth();
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const weekEnd = new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10);
  const [selected, setSelected] = useState<string>(today);

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(Date.now() + i * 86400000);
        return { iso: d.toISOString().slice(0, 10), dow: WEEKDAYS[d.getDay()]!, num: d.getDate() };
      }),
    [],
  );

  const { data: cal } = useQuery({
    queryKey: ['calendar', today, weekEnd],
    queryFn: () => apiFetch<{ items: any[] }>(`/calendar?from=${today}&to=${weekEnd}`),
  });

  async function scheduleRest(date: string) {
    await apiFetch('/calendar/schedules', {
      method: 'POST',
      body: JSON.stringify({
        scheduleType: 'rest',
        scheduledDate: date,
        notes: 'Dia de recuperação planejado',
      }),
    });
    await qc.invalidateQueries({ queryKey: ['calendar'] });
  }

  async function logUnplanned() {
    const res = await apiFetch<{ session: { id: string } }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ nameSnapshot: 'Atividade não planejada', isUnplanned: true }),
    });
    router.push(`/session/${res.session.id}`);
  }

  async function startItem(item: any) {
    if (item.sessionId) {
      router.push(`/session/${item.sessionId}`);
      return;
    }
    const res = await apiFetch<{ session: { id: string } }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ templateId: item.templateId, scheduleId: item.scheduleId }),
    });
    router.push(`/session/${res.session.id}`);
  }

  const dayItems = (cal?.items ?? []).filter((i) => i.date === selected);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <FadeIn index={0}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {days.map((d) => {
            const active = d.iso === selected;
            const count = (cal?.items ?? []).filter((i) => i.date === d.iso).length;
            return (
              <AnimatedPressable
                key={d.iso}
                onPress={() => setSelected(d.iso)}
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${d.dow} ${d.num}`}
              >
                {active ? (
                  <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={[styles.day, shadow.strong]}>
                    <Text style={[styles.dow, { color: '#EDE9FE' }]}>{d.dow}</Text>
                    <Text style={[styles.num, { color: '#FFFFFF' }]}>{d.num}</Text>
                    <View style={[styles.dot, { backgroundColor: count ? '#FFFFFF' : 'transparent' }]} />
                  </LinearGradient>
                ) : (
                  <View
                    style={[
                      styles.day,
                      { backgroundColor: tokens.surface, borderColor: tokens.border, borderWidth: 1 },
                    ]}
                  >
                    <Text style={[styles.dow, { color: tokens.textMuted }]}>{d.dow}</Text>
                    <Text style={[styles.num, { color: tokens.text }]}>{d.num}</Text>
                    <View style={[styles.dot, { backgroundColor: count ? tokens.primary : 'transparent' }]} />
                  </View>
                )}
              </AnimatedPressable>
            );
          })}
        </ScrollView>
      </FadeIn>

      <FadeIn index={1} style={{ flexDirection: 'row', gap: 10 }}>
        <AnimatedPressable
          onPress={() => scheduleRest(selected)}
          style={[styles.quick, { backgroundColor: tokens.surface, borderColor: tokens.border, flex: 1 }]}
        >
          <Moon size={16} color="#0D9488" />
          <Text style={{ color: tokens.text, fontWeight: '700', fontSize: 13 }}>Marcar descanso</Text>
        </AnimatedPressable>
        <AnimatedPressable onPress={logUnplanned} style={{ flex: 1 }}>
          <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.quick}>
            <Plus size={16} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>Atividade avulsa</Text>
          </LinearGradient>
        </AnimatedPressable>
      </FadeIn>

      {dayItems.map((item, idx) => {
        const meta = STATUS[item.visualStatus] ?? STATUS.planned!;
        const Icon = meta.Icon;
        return (
          <FadeIn key={`${item.scheduleId ?? item.sessionId}-${idx}`} index={idx + 2}>
            <View
              style={[
                styles.card,
                shadow.soft,
                { backgroundColor: tokens.surface, borderColor: tokens.border },
              ]}
            >
              <View style={[styles.stripe, { backgroundColor: meta.color }]} />
              <View style={{ flex: 1, padding: 14, gap: 6 }}>
                <Text style={{ color: tokens.text, fontSize: 16, fontWeight: '800' }}>{item.templateName}</Text>
                <View style={[styles.badge, { backgroundColor: `${meta.color}1F` }]}>
                  <Icon size={12} color={meta.color} />
                  <Text style={{ color: meta.color, fontSize: 12, fontWeight: '800' }}>{meta.label}</Text>
                </View>
              </View>
              {item.scheduleType === 'workout' && (
                <AnimatedPressable onPress={() => startItem(item)} style={{ marginRight: 14 }}>
                  <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.play}>
                    <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                  </LinearGradient>
                </AnimatedPressable>
              )}
            </View>
          </FadeIn>
        );
      })}

      {dayItems.length === 0 && (
        <FadeIn index={2}>
          <View style={[styles.empty, { borderColor: tokens.border }]}>
            <Text style={{ fontSize: 34 }}>🌿</Text>
            <Text style={{ color: tokens.text, fontWeight: '800' }}>Dia livre</Text>
            <Text style={{ color: tokens.textMuted, textAlign: 'center', fontSize: 13 }}>
              Nada agendado. Dias livres fazem parte da recuperação, nunca contam como falha.
            </Text>
          </View>
        </FadeIn>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  day: { width: 62, height: 86, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dow: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  num: { fontSize: 22, fontWeight: '900' },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  quick: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  card: { borderRadius: 20, borderWidth: 1, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  stripe: { width: 6, alignSelf: 'stretch' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  play: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 24, padding: 30, alignItems: 'center', gap: 6 },
});
