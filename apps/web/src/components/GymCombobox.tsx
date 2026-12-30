import { Check, MapPin, Search, Star, X } from 'lucide-react';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface GymOption {
  id: string;
  name: string;
  neighborhood?: string | null;
  address?: string | null;
  isFavorite?: boolean;
  isPrimaryFavorite?: boolean;
}

interface GymComboboxProps {
  gyms: GymOption[];
  value: string;
  onChange: (gymId: string, gym: GymOption | null) => void;
  label?: string;
  placeholder?: string;
  emptyOptionLabel?: string;
  variant?: 'default' | 'hero';
  disabled?: boolean;
}

export function GymCombobox({
  gyms,
  value,
  onChange,
  label = 'Local do treino',
  placeholder = 'Buscar academia por nome ou bairro...',
  emptyOptionLabel = 'Sem localização / Treino livre',
  variant = 'default',
  disabled = false,
}: GymComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listId = useId();

  const selectedGym = useMemo(
    () => gyms.find((g) => g.id === value) ?? null,
    [gyms, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return gyms;
    return gyms.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.neighborhood ?? '').toLowerCase().includes(q) ||
        (g.address ?? '').toLowerCase().includes(q),
    );
  }, [gyms, query]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const isHero = variant === 'hero';
  const displayValue = selectedGym
    ? `${selectedGym.name}${selectedGym.neighborhood ? ` (${selectedGym.neighborhood})` : ''}`
    : emptyOptionLabel;

  return (
    <div ref={wrapperRef} className="relative">
      {label && (
        <label
          htmlFor={inputId}
          className={`mb-1 block text-xs font-semibold ${
            isHero ? 'text-purple-100' : 'text-[var(--pf-text-muted)]'
          }`}
        >
          {label}
        </label>
      )}

      <div className="flex items-center gap-1.5">
        <button
          id={inputId}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="listbox"
          onClick={() => setOpen((o) => !o)}
          className={`pf-btn-press flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-sm transition-colors disabled:opacity-60 ${
            isHero
              ? 'border-white/30 bg-white/15 text-white backdrop-blur hover:bg-white/25'
              : 'border-[var(--pf-border)] bg-[var(--pf-surface)] text-[var(--pf-text)] hover:border-[var(--pf-primary)]'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <MapPin
              className={`h-4 w-4 shrink-0 ${isHero ? 'text-purple-200' : 'text-[var(--pf-primary)]'}`}
              aria-hidden="true"
            />
            <span className="truncate font-medium">{displayValue}</span>
          </span>
          <Search
            className={`h-4 w-4 shrink-0 opacity-70 ${isHero ? 'text-white' : 'text-[var(--pf-text-muted)]'}`}
            aria-hidden="true"
          />
        </button>

        {selectedGym && !disabled && (
          <button
            type="button"
            aria-label="Remover academia selecionada"
            onClick={() => {
              onChange('', null);
              setQuery('');
              setOpen(false);
            }}
            className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              isHero
                ? 'border-white/30 bg-white/15 text-white hover:bg-white/25'
                : 'border-[var(--pf-border)] bg-[var(--pf-surface)] text-[var(--pf-text-muted)] hover:text-[var(--pf-danger)]'
            }`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Opções de academia"
          className="pf-pop-in absolute right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] text-[var(--pf-text)] shadow-2xl"
        >
          <div className="border-b border-[var(--pf-border)] p-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--pf-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                aria-label="Filtrar academias"
                className="min-h-10 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface-alt)] pr-3 pl-9 text-sm text-[var(--pf-text)]"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5">
            <button
              type="button"
              role="option"
              aria-selected={value === ''}
              onClick={() => {
                onChange('', null);
                setOpen(false);
                setQuery('');
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--pf-surface-alt)] ${
                value === '' ? 'bg-[var(--pf-primary-light)] font-semibold text-[var(--pf-primary-dark)] dark:text-white' : ''
              }`}
            >
              <span>{emptyOptionLabel}</span>
              {value === '' && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>

            {filtered.map((g) => {
              const isSelected = g.id === value;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(g.id, g);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--pf-surface-alt)] ${
                    isSelected
                      ? 'bg-[var(--pf-primary-light)] font-semibold text-[var(--pf-primary-dark)] dark:text-white'
                      : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-medium">{g.name}</span>
                      {(g.isFavorite || g.isPrimaryFavorite) && (
                        <Star
                          className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                          aria-label="Favorita"
                        />
                      )}
                    </div>
                    {(g.neighborhood || g.address) && (
                      <p className="truncate text-xs text-[var(--pf-text-muted)]">
                        {[g.neighborhood, g.address].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-[var(--pf-primary)]" aria-hidden="true" />}
                </button>
              );
            })}

            {filtered.length === 0 && (
              <p className="px-3 py-4 text-center text-xs text-[var(--pf-text-muted)]">
                Nenhuma academia encontrada para "{query}".
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
