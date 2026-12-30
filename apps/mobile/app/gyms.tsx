import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { List, Map as MapIcon, MapPin, Navigation, Star } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useAuth } from '../src/context/AuthContext';
import { apiFetch } from '../src/lib/api';
import { AnimatedPressable } from '../src/ui/AnimatedPressable';
import { FadeIn } from '../src/ui/FadeIn';
import { shadow } from '../src/ui/motion';

export default function GymsScreen() {
  const { tokens } = useAuth();
  const qc = useQueryClient();
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const { data } = useQuery({
    queryKey: ['gyms', coords?.lat, coords?.lng],
    queryFn: () => {
      const p = new URLSearchParams();
      if (coords) {
        p.set('lat', String(coords.lat));
        p.set('lng', String(coords.lng));
      }
      return apiFetch<{ items: any[] }>(`/gyms?${p.toString()}`);
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.items ?? []).filter(
      (g) =>
        !q ||
        g.name.toLowerCase().includes(q) ||
        (g.neighborhood ?? '').toLowerCase().includes(q),
    );
  }, [data?.items, query]);

  async function centerOnMe() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const pos = await Location.getCurrentPositionAsync({});
    setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
  }

  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <View style={{ padding: 16, gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            placeholder="Buscar Selfit ou bairro..."
            placeholderTextColor={tokens.textMuted}
            value={query}
            onChangeText={setQuery}
            style={[
              styles.input,
              { flex: 1, borderColor: tokens.border, color: tokens.text, backgroundColor: tokens.surface },
            ]}
          />
          <AnimatedPressable
            onPress={centerOnMe}
            accessibilityLabel="Centralizar na minha localização"
            style={[styles.iconBtn, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
          >
            <Navigation size={18} color={tokens.primary} />
          </AnimatedPressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <AnimatedPressable onPress={() => setViewMode('list')} style={{ flex: 1 }}>
            {viewMode === 'list' ? (
              <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.segBtn}>
                <List size={16} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Lista</Text>
              </LinearGradient>
            ) : (
              <View style={[styles.segBtn, { backgroundColor: tokens.surface, borderColor: tokens.border, borderWidth: 1 }]}>
                <List size={16} color={tokens.text} />
                <Text style={{ color: tokens.text, fontWeight: '600' }}>Lista</Text>
              </View>
            )}
          </AnimatedPressable>
          <AnimatedPressable onPress={() => setViewMode('map')} style={{ flex: 1 }}>
            {viewMode === 'map' ? (
              <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.segBtn}>
                <MapIcon size={16} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Mapa</Text>
              </LinearGradient>
            ) : (
              <View style={[styles.segBtn, { backgroundColor: tokens.surface, borderColor: tokens.border, borderWidth: 1 }]}>
                <MapIcon size={16} color={tokens.text} />
                <Text style={{ color: tokens.text, fontWeight: '600' }}>Mapa</Text>
              </View>
            )}
          </AnimatedPressable>
        </View>
      </View>

      {viewMode === 'map' ? (
        <MapView
          style={{ flex: 1 }}
          initialRegion={{
            latitude: coords?.lat ?? -2.5297,
            longitude: coords?.lng ?? -44.2465,
            latitudeDelta: 0.09,
            longitudeDelta: 0.09,
          }}
        >
          {filtered
            .filter((g) => g.latitude != null && g.longitude != null)
            .map((g) => (
              <Marker
                key={g.id}
                coordinate={{ latitude: g.latitude, longitude: g.longitude }}
                title={g.name}
                description={`${g.address ?? ''} · ${g.neighborhood ?? ''}`}
              />
            ))}
        </MapView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 10 }}>
          {filtered.map((g, idx) => (
            <FadeIn key={g.id} index={Math.min(idx, 8)}>
              <View
                style={[styles.card, shadow.soft, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
              >
                <View style={[styles.iconBubble, { backgroundColor: tokens.primaryLight }]}>
                  <MapPin size={18} color={tokens.primary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: tokens.text, fontWeight: '800', fontSize: 15 }}>{g.name}</Text>
                  <Text style={{ color: tokens.textMuted, fontSize: 12 }}>
                    {g.address ?? 'Local personalizado'} · {g.neighborhood ?? g.city}
                  </Text>
                  {g.distanceKm != null && (
                    <Text style={{ color: tokens.primary, fontSize: 12, fontWeight: '700', marginTop: 2 }}>
                      ~{g.distanceKm} km
                    </Text>
                  )}
                </View>
                <AnimatedPressable
                  onPress={async () => {
                    await apiFetch(`/gyms/${g.id}/favorite`, {
                      method: 'POST',
                      body: JSON.stringify({ favorite: !g.isFavorite }),
                    });
                    await qc.invalidateQueries({ queryKey: ['gyms'] });
                  }}
                  style={{ padding: 8 }}
                >
                  <Star
                    size={22}
                    color={g.isFavorite ? '#F59E0B' : tokens.textMuted}
                    fill={g.isFavorite ? '#F59E0B' : 'none'}
                  />
                </AnimatedPressable>
              </View>
            </FadeIn>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  iconBtn: { minHeight: 48, minWidth: 48, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  segBtn: { minHeight: 44, borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  card: { borderRadius: 20, borderWidth: 1, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBubble: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
