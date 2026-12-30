import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { Activity } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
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
import { gradients, shadow, useReducedMotion } from '../../src/ui/motion';

export default function LoginScreen() {
  const { loginWithTokens, tokens } = useAuth();
  const reduced = useReducedMotion();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  async function handleLogin() {
    setSubmitting(true);
    try {
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await loginWithTokens(res.accessToken, res.refreshToken);
    } catch (err) {
      Alert.alert('Não foi possível entrar', err instanceof Error ? err.message : 'Verifique os dados');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: tokens.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={gradients.hero} style={styles.header}>
          <View style={styles.logoWrap}>
            <Animated.View
              style={[styles.logoRing, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]}
            />
            <View style={styles.logo}>
              <Activity size={38} color="#FFFFFF" />
            </View>
          </View>
          <FadeIn index={1}>
            <Text style={styles.brand}>PulsoFit</Text>
            <Text style={styles.tagline}>Treine no seu ritmo, com constância e leveza.</Text>
          </FadeIn>
        </LinearGradient>

        <FadeIn index={2} style={[styles.card, shadow.strong, { backgroundColor: tokens.surface }]}>
          <Text style={[styles.title, { color: tokens.text }]}>Bem-vindo(a) de volta</Text>

          <Text style={[styles.label, { color: tokens.text }]}>E-mail</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="seu@email.com"
            placeholderTextColor={tokens.textMuted}
            style={[styles.input, { borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.background }]}
          />

          <Text style={[styles.label, { color: tokens.text }]}>Senha</Text>
          <PasswordField value={password} onChangeText={setPassword} placeholder="••••••••" />

          <AnimatedPressable onPress={handleLogin} disabled={submitting} style={styles.btnWrap}>
            <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.button}>
              <Text style={styles.buttonText}>{submitting ? 'Entrando...' : 'Entrar'}</Text>
            </LinearGradient>
          </AnimatedPressable>

          <Link href="/(auth)/register" style={[styles.link, { color: tokens.primary }]}>
            Ainda não tem conta? Criar conta gratuita
          </Link>
        </FadeIn>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 80,
    paddingBottom: 70,
    paddingHorizontal: 28,
    alignItems: 'center',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    gap: 14,
  },
  logoWrap: { width: 92, height: 92, alignItems: 'center', justifyContent: 'center' },
  logoRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { color: '#FFFFFF', fontSize: 34, fontWeight: '900', textAlign: 'center', letterSpacing: -0.5 },
  tagline: { color: '#EDE9FE', fontSize: 14, textAlign: 'center', marginTop: 2 },
  card: {
    marginHorizontal: 20,
    marginTop: -40,
    borderRadius: 28,
    padding: 22,
    gap: 8,
    marginBottom: 32,
  },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '700', marginTop: 6 },
  input: { minHeight: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  btnWrap: { marginTop: 14 },
  button: { minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  link: { textAlign: 'center', marginTop: 14, fontSize: 14, fontWeight: '700' },
});
