import { useQuery, useQueryClient } from '@tanstack/react-query';
import L from 'leaflet';
import { Home, List, Map as MapIcon, MapPin, Navigation, Plus, Star } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ModalDialog } from '../components/ModalDialog.js';
import { apiFetch } from '../lib/api.js';

export function GymsPage() {
  const qc = useQueryClient();
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [query, setQuery] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedGymSessions, setSelectedGymSessions] = useState<{ gym: any; items: any[] } | null>(null);

  const [newName, setNewName] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [newBairro, setNewBairro] = useState('');
  const [isHome, setIsHome] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  const { data } = useQuery({
    queryKey: ['gyms', userCoords?.lat, userCoords?.lng],
    queryFn: () => {
      const p = new URLSearchParams();
      if (userCoords) {
        p.set('lat', String(userCoords.lat));
        p.set('lng', String(userCoords.lng));
      }
      return apiFetch<{ items: any[] }>(`/gyms?${p.toString()}`);
    },
  });

  const filtered = useMemo(() => {
    const items = data?.items ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.neighborhood ?? '').toLowerCase().includes(q) ||
        (g.address ?? '').toLowerCase().includes(q),
    );
  }, [data?.items, query]);

  useEffect(() => {
    if (viewMode !== 'map' || !mapContainerRef.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView(
        userCoords ? [userCoords.lat, userCoords.lng] : [-2.5297, -44.2465],
        12,
      );
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    // Clear previous markers
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) map.removeLayer(layer);
    });

    for (const gym of filtered) {
      if (gym.latitude == null || gym.longitude == null) continue;
      L.circleMarker([gym.latitude, gym.longitude], {
        radius: gym.isPrimaryFavorite ? 10 : 7,
        color: '#5B21B6',
        fillColor: gym.isFavorite ? '#22C55E' : '#7C3AED',
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindPopup(
          `<strong>${gym.name}</strong><br/>${gym.address ?? ''}<br/>${gym.neighborhood ?? ''}`,
        )
        .addTo(map);
    }

    if (userCoords) {
      L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 8,
        color: '#0369A1',
        fillColor: '#38BDF8',
        fillOpacity: 1,
      })
        .bindPopup('Sua localização atual (somente nesta sessão)')
        .addTo(map);
      map.setView([userCoords.lat, userCoords.lng], 13);
    }
  }, [viewMode, filtered, userCoords]);

  useEffect(() => {
    if (viewMode !== 'map' && mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
  }, [viewMode]);

  function requestCurrentPosition() {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  }

  async function toggleFavorite(gym: any) {
    await apiFetch(`/gyms/${gym.id}/favorite`, {
      method: 'POST',
      body: JSON.stringify({ favorite: !gym.isFavorite, isPrimary: !gym.isFavorite }),
    });
    await qc.invalidateQueries({ queryKey: ['gyms'] });
  }

  async function openHistory(gym: any) {
    const res = await apiFetch<{ items: any[] }>(`/gyms/${gym.id}/sessions`);
    setSelectedGymSessions({ gym, items: res.items });
  }

  async function createCustomGym(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/gyms', {
      method: 'POST',
      body: JSON.stringify({
        name: newName,
        address: newAddr || null,
        neighborhood: newBairro || null,
        isHomeLocation: isHome,
      }),
    });
    setAddOpen(false);
    setNewName('');
    setNewAddr('');
    setNewBairro('');
    await qc.invalidateQueries({ queryKey: ['gyms'] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Academias e locais</h1>
          <p className="text-sm text-[var(--pf-text-muted)]">
            Unidades verificadas Selfit em São Luís (MA) + cadastro manual ou treino em casa.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={requestCurrentPosition}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--pf-border)] px-3.5 text-sm font-medium"
          >
            <Navigation className="h-4 w-4 text-[var(--pf-primary)]" aria-hidden="true" />
            Perto de mim
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Cadastrar local
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4">
        <input
          type="search"
          aria-label="Buscar academia por nome ou bairro"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome ou bairro (ex.: Cohama, Turu, Renascença)..."
          className="min-h-11 w-full flex-1 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5 text-sm sm:min-w-64"
        />
        <div className="flex rounded-xl bg-[var(--pf-surface-alt)] p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
              viewMode === 'list' ? 'bg-[var(--pf-primary)] text-white' : 'text-[var(--pf-text-muted)]'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" /> Lista
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
              viewMode === 'map' ? 'bg-[var(--pf-primary)] text-white' : 'text-[var(--pf-text-muted)]'
            }`}
          >
            <MapIcon className="h-4 w-4" aria-hidden="true" /> Mapa
          </button>
        </div>
      </div>

      {viewMode === 'map' ? (
        <div className="overflow-hidden rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)]">
          <div ref={mapContainerRef} className="h-[460px] w-full" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g) => (
            <article
              key={g.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {g.isHomeLocation ? (
                      <Home className="h-4.5 w-4.5 text-[var(--pf-primary)]" aria-hidden="true" />
                    ) : (
                      <MapPin className="h-4.5 w-4.5 text-[var(--pf-primary)]" aria-hidden="true" />
                    )}
                    <h2 className="font-bold">{g.name}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(g)}
                    aria-label={g.isFavorite ? `Desfavoritar ${g.name}` : `Favoritar ${g.name}`}
                    className="rounded-lg p-1.5 hover:bg-[var(--pf-surface-alt)]"
                  >
                    <Star
                      className={`h-4.5 w-4.5 ${
                        g.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-[var(--pf-text-muted)]'
                      }`}
                    />
                  </button>
                </div>
                <p className="mt-1 text-xs text-[var(--pf-text-muted)]">
                  {g.address ?? 'Endereço não informado'} {g.neighborhood ? `· ${g.neighborhood}` : ''}
                </p>
                {g.openingHours?.weekdays && (
                  <p className="mt-1 text-xs text-[var(--pf-text-muted)]">
                    Seg-Sex: {g.openingHours.weekdays} · Sáb: {g.openingHours.saturday ?? '-'}
                  </p>
                )}
                {g.distanceKm !== null && (
                  <p className="mt-2 inline-block rounded-full bg-[var(--pf-primary-light)] px-2.5 py-0.5 text-xs font-medium text-[var(--pf-primary-dark)]">
                    ~{g.distanceKm} km de você
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--pf-border)] pt-3 text-xs">
                <span className="text-[var(--pf-text-muted)]">
                  {g.isCustom ? 'Local personalizado' : 'Fonte verificada'}
                </span>
                <button
                  type="button"
                  onClick={() => openHistory(g)}
                  className="font-semibold text-[var(--pf-primary)] hover:underline"
                >
                  Histórico neste local
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ModalDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Cadastrar academia ou local"
      >
        <form onSubmit={createCustomGym} className="space-y-4">
          <div>
            <label htmlFor="gym-new-name" className="mb-1 block text-sm font-medium">
              Nome do local *
            </label>
            <input
              id="gym-new-name"
              required
              placeholder="Ex.: Minha Casa ou Academia do Bairro"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div>
            <label htmlFor="gym-new-addr" className="mb-1 block text-sm font-medium">
              Endereço (opcional)
            </label>
            <input
              id="gym-new-addr"
              value={newAddr}
              onChange={(e) => setNewAddr(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div>
            <label htmlFor="gym-new-bairro" className="mb-1 block text-sm font-medium">
              Bairro (opcional)
            </label>
            <input
              id="gym-new-bairro"
              value={newBairro}
              onChange={(e) => setNewBairro(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isHome}
              onChange={(e) => setIsHome(e.target.checked)}
            />
            <span>Treino realizado em casa</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--pf-border)] px-4 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white"
            >
              Salvar local
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(selectedGymSessions)}
        onClose={() => setSelectedGymSessions(null)}
        title={`Treinos em ${selectedGymSessions?.gym.name ?? ''}`}
      >
        <ul className="space-y-2">
          {(selectedGymSessions?.items ?? []).map((s) => (
            <li key={s.id} className="rounded-xl bg-[var(--pf-surface-alt)] p-3 text-sm">
              <strong>{s.templateNameSnapshot}</strong> ·{' '}
              {new Date(s.startedAt).toLocaleDateString('pt-BR')}
            </li>
          ))}
          {(selectedGymSessions?.items ?? []).length === 0 && (
            <li className="text-sm text-[var(--pf-text-muted)]">
              Você ainda não registrou sessões neste local.
            </li>
          )}
        </ul>
      </ModalDialog>
    </div>
  );
}
