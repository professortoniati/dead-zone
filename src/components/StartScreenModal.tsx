import React from 'react';
import {
  Crosshair,
  Flame,
  ShieldAlert,
  Dog,
  Volume2,
  VolumeX,
  Trophy,
  Play,
  Zap,
} from 'lucide-react';
import { HighScoreEntry } from '../game/types';
import { sfx } from '../audio/soundSystem';

interface StartScreenModalProps {
  onStartMission: () => void;
  highScores: HighScoreEntry[];
  muted: boolean;
  onToggleMute: () => void;
}

export const StartScreenModal: React.FC<StartScreenModalProps> = ({
  onStartMission,
  highScores,
  muted,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="chamfer-card relative w-full max-w-3xl border border-[#3F4752] bg-[#1B2027]/95 p-6 md:p-8 shadow-[0_0_50px_rgba(0,0,0,0.85)]">
        {/* Top Hazard Caution Banner */}
        <div className="mb-4 flex items-center justify-between border-b border-[#3F4752] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-[#E63946] animate-ping" />
            <span className="font-mono-code text-xs font-bold tracking-widest text-[#FFB703]">
              ALERTA BIO-HAZARD // SETOR BRAVO - CIDADE EM CHAMAS
            </span>
          </div>

          <button
            onClick={() => {
              onToggleMute();
              sfx.playBarrelDrop();
            }}
            className="chamfer-button flex items-center gap-1.5 border border-[#3F4752] bg-[#121417] px-2.5 py-1 text-xs font-bold text-[#F2E8DC] transition hover:border-[#FFB703] hover:text-[#FFB703]"
            title="Alternar Áudio"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#E63946]" /> : <Volume2 className="h-4 w-4 text-[#2EC4B6]" />}
            <span>{muted ? 'SOM OFF' : 'SOM ON'}</span>
          </button>
        </div>

        {/* Hero Title & Subtitle */}
        <div className="mb-6 text-center md:text-left">
          <h1 className="font-stencil text-3xl sm:text-5xl uppercase tracking-wider text-[#F2E8DC] drop-shadow-[0_2px_12px_rgba(255,183,3,0.35)]">
            DEAD ZONE <span className="text-[#FFB703]">2.5D</span>
          </h1>
          <p className="mt-1 text-sm sm:text-base font-semibold text-[#8A99AD]">
            APOCALIPSE ISOMÉTRICO URBANO // ATIRE DO HELICÓPTERO DE SUPORTE PARA SALVAR CIVIS & CÃES
          </p>
        </div>

        {/* 3-Column Mission Intel Grid */}
        <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Card 1: Explosive Cars */}
          <div className="chamfer-card border border-[#FF6B00]/40 bg-[#121417]/80 p-3.5">
            <div className="flex items-center gap-2 text-[#FF6B00]">
              <Flame className="h-5 w-5 shrink-0" />
              <span className="font-mono-code text-xs font-bold uppercase">Carros em Chamas</span>
            </div>
            <p className="mt-1.5 text-xs text-[#F2E8DC]/90">
              Dispare contra <strong>táxis, sedans e picapes enferrujadas</strong> para detonar explosões em cadeia e incinerar hordas inteiras!
            </p>
          </div>

          {/* Card 2: Protect Humans & Dogs */}
          <div className="chamfer-card border border-[#2EC4B6]/40 bg-[#121417]/80 p-3.5">
            <div className="flex items-center gap-2 text-[#2EC4B6]">
              <Dog className="h-5 w-5 shrink-0" />
              <span className="font-mono-code text-xs font-bold uppercase">Resgate Prioritário</span>
            </div>
            <p className="mt-1.5 text-xs text-[#F2E8DC]/90">
              Proteja <strong>Civis (colete amarelo)</strong> e <strong>Cães Golden Retriever</strong> correndo até o círculo de resgate aéreo.
            </p>
          </div>

          {/* Card 3: Headshots & Combos */}
          <div className="chamfer-card border border-[#FFB703]/40 bg-[#121417]/80 p-3.5">
            <div className="flex items-center gap-2 text-[#FFB703]">
              <Crosshair className="h-5 w-5 shrink-0" />
              <span className="font-mono-code text-xs font-bold uppercase">Tiro de Precisão</span>
            </div>
            <p className="mt-1.5 text-xs text-[#F2E8DC]/90">
              Mire na cabeça para <strong>Dano Crítico x1.8</strong>. Encadeie baixas para multiplicar pontos até <strong>10X COMBO</strong>.
            </p>
          </div>
        </div>

        {/* Controls Bar + Top Leaderboard Preview */}
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Controls */}
          <div className="border border-[#3F4752] bg-[#121417] p-3 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-mono-code font-bold text-[#FFB703]">
              <Zap className="h-4 w-4" /> CONTROLES (PC & MOBILE TOUCH)
            </div>
            <ul className="space-y-1 text-[#8A99AD]">
              <li>
                • <span className="font-mono-code text-[#F2E8DC]">MOUSE / TOQUE:</span> Mover mira e atirar
              </li>
              <li>
                • <span className="font-mono-code text-[#F2E8DC]">TECLAS 1, 2, 3:</span> Trocar Fuzil, Escopeta, Canhão de Plasma
              </li>
              <li>
                • <span className="font-mono-code text-[#F2E8DC]">WASD / ARRASTO:</span> Mover Câmera Aérea
              </li>
              <li>
                • <span className="font-mono-code text-[#F2E8DC]">ESPAÇO / P:</span> Pausar Operação
              </li>
            </ul>
          </div>

          {/* High Score Preview */}
          <div className="border border-[#3F4752] bg-[#121417] p-3 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-mono-code font-bold text-[#2EC4B6]">
              <Trophy className="h-4 w-4" /> REGISTRO DO SETOR (TOP 3 PILOTOS)
            </div>
            <div className="space-y-1.5 font-mono-code">
              {highScores.slice(0, 3).map((hs, idx) => (
                <div
                  key={hs.id}
                  className="flex items-center justify-between rounded bg-[#1B2027] px-2.5 py-1"
                >
                  <span className="font-bold text-[#FFB703]">
                    #{idx + 1} [{hs.name}]
                  </span>
                  <span className="text-[#8A99AD]">
                    {hs.survivorsSaved} Civis • {hs.dogsSaved} Cães
                  </span>
                  <span className="font-bold text-[#F2E8DC]">
                    {hs.score.toLocaleString('pt-BR')} PTS
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Big Start Mission CTA Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#8A99AD]">
            <ShieldAlert className="h-4 w-4 text-[#FFB703]" />
            <span>60 FPS ISOMÉTRICO • RENDERIZADO EM TEMPO REAL</span>
          </div>

          <button
            onClick={() => {
              sfx.playGunshot('shotgun');
              onStartMission();
            }}
            className="chamfer-button group relative flex w-full sm:w-auto items-center justify-center gap-3 border border-[#FFB703] bg-gradient-to-r from-[#FF6B00] to-[#E63946] px-8 py-3.5 font-stencil text-lg uppercase tracking-wider text-[#121417] shadow-[0_0_25px_rgba(255,107,0,0.55)] transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>INICIAR MISSÃO (START)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
