import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { CalendarDays, Dumbbell, Home, TrendingUp, User } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { shadow, useReducedMotion } from '../../src/ui/motion';

const ICONS: Record<string, React.ComponentType<{ size?: number; color?: string }>> = {
  index: Home,
  workouts: Dumbbell,
  calendar: CalendarDays,
  progress: TrendingUp,
  profile: User,
};

/** Props passadas pelo Tabs do Expo Router (SDK 58). */
interface TabBarProps {
  state: { index: number; routes: Array<{ key: string; name: string }> };
  descriptors: Record<string, { options: { title?: string } }>;
  emitter: {
    emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => {
      defaultPrevented: boolean;
    };
  };
  navigateToTab: (routeKey: string) => void;
}

function TabItem({
  label,
  routeName,
  focused,
  onPress,
}: {
  label: string;
  routeName: string;
  focused: boolean;
  onPress: () => void;
}) {
  const { tokens, me } = useAuth();
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const Icon = ICONS[routeName] ?? Home;

  useEffect(() => {
    if (reduced) {
      anim.setValue(focused ? 1 : 0);
      return;
    }
    Animated.spring(anim, {
      toValue: focused ? 1 : 0,
      speed: 18,
      bounciness: 10,
      useNativeDriver: false,
    }).start();
  }, [focused, reduced, anim]);

  const bg = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(124,58,237,0)', tokens.primaryLight],
  });
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPress={() => {
        if (me?.preferences.hapticsEnabled ?? true) {
          void Haptics.selectionAsync().catch(() => undefined);
        }
        onPress();
      }}
      style={styles.tabPress}
    >
      <Animated.View style={[styles.pill, { backgroundColor: bg }]}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Icon size={23} color={focused ? tokens.primary : tokens.textMuted} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const { tokens } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View
        style={[
          styles.bar,
          shadow.strong,
          { backgroundColor: tokens.surface, borderColor: tokens.border },
        ]}
      >
        {state.routes.map((route, index) => {
          const label = descriptors[route.key]?.options.title ?? route.name;
          const focused = state.index === index;
          return (
            <TabItem
              key={route.key}
              label={label}
              routeName={route.name}
              focused={focused}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigateToTab(route.key);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { tokens } = useAuth();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: tokens.background },
        headerShadowVisible: false,
        headerTintColor: tokens.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 22 },
        sceneStyle: { backgroundColor: tokens.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', headerShown: false }} />
      <Tabs.Screen name="workouts" options={{ title: 'Treinos' }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendário' }} />
      <Tabs.Screen name="progress" options={{ title: 'Evolução' }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 32,
    borderWidth: Platform.OS === 'ios' ? StyleSheet.hairlineWidth : 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    width: '100%',
  },
  tabPress: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 52,
    height: 44,
    borderRadius: 22,
  },
});
