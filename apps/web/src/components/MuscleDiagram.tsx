import React from 'react';

interface MuscleDiagramProps {
  primarySlugs: string[];
  secondarySlugs?: string[];
  size?: number;
}

export function MuscleDiagram({
  primarySlugs,
  secondarySlugs = [],
  size = 56,
}: MuscleDiagramProps) {
  const colorFor = (zones: string[]) => {
    if (zones.some((z) => primarySlugs.includes(z))) return '#7C3AED';
    if (zones.some((z) => secondarySlugs.includes(z))) return '#A78BFA';
    return 'currentColor';
  };

  const opacityFor = (zones: string[]) => {
    if (zones.some((z) => primarySlugs.includes(z))) return 0.95;
    if (zones.some((z) => secondarySlugs.includes(z))) return 0.55;
    return 0.16;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Diagrama muscular do exercício"
      className="shrink-0 text-[var(--pf-text-muted)]"
    >
      {/* Head */}
      <circle cx="32" cy="9" r="5" fill="currentColor" opacity="0.22" />
      {/* Shoulders */}
      <circle
        cx="20"
        cy="19"
        r="4"
        fill={colorFor(['deltoide_anterior', 'deltoide_lateral', 'deltoide_posterior', 'corpo_todo'])}
        opacity={opacityFor(['deltoide_anterior', 'deltoide_lateral', 'deltoide_posterior', 'corpo_todo'])}
      />
      <circle
        cx="44"
        cy="19"
        r="4"
        fill={colorFor(['deltoide_anterior', 'deltoide_lateral', 'deltoide_posterior', 'corpo_todo'])}
        opacity={opacityFor(['deltoide_anterior', 'deltoide_lateral', 'deltoide_posterior', 'corpo_todo'])}
      />
      {/* Chest / Upper Torso */}
      <rect
        x="24"
        y="16"
        width="16"
        height="9"
        rx="3"
        fill={colorFor(['peitoral', 'dorsais', 'trapezio', 'cardiorrespiratorio', 'corpo_todo'])}
        opacity={opacityFor(['peitoral', 'dorsais', 'trapezio', 'cardiorrespiratorio', 'corpo_todo'])}
      />
      {/* Core */}
      <rect
        x="25"
        y="26"
        width="14"
        height="10"
        rx="3"
        fill={colorFor(['abdomen', 'lombar', 'corpo_todo'])}
        opacity={opacityFor(['abdomen', 'lombar', 'corpo_todo'])}
      />
      {/* Arms */}
      <rect
        x="14"
        y="23"
        width="5"
        height="14"
        rx="2.5"
        fill={colorFor(['biceps', 'triceps', 'antebraco', 'corpo_todo'])}
        opacity={opacityFor(['biceps', 'triceps', 'antebraco', 'corpo_todo'])}
      />
      <rect
        x="45"
        y="23"
        width="5"
        height="14"
        rx="2.5"
        fill={colorFor(['biceps', 'triceps', 'antebraco', 'corpo_todo'])}
        opacity={opacityFor(['biceps', 'triceps', 'antebraco', 'corpo_todo'])}
      />
      {/* Glutes / Quads / Hamstrings */}
      <rect
        x="24"
        y="37"
        width="7"
        height="13"
        rx="3"
        fill={colorFor(['quadriceps', 'posteriores_coxa', 'gluteos', 'adutores', 'corpo_todo'])}
        opacity={opacityFor(['quadriceps', 'posteriores_coxa', 'gluteos', 'adutores', 'corpo_todo'])}
      />
      <rect
        x="33"
        y="37"
        width="7"
        height="13"
        rx="3"
        fill={colorFor(['quadriceps', 'posteriores_coxa', 'gluteos', 'adutores', 'corpo_todo'])}
        opacity={opacityFor(['quadriceps', 'posteriores_coxa', 'gluteos', 'adutores', 'corpo_todo'])}
      />
      {/* Calves */}
      <rect
        x="25"
        y="51"
        width="5"
        height="10"
        rx="2"
        fill={colorFor(['panturrilhas', 'cardiorrespiratorio', 'corpo_todo'])}
        opacity={opacityFor(['panturrilhas', 'cardiorrespiratorio', 'corpo_todo'])}
      />
      <rect
        x="34"
        y="51"
        width="5"
        height="10"
        rx="2"
        fill={colorFor(['panturrilhas', 'cardiorrespiratorio', 'corpo_todo'])}
        opacity={opacityFor(['panturrilhas', 'cardiorrespiratorio', 'corpo_todo'])}
      />
    </svg>
  );
}
