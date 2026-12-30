import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from './motion';

const COLORS = ['#A78BFA', '#7C3AED', '#F472B6', '#34D399', '#FBBF24', '#38BDF8'];
const PIECES = 26;

interface Props {
  visible: boolean;
  message: string;
  onDone?: () => void;
}

/** Confete discreto + mensagem positiva. Vira apenas um aviso estático com movimento reduzido. */
export function Celebration({ visible, message, onDone }: Props) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const badge = useRef(new Animated.Value(0)).current;
  const { width, height } = Dimensions.get('window');

  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        id: i,
        x: Math.random() * width,
        drift: (Math.random() - 0.5) * 120,
        size: 6 + Math.random() * 6,
        color: COLORS[i % COLORS.length]!,
        delay: Math.random() * 250,
        rotate: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
      })),
    [width],
  );

  useEffect(() => {
    if (!visible) return;
    progress.setValue(0);
    badge.setValue(0);
    const badgeAnim = Animated.spring(badge, {
      toValue: 1,
      speed: 10,
      bounciness: 12,
      useNativeDriver: true,
    });
    if (reduced) {
      badge.setValue(1);
      const t = setTimeout(() => onDone?.(), 1800);
      return () => clearTimeout(t);
    }
    Animated.parallel([
      badgeAnim,
      Animated.timing(progress, {
        toValue: 1,
        duration: 2200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => onDone?.());
  }, [visible, reduced, progress, badge, onDone]);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {!reduced &&
        pieces.map((p) => {
          const translateY = progress.interpolate({
            inputRange: [0, 1],
            outputRange: [-20, height * 0.75],
          });
          const translateX = progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, p.drift],
          });
          const rotate = progress.interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', `${p.rotate}deg`],
          });
          const opacity = progress.interpolate({
            inputRange: [0, 0.7, 1],
            outputRange: [1, 1, 0],
          });
          return (
            <Animated.View
              key={p.id}
              style={{
                position: 'absolute',
                left: p.x,
                top: 0,
                width: p.size,
                height: p.size * 1.6,
                borderRadius: 2,
                backgroundColor: p.color,
                opacity,
                transform: [{ translateY }, { translateX }, { rotate }],
              }}
            />
          );
        })}
      <View style={styles.center}>
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[
            styles.badge,
            { opacity: badge, transform: [{ scale: badge.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
          ]}
        >
          <Text style={styles.emoji}>🎉</Text>
          <Text style={styles.text}>{message}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge: {
    backgroundColor: 'rgba(24,23,31,0.94)',
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 26,
    alignItems: 'center',
    gap: 6,
    maxWidth: '80%',
  },
  emoji: { fontSize: 34 },
  text: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
