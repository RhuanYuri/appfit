import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronRight, LogOut, MapPin, Shield } from 'lucide-react-native';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { apiFetch } from '../../src/lib/api';
import { AnimatedPressable } from '../../src/ui/AnimatedPressable';
import { FadeIn } from '../../src/ui/FadeIn';
import { gradients, shadow } from '../../src/ui/motion';

export default function ProfileTab() {
  const { me, tokens, refreshMe, logout } = useAuth();
  if (!me) return null;

  async function togglePref(key: string, value: unknown) {
    await apiFetch('/users/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ [key]: value }),
    });
    await refreshMe();
  }

  async function handleExport() {
    const data = await apiFetch<Record<string, unknown>>('/users/me/export');
    Alert.alert(
      'Exportação LGPD concluída',
      `Exportados ${Object.keys(data).length} blocos de dados pessoais.`,
    );
  }

  const initials = me.profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

  const card = [styles.card, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }];

  const prefs: Array<{ key: string; label: string; value: boolean }> = [
    { key: 'autoStartRestTimer', label: 'Auto-iniciar descanso ao concluir série', value: me.preferences.autoStartRestTimer },
    { key: 'hapticsEnabled', label: 'Feedback tátil nos botões e timers', value: me.preferences.hapticsEnabled },
    { key: 'soundEnabled', label: 'Avisos sonoros nos timers', value: me.preferences.soundEnabled },
    { key: 'reducedMotion', label: 'Reduzir animações (modo calmo)', value: me.preferences.reducedMotion },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <FadeIn index={0}>
        <LinearGradient colors={gradients.hero} style={[styles.header, shadow.strong]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials || '👤'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {me.profile.fullName}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {me.user.email}
            </Text>
          </View>
        </LinearGradient>
      </FadeIn>

      <FadeIn index={1}>
        <AnimatedPressable onPress={() => router.push('/gyms')} style={[card, styles.linkRow]}>
          <View style={[styles.iconBubble, { backgroundColor: tokens.primaryLight }]}>
            <MapPin size={20} color={tokens.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: tokens.text, fontWeight: '800' }}>Academias Selfit & locais</Text>
            <Text style={{ color: tokens.textMuted, fontSize: 12 }}>Mapa, lista e favoritos</Text>
          </View>
          <ChevronRight size={20} color={tokens.textMuted} />
        </AnimatedPressable>
      </FadeIn>

      <FadeIn index={2}>
        <View style={[card, { gap: 14 }]}>
          <Text style={{ color: tokens.text, fontSize: 16, fontWeight: '800' }}>Preferências</Text>
          {prefs.map((p) => (
            <View key={p.key} style={styles.switchRow}>
              <Text style={{ color: tokens.text, flex: 1, fontSize: 14 }}>{p.label}</Text>
              <Switch
                value={p.value}
                onValueChange={(v) => togglePref(p.key, v)}
                trackColor={{ false: tokens.border, true: tokens.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
        </View>
      </FadeIn>

      <FadeIn index={3}>
        <AnimatedPressable onPress={handleExport} style={[card, styles.linkRow]}>
          <View style={[styles.iconBubble, { backgroundColor: tokens.primaryLight }]}>
            <Shield size={20} color={tokens.primary} />
          </View>
          <Text style={{ color: tokens.text, fontWeight: '800', flex: 1 }}>Exportar meus dados (LGPD)</Text>
          <ChevronRight size={20} color={tokens.textMuted} />
        </AnimatedPressable>
      </FadeIn>

      <FadeIn index={4}>
        <AnimatedPressable
          onPress={logout}
          style={[card, { borderColor: tokens.danger, flexDirection: 'row', justifyContent: 'center', gap: 8, alignItems: 'center' }]}
        >
          <LogOut size={18} color={tokens.danger} />
          <Text style={{ color: tokens.danger, fontWeight: '800' }}>Sair da conta</Text>
        </AnimatedPressable>
      </FadeIn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { borderRadius: 28, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' },
  name: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  email: { color: '#DDD6FE', fontSize: 13 },
  card: { borderRadius: 22, borderWidth: 1, padding: 16 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBubble: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});
