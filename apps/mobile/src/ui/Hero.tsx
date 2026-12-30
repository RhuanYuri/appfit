import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { gradients, shadow, useReducedMotion } from './motion';

interface Props {
  colors?: readonly [string, string, ...string[]];
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Cartão com gradiente e bolhas decorativas que flutuam suavemente. */
export function Hero({ colors = gradients.hero, style, children }: Props) {
  const reduced = useReducedMotion();
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, float]);

  const y1 = float.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
  const y2 = float.interpolate({ inputRange: [0, 1], outputRange: [0, 12] });

  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.hero, shadow.strong, style]}
    >
      <Animated.View style={[styles.bubble, styles.b1, { transform: [{ translateY: y1 }] }]} />
      <Animated.View style={[styles.bubble, styles.b2, { transform: [{ translateY: y2 }] }]} />
      <View style={styles.content}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, padding: 22, overflow: 'hidden' },
  content: { gap: 10 },
  bubble: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)' },
  b1: { width: 150, height: 150, right: -40, top: -50 },
  b2: { width: 100, height: 100, right: 60, bottom: -50, backgroundColor: 'rgba(255,255,255,0.08)' },
});
