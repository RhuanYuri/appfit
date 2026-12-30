import { Check, ChevronDown, Search, X } from 'lucide-react';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SearchableSelectProps {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  emptyLabel?: string;
  placeholder?: string;
  allowEmpty?: boolean;
}

export function SearchableSelect({
  label,
  options,
  value,
  onChange,
  emptyLabel = 'Todos',
  placeholder = 'Pesquisar...',
  allowEmpty = true,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerId = useId();
  const listId = useId();

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description ?? '').toLowerCase().includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <label htmlFor={triggerId} className="mb-1 block text-xs text-[var(--pf-text-muted)]">
        {label}
      </label>
      <div className="flex items-center gap-1">
        <button
          id={triggerId}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="listbox"
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-left text-sm hover:border-[var(--pf-primary)]"
        >
          <span className="truncate font-medium">
            {selected ? selected.label : emptyLabel}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--pf-text-muted)]" aria-hidden="true" />
        </button>

        {allowEmpty && value && (
          <button
            type="button"
            aria-label={`Limpar ${label}`}
            onClick={() => {
              onChange('');
              setQuery('');
              setOpen(false);
            }}
            className="inline-flex min-h-10 min-w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] text-[var(--pf-text-muted)] hover:text-[var(--pf-danger)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label={`Opções de ${label}`}
          className="pf-pop-in absolute right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] shadow-2xl"
        >
          <div className="border-b border-[var(--pf-border)] p-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pf-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                aria-label={`Filtrar ${label}`}
                className="min-h-9 w-full rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface-alt)] pr-2.5 pl-8 text-xs text-[var(--pf-text)]"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5">
            {allowEmpty && (
              <button
                type="button"
                role="option"
                aria-selected={value === ''}
                onClick={() => {
                  onChange('');
                  setOpen(false);
                  setQuery('');
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--pf-surface-alt)] ${
                  value === '' ? 'bg-[var(--pf-primary-light)] font-semibold text-[var(--pf-primary-dark)] dark:text-white' : ''
                }`}
              >
                <span>{emptyLabel}</span>
                {value === '' && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>
            )}

            {filtered.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--pf-surface-alt)] ${
                    isSelected
                      ? 'bg-[var(--pf-primary-light)] font-semibold text-[var(--pf-primary-dark)] dark:text-white'
                      : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{opt.label}</div>
                    {opt.description && (
                      <div className="truncate text-[11px] text-[var(--pf-text-muted)]">
                        {opt.description}
                      </div>
                    )}
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--pf-primary)]" aria-hidden="true" />}
                </button>
              );
            })}

            {filtered.length === 0 && (
              <p className="px-3 py-3 text-center text-xs text-[var(--pf-text-muted)]">
                Nenhum resultado para "{query}".
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
