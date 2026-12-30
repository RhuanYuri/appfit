import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useReducedMotion } from './motion';

interface BarProps {
  pct: number;
  trackColor: string;
  colors?: readonly [string, string, ...string[]];
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/** Barra de progresso com preenchimento animado e gradiente. */
export function AnimatedProgressBar({
  pct,
  trackColor,
  colors = ['#A78BFA', '#7C3AED'],
  height = 10,
  style,
}: BarProps) {
  const reduced = useReducedMotion();
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const clamped = Math.max(0, Math.min(100, pct));
    if (reduced) {
      value.setValue(clamped);
      return;
    }
    Animated.timing(value, {
      toValue: clamped,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [pct, reduced, value]);

  const width = value.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[{ height, borderRadius: height, backgroundColor: trackColor, overflow: 'hidden' }, style]}
    >
      <Animated.View style={{ width, height: '100%' }}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface RingProps {
  pct: number;
  size?: number;
  stroke?: number;
  color: string;
  trackColor: string;
  children?: React.ReactNode;
}

/** Anel de progresso animado (SVG), com conteúdo central. */
export function ProgressRing({ pct, size = 96, stroke = 10, color, trackColor, children }: RingProps) {
  const reduced = useReducedMotion();
  const value = useRef(new Animated.Value(0)).current;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const clamped = Math.max(0, Math.min(100, pct));
    if (reduced) {
      value.setValue(clamped);
      return;
    }
    Animated.timing(value, {
      toValue: clamped,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [pct, reduced, value]);

  const dashOffset = value.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
    </View>
  );
}
