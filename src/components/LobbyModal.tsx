import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, Gamepad2, Minimize2, Play, Smartphone, Users, X } from 'lucide-react';
import { Player } from '../types/game';

interface LobbyModalProps {
  players: Player[];
  isMidGame?: boolean;
  onStartJourney: () => void;
  onRemovePlayer: (id: string) => void;
  onMinimize: () => void;
}

export const LobbyModal: React.FC<LobbyModalProps> = ({
  players,
  isMidGame = false,
  onStartJourney,
  onRemovePlayer,
  onMinimize,
}) => {
  const defaultOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const [customOrigin, setCustomOrigin] = useState(defaultOrigin);
  const [copied, setCopied] = useState(false);

  const cleanOrigin = customOrigin.replace(/\/+$/, '');
  const joinUrl = `${cleanOrigin}/jogar`;
  const isLocalhost = cleanOrigin.includes('localhost') || cleanOrigin.includes('127.0.0.1');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="relative w-full max-w-5xl rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 backdrop-blur-xl border-2 border-cyan-400/60 shadow-[0_0_50px_rgba(34,211,238,0.22),0_30px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Cantos estilo HUD Arcade */}
        <span className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-cyan-300 rounded-tl" />
        <span className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-cyan-300 rounded-tr" />
        <span className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-cyan-300 rounded-bl" />
        <span className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-cyan-300 rounded-br" />

        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-7 py-5 border-b-2 border-cyan-400/25 bg-gradient-to-r from-cyan-500/20 via-indigo-500/15 to-transparent">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-400/20 border-2 border-cyan-300/60 flex items-center justify-center text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.3)]">
              <Gamepad2 className="w-7 h-7" />
            </div>
            <div>
              <span className="inline-block text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-300">
                PRESS START • LOBBY
              </span>
              <h1 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Trilha da IA — Sala de Embarque
              </h1>
              <p className="text-sm md:text-base text-slate-300">
                Escaneie o QR Code no celular e entre com o nome da sua equipe
              </p>
            </div>
          </div>
          <button
            onClick={onMinimize}
            title="Minimizar para ver o tabuleiro"
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white border border-white/15 transition"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo em 2 colunas */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 md:p-7">
          {/* Coluna QR Code */}
          <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-slate-950/85 border-2 border-white/10 p-5 shadow-inner">
            <div className="p-4 rounded-2xl bg-white shadow-[0_0_35px_rgba(34,211,238,0.3)]">
              <QRCodeSVG
                value={joinUrl}
                size={210}
                level="M"
                bgColor="#ffffff"
                fgColor="#0f172a"
              />
            </div>

            <div className="mt-4 w-full space-y-2">
              <div className="flex items-center gap-1.5 text-sm font-bold text-cyan-300 justify-center">
                <Smartphone className="w-4 h-4" />
                <span>Link para os jogadores:</span>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={customOrigin}
                  onChange={(e) => setCustomOrigin(e.target.value)}
                  className="flex-1 text-sm px-3 py-2 rounded-xl bg-slate-900 border border-white/20 text-slate-100 focus:outline-none focus:border-cyan-400"
                  aria-label="URL base do servidor"
                />
                <button
                  onClick={handleCopy}
                  className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold text-white flex items-center gap-1.5 transition"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>

              {isLocalhost && (
                <p className="text-xs text-amber-300 text-center leading-snug">
                  Para celulares no Wi-Fi local, troque <code className="bg-white/10 px-1 rounded">localhost</code> pelo IP deste computador.
                </p>
              )}
            </div>
          </div>

          {/* Coluna Jogadores Conectados */}
          <div className="md:col-span-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-cyan-400" />
                  <h2 className="font-display text-base md:text-lg font-extrabold uppercase tracking-wider text-slate-100">
                    Jogadores na Casa 0
                  </h2>
                </div>
                <span className="px-3.5 py-1 rounded-full text-sm font-extrabold bg-cyan-500/25 text-cyan-200 border border-cyan-400/50">
                  {players.length} {players.length === 1 ? 'equipe' : 'equipes'}
                </span>
              </div>

              <div className="min-h-[210px] max-h-[270px] overflow-y-auto rounded-2xl bg-slate-950/75 border-2 border-white/10 p-4">
                {players.length === 0 ? (
                  <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-slate-300 text-base px-4">
                    <div
                      className="w-11 h-11 rounded-full border-2 border-dashed border-cyan-400/60 animate-spin mb-3"
                      style={{ animationDuration: '8s' }}
                    />
                    <p className="font-bold">Aguardando os jogadores entrarem...</p>
                    <p className="text-sm text-slate-400 mt-1">
                      Cada equipe recebe uma cor neon exclusiva ao entrar na trilha.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {players.map((player) => (
                      <div
                        key={player.id}
                        className="group flex items-center gap-2 pl-3 pr-2 py-2 rounded-full bg-slate-900 border-2 transition"
                        style={{
                          borderColor: `${player.color}88`,
                          boxShadow: `0 0 14px ${player.color}28`,
                        }}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: player.color }}
                        />
                        <span
                          className="text-base font-extrabold"
                          style={{ color: player.color }}
                        >
                          {player.name}
                        </span>
                        <button
                          onClick={() => onRemovePlayer(player.id)}
                          title="Remover equipe"
                          className="opacity-60 group-hover:opacity-100 p-0.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-rose-400 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-slate-300">
                Novos jogadores podem entrar depois pelo botão de QR Code.
              </div>
              {isMidGame ? (
                <button
                  onClick={onMinimize}
                  className="shrink-0 inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border-b-4 border-slate-950 text-white font-extrabold text-base transition"
                >
                  Voltar ao Jogo
                </button>
              ) : (
                <button
                  onClick={onStartJourney}
                  className="shrink-0 inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:brightness-110 border-b-4 border-blue-700 text-slate-950 font-display font-extrabold text-lg shadow-[0_12px_32px_rgba(34,211,238,0.4)] active:translate-y-0.5 transition"
                >
                  <Play className="w-6 h-6 fill-slate-950" />
                  INICIAR JORNADA
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
