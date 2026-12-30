import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Award, BarChart3, Clock, Dumbbell, Lock, Timer } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { apiFetch } from '../../src/lib/api';
import { AnimatedPressable } from '../../src/ui/AnimatedPressable';
import { AnimatedProgressBar, ProgressRing } from '../../src/ui/AnimatedProgress';
import { FadeIn } from '../../src/ui/FadeIn';
import { shadow } from '../../src/ui/motion';

export default function ProgressTab() {
  const { me, tokens, refreshMe } = useAuth();
  const qc = useQueryClient();
  const [weightInput, setWeightInput] = useState('');

  const { data: overview } = useQuery({
    queryKey: ['reports-overview'],
    queryFn: () => apiFetch<any>('/reports/overview'),
  });
  const { data: gam } = useQuery({
    queryKey: ['gamification'],
    queryFn: () => apiFetch<any>('/gamification/summary'),
  });
  const { data: meas } = useQuery({
    queryKey: ['measurements'],
    queryFn: () => apiFetch<any>('/measurements/summary'),
  });

  function saveWeight() {
    if (!weightInput) return;
    Alert.alert('Confirmar registro', `Deseja salvar ${weightInput} kg na sua área privada?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        onPress: async () => {
          await apiFetch('/measurements/weight', {
            method: 'POST',
            body: JSON.stringify({ weightKg: Number(weightInput), confirmed: true }),
          });
          setWeightInput('');
          await qc.invalidateQueries({ queryKey: ['measurements'] });
        },
      },
    ]);
  }

  const card = [styles.card, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }];
  const muscles: Array<{ muscle: string; count: number }> = (overview?.muscleDistribution ?? []).slice(0, 5);
  const maxMuscle = Math.max(1, ...muscles.map((m) => m.count));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <FadeIn index={0}>
        <LinearGradient
          colors={['#0EA5E9', '#6366F1']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.summary, shadow.strong]}
        >
          <View style={styles.row}>
            <BarChart3 size={18} color="#FFFFFF" />
            <Text style={styles.summaryTitle}>Seu resumo</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={styles.kpi}>
              <Dumbbell size={18} color="#E0E7FF" />
              <Text style={styles.kpiValue}>{overview?.totalSessions ?? 0}</Text>
              <Text style={styles.kpiLabel}>sessões</Text>
            </View>
            <View style={styles.kpi}>
              <Clock size={18} color="#E0E7FF" />
              <Text style={styles.kpiValue}>{overview?.avgSessionDurationMin ?? 0}</Text>
              <Text style={styles.kpiLabel}>min médios</Text>
            </View>
            <View style={styles.kpi}>
              <Timer size={18} color="#E0E7FF" />
              <Text style={styles.kpiValue}>{overview?.avgRestSeconds ?? 0}</Text>
              <Text style={styles.kpiLabel}>s descanso</Text>
            </View>
          </View>
        </LinearGradient>
      </FadeIn>

      {me?.preferences.gamificationMode !== 'off' && gam && (
        <FadeIn index={1}>
          <View style={card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <ProgressRing
                pct={gam.level.progressPct}
                color={gam.level.color ?? tokens.primary}
                trackColor={tokens.primaryLight}
                size={92}
              >
                <Award size={26} color={gam.level.color ?? tokens.primary} />
              </ProgressRing>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: tokens.textMuted, fontSize: 12, fontWeight: '700' }}>
                  NÍVEL {gam.level.level}
                </Text>
                <Text style={{ color: tokens.text, fontSize: 18, fontWeight: '900' }}>{gam.level.title}</Text>
                <Text style={{ color: tokens.textMuted, fontSize: 13 }}>
                  {gam.level.totalXp} XP · {gam.level.consistentWeeks} semana(s) consistentes
                </Text>
              </View>
            </View>
          </View>
        </FadeIn>
      )}

      {muscles.length > 0 && (
        <FadeIn index={2}>
          <View style={card}>
            <Text style={[styles.cardTitle, { color: tokens.text }]}>Grupos musculares trabalhados</Text>
            {muscles.map((m) => (
              <View key={m.muscle} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: tokens.text, fontSize: 13, fontWeight: '600' }}>{m.muscle}</Text>
                  <Text style={{ color: tokens.textMuted, fontSize: 12 }}>{m.count}</Text>
                </View>
                <AnimatedProgressBar
                  pct={(m.count / maxMuscle) * 100}
                  trackColor={tokens.primaryLight}
                  height={8}
                />
              </View>
            ))}
          </View>
        </FadeIn>
      )}

      <FadeIn index={3}>
        <View style={card}>
          <View style={styles.row}>
            <Lock size={18} color={tokens.primary} />
            <Text style={[styles.cardTitle, { color: tokens.text }]}>Registros corporais (opcional)</Text>
          </View>
          <Text style={{ color: tokens.textMuted, fontSize: 12 }}>
            Privados e totalmente desvinculados de XP, conquistas e metas.
          </Text>

          {!meas?.consentGranted ? (
            <AnimatedPressable
              onPress={async () => {
                await apiFetch('/users/me/preferences', {
                  method: 'PATCH',
                  body: JSON.stringify({ consentBodyMetrics: true }),
                });
                await refreshMe();
                await qc.invalidateQueries({ queryKey: ['measurements'] });
              }}
            >
              <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.btn}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Ativar área privada opcional</Text>
              </LinearGradient>
            </AnimatedPressable>
          ) : (
            <View style={{ gap: 10 }}>
              {meas?.latestWeight && (
                <Text style={{ color: tokens.textMuted, fontSize: 13 }}>
                  Última referência: {meas.latestWeight.weightKg} kg
                </Text>
              )}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  placeholder="Novo peso (kg)"
                  placeholderTextColor={tokens.textMuted}
                  keyboardType="decimal-pad"
                  value={weightInput}
                  onChangeText={setWeightInput}
                  style={[
                    styles.input,
                    { flex: 1, borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.background },
                  ]}
                />
                <AnimatedPressable onPress={saveWeight}>
                  <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={[styles.btn, { paddingHorizontal: 20 }]}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Salvar</Text>
                  </LinearGradient>
                </AnimatedPressable>
              </View>
            </View>
          )}
        </View>
      </FadeIn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  summary: { borderRadius: 28, padding: 20, gap: 16 },
  summaryTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  kpi: { alignItems: 'center', gap: 4, flex: 1 },
  kpiValue: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  kpiLabel: { color: '#E0E7FF', fontSize: 11, fontWeight: '600' },
  card: { borderRadius: 24, borderWidth: 1, padding: 18, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  btn: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
});
