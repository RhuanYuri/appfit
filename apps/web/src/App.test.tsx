import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ExerciseCombobox, type ExerciseItem } from './components/ExerciseCombobox.js';
import { GymCombobox, type GymOption } from './components/GymCombobox.js';
import { PasswordInput } from './components/PasswordInput.js';
import { SearchableSelect } from './components/SearchableSelect.js';
import { ExerciseStopwatch } from './components/WorkoutTimers.js';
import * as api from './lib/api.js';

const MOCK_EXERCISES: ExerciseItem[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Supino Reto com Barra',
    alternativeNames: ['Bench press'],
    description: 'Peito',
    instructions: ['Deite no banco'],
    category: 'peito',
    equipment: 'Barra',
    trackingType: 'sets_reps_load',
    isPublic: true,
    primaryMuscles: [{ slug: 'peitoral', name: 'Peitoral' }],
    secondaryMuscles: [{ slug: 'triceps', name: 'Tríceps' }],
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Agachamento Livre com Barra',
    alternativeNames: ['Back squat'],
    description: 'Pernas',
    instructions: ['Agache com controle'],
    category: 'quadriceps',
    equipment: 'Barra',
    trackingType: 'sets_reps_load',
    isPublic: true,
    primaryMuscles: [{ slug: 'quadriceps', name: 'Quadríceps' }],
    secondaryMuscles: [{ slug: 'gluteos', name: 'Glúteos' }],
  },
];

describe('PulsoFit Web Components', () => {
  it('filters exercises by name, muscle, or equipment in ExerciseCombobox', () => {
    const onSelect = vi.fn();
    render(<ExerciseCombobox exercises={MOCK_EXERCISES} onSelect={onSelect} />);

    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Quadríceps' } });

    expect(screen.getByText('Agachamento Livre com Barra')).toBeInTheDocument();
    expect(screen.queryByText('Supino Reto com Barra')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Agachamento Livre com Barra'));
    expect(onSelect).toHaveBeenCalledWith(MOCK_EXERCISES[1]);
  });

  it('renders ExerciseStopwatch starting at 00:00 with auto_stop and continuous modes', () => {
    render(
      <ExerciseStopwatch
        storageKey="test-1"
        initialTargetSec={30}
        soundEnabled={false}
        hapticsEnabled={false}
        notificationsEnabled={false}
      />,
    );

    expect(screen.getByText('00:00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Parada automática' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Contínuo' })).toBeInTheDocument();
  });

  it('toggles password visibility in PasswordInput', () => {
    render(<PasswordInput aria-label="Senha" />);
    const input = screen.getByLabelText('Senha') as HTMLInputElement;
    const toggle = screen.getByRole('button', { name: 'Mostrar senha' });

    expect(input.type).toBe('password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(toggle);
    expect(input.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('creates a custom exercise inside a workout form without submitting or reloading the outer form', async () => {
    const outerSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const onSelect = vi.fn();
    const createdExercise: ExerciseItem = {
      id: '33333333-3333-3333-3333-333333333333',
      name: 'Remada Personalizada',
      alternativeNames: [],
      description: '',
      instructions: [],
      category: 'costas',
      equipment: 'Halteres',
      trackingType: 'sets_reps_load',
      isPublic: false,
      primaryMuscles: [{ slug: 'dorsais', name: 'Dorsais' }],
      secondaryMuscles: [],
    };
    const spy = vi.spyOn(api, 'apiFetch').mockResolvedValueOnce({ exercise: createdExercise });

    render(
      <form onSubmit={outerSubmit}>
        <ExerciseCombobox exercises={MOCK_EXERCISES} onSelect={onSelect} />
      </form>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Personalizado/i }));
    const nameInput = screen.getByLabelText(/Nome do exercício/i);
    fireEvent.change(nameInput, { target: { value: 'Remada Personalizada' } });
    fireEvent.click(screen.getByRole('button', { name: /Criar e adicionar/i }));

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(createdExercise));
    expect(outerSubmit).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('searches, selects, displays, and clears a gym in GymCombobox', () => {
    const gyms: GymOption[] = [
      { id: 'gym-1', name: 'Selfit Cohama', neighborhood: 'Cohama', address: 'Av. Jerônimo, 500' },
      { id: 'gym-2', name: 'Selfit Turu', neighborhood: 'Turu', address: 'Av. São Luís Rei de França, 140' },
    ];
    const onChange = vi.fn();

    const { rerender } = render(
      <GymCombobox gyms={gyms} value="" onChange={onChange} label="Local do treino" />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: /Local do treino/i }));
    fireEvent.change(screen.getByLabelText(/Filtrar academias/i), { target: { value: 'Turu' } });
    expect(screen.getByText('Selfit Turu')).toBeInTheDocument();
    expect(screen.queryByText('Selfit Cohama')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Selfit Turu'));
    expect(onChange).toHaveBeenCalledWith('gym-2', gyms[1]);

    rerender(<GymCombobox gyms={gyms} value="gym-2" onChange={onChange} label="Local do treino" />);
    expect(screen.getByRole('combobox', { name: /Local do treino/i })).toHaveTextContent(
      'Selfit Turu (Turu)',
    );

    fireEvent.click(screen.getByRole('button', { name: /Remover academia selecionada/i }));
    expect(onChange).toHaveBeenCalledWith('', null);
  });

  it('filters and selects options in SearchableSelect', () => {
    const onChange = vi.fn();
    render(
      <SearchableSelect
        label="Treino"
        value=""
        onChange={onChange}
        options={[
          { value: 'w1', label: 'Treino A', description: 'Peito e tríceps' },
          { value: 'w2', label: 'Treino B', description: 'Costas e bíceps' },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: /Treino/i }));
    fireEvent.change(screen.getByLabelText(/Filtrar Treino/i), { target: { value: 'Costas' } });
    expect(screen.getByText('Treino B')).toBeInTheDocument();
    expect(screen.queryByText('Treino A')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Treino B'));
    expect(onChange).toHaveBeenCalledWith('w2');
  });
});
