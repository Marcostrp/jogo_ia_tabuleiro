import React from 'react';
import { PinPlacement } from '../utils/positioning';

interface PlayerPinProps {
  placement: PinPlacement;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export const PlayerPin: React.FC<PlayerPinProps> = ({ placement }) => {
  const { player, x, y, zIndex, clusterSize } = placement;

  const compactScale = clusterSize >= 12 ? 0.84 : clusterSize >= 7 ? 0.92 : 1;

  // Cada pino recebe velocidade, atraso e flutuação próprios para parecer mais natural
  const seed = hashString(player.id || player.name);
  const moveDurationMs = 1950 + (seed % 11) * 110; // 1950ms a 3050ms
  const moveDelayMs = (seed % 5) * 75; // 0ms a 300ms
  const floatDuration = `${(2.7 + (seed % 7) * 0.18).toFixed(2)}s`;
  const floatDelay = `${((player.joinedAt + seed) % 1800) / 1000}s`;

  return (
    <div
      className="absolute pointer-events-none select-none"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        zIndex,
        width: '3.3%',
        minWidth: '30px',
        maxWidth: '48px',
        transform: `translate(-50%, -82%) scale(${compactScale})`,
        transitionProperty: 'left, top, transform',
        transitionDuration: `${moveDurationMs}ms, ${moveDurationMs}ms, 650ms`,
        transitionDelay: `${moveDelayMs}ms, ${moveDelayMs}ms, 0ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Aura colorida na base do pino */}
      <div
        className="absolute left-1/2 bottom-[2%] -translate-x-1/2 w-[88%] h-[24%] rounded-full blur-[5px] opacity-85"
        style={{ backgroundColor: player.color }}
      />

      {/* Pino flutuante */}
      <div
        className="relative animate-pin-float"
        style={{
          animationDelay: floatDelay,
          animationDuration: floatDuration,
        }}
      >
        <img
          src="/assets/pino.png"
          alt={player.name}
          draggable={false}
          className="w-full h-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
        />

        <span
          className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-950 shadow-sm"
          style={{ backgroundColor: player.color }}
        />
      </div>

      {/* Etiqueta compacta com nome colorido e pontuação */}
      <div className="mt-0.5 flex justify-center">
        <div
          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/90 backdrop-blur-md border shadow-md whitespace-nowrap"
          style={{
            borderColor: `${player.color}99`,
            boxShadow: `0 2px 10px rgba(0,0,0,0.75), 0 0 10px ${player.color}38`,
          }}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: player.color }}
          />
          <span
            className="text-[11px] xl:text-xs font-extrabold leading-none max-w-[88px] truncate"
            style={{ color: player.color }}
          >
            {player.name}
          </span>
          <span className="text-[10px] xl:text-[11px] font-extrabold text-white/95 leading-none pl-1 border-l border-white/20">
            {player.score}
          </span>
        </div>
      </div>
    </div>
  );
};
