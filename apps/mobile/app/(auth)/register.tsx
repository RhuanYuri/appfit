import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PasswordField } from '../../src/components/PasswordField';
import { useAuth } from '../../src/context/AuthContext';
import { apiFetch } from '../../src/lib/api';
import { AnimatedPressable } from '../../src/ui/AnimatedPressable';
import { FadeIn } from '../../src/ui/FadeIn';
import { gradients, shadow } from '../../src/ui/motion';

export default function RegisterScreen() {
  const { loginWithTokens, tokens } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [showOptional, setShowOptional] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister() {
    setSubmitting(true);
    try {
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          heightCm: heightCm ? Number(heightCm) : null,
          weightKg: weightKg ? Number(weightKg) : null,
        }),
      });
      await loginWithTokens(res.accessToken, res.refreshToken);
    } catch (err) {
      Alert.alert('Erro no cadastro', err instanceof Error ? err.message : 'Verifique os campos');
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle = [
    styles.input,
    { borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.background },
  ];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: tokens.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={gradients.warm} style={styles.header}>
          <FadeIn>
            <Text style={styles.brand}>Criar conta</Text>
            <Text style={styles.tagline}>Só o essencial agora. O resto você completa depois.</Text>
          </FadeIn>
        </LinearGradient>

        <FadeIn index={1} style={[styles.card, shadow.strong, { backgroundColor: tokens.surface }]}>
          <TextInput
            placeholder="Nome completo *"
            placeholderTextColor={tokens.textMuted}
            value={fullName}
            onChangeText={setFullName}
            autoComplete="name"
            style={inputStyle}
          />
          <TextInput
            placeholder="E-mail *"
            placeholderTextColor={tokens.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            style={inputStyle}
          />
          <TextInput
            placeholder="Telefone *"
            placeholderTextColor={tokens.textMuted}
            keyboardType="phone-pad"
            autoComplete="tel"
            value={phone}
            onChangeText={setPhone}
            style={inputStyle}
          />
          <PasswordField
            placeholder="Senha (mín. 8 caracteres) *"
            value={password}
            onChangeText={setPassword}
          />

          <AnimatedPressable onPress={() => setShowOptional((v) => !v)} haptic={false}>
            <Text style={[styles.optional, { color: tokens.primary }]}>
              {showOptional ? '− Ocultar dados opcionais' : '+ Informar altura e peso (opcional)'}
            </Text>
          </AnimatedPressable>

          {showOptional && (
            <FadeIn distance={10} style={{ gap: 10 }}>
              <TextInput
                placeholder="Altura em cm (opcional)"
                placeholderTextColor={tokens.textMuted}
                keyboardType="numeric"
                value={heightCm}
                onChangeText={setHeightCm}
                style={inputStyle}
              />
              <TextInput
                placeholder="Peso em kg (opcional)"
                placeholderTextColor={tokens.textMuted}
                keyboardType="numeric"
                value={weightKg}
                onChangeText={setWeightKg}
                style={inputStyle}
              />
            </FadeIn>
          )}

          <AnimatedPressable onPress={handleRegister} disabled={submitting} style={{ marginTop: 6 }}>
            <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.button}>
              <Text style={styles.buttonText}>{submitting ? 'Cadastrando...' : 'Começar minha jornada'}</Text>
            </LinearGradient>
          </AnimatedPressable>

          <Link href="/(auth)/login" style={[styles.link, { color: tokens.primary }]}>
            Já tenho conta
          </Link>
        </FadeIn>
        <View style={{ height: 24 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 70,
    paddingBottom: 64,
    paddingHorizontal: 28,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  brand: { color: '#FFFFFF', fontSize: 32, fontWeight: '900', letterSpacing: -0.5 },
  tagline: { color: '#FCE7F3', fontSize: 14, marginTop: 4 },
  card: { marginHorizontal: 20, marginTop: -36, borderRadius: 28, padding: 20, gap: 12 },
  input: { minHeight: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  optional: { fontSize: 14, fontWeight: '700', paddingVertical: 4 },
  button: { minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  link: { textAlign: 'center', marginTop: 6, fontSize: 14, fontWeight: '700' },
});
