import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Copy, Dumbbell, Play, Plus, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { apiFetch } from '../../src/lib/api';
import { cacheGet, cacheSet } from '../../src/lib/sqlite';
import { AnimatedPressable } from '../../src/ui/AnimatedPressable';
import { FadeIn } from '../../src/ui/FadeIn';
import { shadow } from '../../src/ui/motion';

export default function WorkoutsTab() {
  const { tokens } = useAuth();
  const qc = useQueryClient();
  const insets = useSafeAreaInsets();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [exQuery, setExQuery] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<any[]>([]);
  const [customName, setCustomName] = useState('');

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

  const { data: exercises } = useQuery({
    queryKey: ['exercises'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: any[] }>('/exercises');
        await cacheSet('exercises', res);
        return res;
      } catch {
        return (await cacheGet<{ items: any[] }>('exercises')) ?? { items: [] };
      }
    },
  });

  const filteredExercises = (exercises?.items ?? [])
    .filter((ex) => {
      const q = exQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m: any) => m.name.toLowerCase().includes(q))
      );
    })
    .slice(0, 12);

  async function createPrivateExercise() {
    if (!customName.trim()) return;
    const res = await apiFetch<{ exercise: any }>('/exercises', {
      method: 'POST',
      body: JSON.stringify({
        name: customName.trim(),
        category: 'funcional',
        equipment: 'Peso corporal',
        trackingType: 'sets_reps_load',
        primaryMuscleSlugs: ['corpo_todo'],
      }),
    });
    setSelectedExercises((prev) => [...prev, res.exercise]);
    setCustomName('');
    await qc.invalidateQueries({ queryKey: ['exercises'] });
  }

  async function saveWorkout() {
    if (!name.trim()) {
      Alert.alert('Informe o nome do treino');
      return;
    }
    await apiFetch('/workouts', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        colorHex: '#7C3AED',
        exercises: selectedExercises.map((ex, idx) => ({
          exerciseId: ex.id,
          sortOrder: idx,
          targetSets: 3,
          targetReps: '10',
          restSeconds: 60,
        })),
      }),
    });
    setModalOpen(false);
    setName('');
    setSelectedExercises([]);
    await qc.invalidateQueries({ queryKey: ['workouts'] });
  }

  async function startWorkout(workoutId: string) {
    const res = await apiFetch<{ session: any }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ templateId: workoutId }),
    });
    await cacheSet(`session-${res.session.id}`, res.session);
    router.push(`/session/${res.session.id}`);
  }

  async function duplicateWorkout(workoutId: string) {
    await apiFetch(`/workouts/${workoutId}/duplicate`, { method: 'POST', body: '{}' });
    await qc.invalidateQueries({ queryKey: ['workouts'] });
  }

  const inputStyle = [
    styles.input,
    { borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.surface },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <FadeIn index={0}>
          <AnimatedPressable onPress={() => setModalOpen(true)}>
            <LinearGradient
              colors={['#8B5CF6', '#6D28D9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.primaryBtn, shadow.strong]}
            >
              <Plus size={20} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Novo modelo de treino</Text>
            </LinearGradient>
          </AnimatedPressable>
        </FadeIn>

        {(workouts?.items ?? []).map((w, i) => (
          <FadeIn key={w.id} index={i + 1}>
            <View
              style={[
                styles.card,
                shadow.soft,
                { backgroundColor: tokens.surface, borderColor: tokens.border },
              ]}
            >
              <View style={[styles.stripe, { backgroundColor: w.colorHex ?? tokens.primary }]} />
              <View style={{ flex: 1, gap: 10, paddingBottom: 14, paddingRight: 14 }}>
                <View style={styles.cardTop}>
                  <View style={[styles.iconBubble, { backgroundColor: `${w.colorHex ?? '#7C3AED'}22` }]}>
                    <Dumbbell size={20} color={w.colorHex ?? tokens.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: tokens.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
                      {w.name}
                    </Text>
                    <Text style={{ color: tokens.textMuted, fontSize: 12 }}>
                      {(w.exercises ?? []).length} exercícios
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <AnimatedPressable onPress={() => startWorkout(w.id)} style={{ flex: 1 }}>
                    <LinearGradient
                      colors={['#8B5CF6', '#6D28D9']}
                      style={styles.actionBtn}
                    >
                      <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                      <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Iniciar</Text>
                    </LinearGradient>
                  </AnimatedPressable>
                  <AnimatedPressable
                    onPress={() => duplicateWorkout(w.id)}
                    style={[styles.actionBtn, { borderColor: tokens.border, borderWidth: 1 }]}
                  >
                    <Copy size={16} color={tokens.text} />
                    <Text style={{ color: tokens.text, fontWeight: '600' }}>Duplicar</Text>
                  </AnimatedPressable>
                </View>
              </View>
            </View>
          </FadeIn>
        ))}

        {(workouts?.items ?? []).length === 0 && (
          <FadeIn index={1}>
            <View style={[styles.empty, { borderColor: tokens.border }]}>
              <Text style={{ fontSize: 40 }}>🏋️</Text>
              <Text style={{ color: tokens.text, fontWeight: '800', fontSize: 16 }}>Nenhum treino ainda</Text>
              <Text style={{ color: tokens.textMuted, textAlign: 'center' }}>
                Crie seu Treino A e organize sua rotina do seu jeito.
              </Text>
            </View>
          </FadeIn>
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <ScrollView
          style={{ flex: 1, backgroundColor: tokens.background }}
          contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, gap: 12 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 24, fontWeight: '900', color: tokens.text }}>Criar treino</Text>
            <AnimatedPressable onPress={() => setModalOpen(false)} accessibilityLabel="Fechar">
              <X size={24} color={tokens.text} />
            </AnimatedPressable>
          </View>
          <TextInput
            placeholder="Nome do treino (ex.: Treino A)"
            placeholderTextColor={tokens.textMuted}
            value={name}
            onChangeText={setName}
            style={inputStyle}
          />
          <TextInput
            placeholder="Buscar exercício por nome, músculo ou equipamento..."
            placeholderTextColor={tokens.textMuted}
            value={exQuery}
            onChangeText={setExQuery}
            style={inputStyle}
          />

          <View style={{ gap: 8 }}>
            {filteredExercises.map((ex) => (
              <AnimatedPressable
                key={ex.id}
                onPress={() => setSelectedExercises((prev) => [...prev, ex])}
                style={[styles.pickRow, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
              >
                <Text style={{ color: tokens.text, fontWeight: '700' }}>{ex.name}</Text>
                <Text style={{ color: tokens.textMuted, fontSize: 12 }}>{ex.equipment} · + Adicionar</Text>
              </AnimatedPressable>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              placeholder="Ou criar exercício privado..."
              placeholderTextColor={tokens.textMuted}
              value={customName}
              onChangeText={setCustomName}
              style={[inputStyle, { flex: 1 }]}
            />
            <AnimatedPressable
              onPress={createPrivateExercise}
              style={[styles.actionBtn, { backgroundColor: tokens.primaryLight, paddingHorizontal: 18 }]}
            >
              <Text style={{ color: tokens.primaryDark, fontWeight: '800' }}>Criar</Text>
            </AnimatedPressable>
          </View>

          <Text style={{ color: tokens.text, fontWeight: '800', marginTop: 8 }}>
            Selecionados ({selectedExercises.length})
          </Text>
          {selectedExercises.map((ex, idx) => (
            <FadeIn key={`${ex.id}-${idx}`} distance={8}>
              <View style={[styles.selected, { backgroundColor: tokens.primaryLight }]}>
                <Text style={{ color: tokens.primaryDark, fontWeight: '700' }}>
                  {idx + 1}. {ex.name}
                </Text>
                <AnimatedPressable
                  onPress={() => setSelectedExercises((prev) => prev.filter((_, i) => i !== idx))}
                  accessibilityLabel={`Remover ${ex.name}`}
                >
                  <X size={16} color={tokens.primaryDark} />
                </AnimatedPressable>
              </View>
            </FadeIn>
          ))}

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <AnimatedPressable
              onPress={() => setModalOpen(false)}
              style={[styles.actionBtn, { flex: 1, borderWidth: 1, borderColor: tokens.border }]}
            >
              <Text style={{ color: tokens.text, fontWeight: '700' }}>Cancelar</Text>
            </AnimatedPressable>
            <AnimatedPressable onPress={saveWorkout} style={{ flex: 1 }}>
              <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.actionBtn}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Salvar treino</Text>
              </LinearGradient>
            </AnimatedPressable>
          </View>
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    minHeight: 58,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  card: { borderRadius: 22, borderWidth: 1, flexDirection: 'row', overflow: 'hidden' },
  stripe: { width: 6 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14 },
  iconBubble: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionBtn: {
    minHeight: 46,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  input: { minHeight: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  pickRow: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 2 },
  selected: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  empty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
});
