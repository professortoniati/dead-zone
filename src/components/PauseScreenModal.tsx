import React from 'react';
import { Play, RotateCcw, Volume2, VolumeX, ShieldAlert } from 'lucide-react';
import { sfx } from '../audio/soundSystem';

interface PauseScreenModalProps {
  onResume: () => void;
  onRestart: () => void;
  muted: boolean;
  onToggleMute: () => void;
  score: number;
  survivorsSaved: number;
  dogsSaved: number;
}

export const PauseScreenModal: React.FC<PauseScreenModalProps> = ({
  onResume,
  onRestart,
  muted,
  onToggleMute,
  score,
  survivorsSaved,
  dogsSaved,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="chamfer-card w-full max-w-md border border-[#FFB703] bg-[#1B2027] p-6 shadow-[0_0_40px_rgba(255,183,3,0.3)]">
        <div className="mb-4 flex items-center justify-between border-b border-[#3F4752] pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#FFB703]" />
            <span className="font-stencil text-xl uppercase tracking-wider text-[#FFB703]">
              OPERAÇÃO PAUSADA
            </span>
          </div>
          <button
            onClick={onToggleMute}
            className="chamfer-button flex items-center gap-1.5 border border-[#3F4752] bg-[#121417] px-2.5 py-1 text-xs font-bold text-[#F2E8DC]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#E63946]" /> : <Volume2 className="h-4 w-4 text-[#2EC4B6]" />}
            <span>{muted ? 'MUTED' : 'SOM ON'}</span>
          </button>
        </div>

        {/* Current Mission Stats */}
        <div className="mb-6 grid grid-cols-3 gap-2 text-center font-mono-code">
          <div className="border border-[#3F4752] bg-[#121417] p-2.5">
            <div className="text-[10px] text-[#8A99AD]">PONTUAÇÃO</div>
            <div className="text-base font-bold text-[#FFB703]">{score.toLocaleString('pt-BR')}</div>
          </div>
          <div className="border border-[#3F4752] bg-[#121417] p-2.5">
            <div className="text-[10px] text-[#8A99AD]">CIVIS SALVOS</div>
            <div className="text-base font-bold text-[#2EC4B6]">{survivorsSaved}</div>
          </div>
          <div className="border border-[#3F4752] bg-[#121417] p-2.5">
            <div className="text-[10px] text-[#8A99AD]">CÃES SALVOS</div>
            <div className="text-base font-bold text-[#FFB703]">{dogsSaved} 🐕</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          <button
            onClick={() => {
              sfx.playBarrelDrop();
              onResume();
            }}
            className="chamfer-button flex w-full items-center justify-center gap-2 border border-[#FFB703] bg-gradient-to-r from-[#FF6B00] to-[#E63946] py-3 font-stencil text-base uppercase text-[#121417] shadow-lg transition hover:scale-102 cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>CONTINUAR MISSÃO (RESUME)</span>
          </button>

          <button
            onClick={() => {
              sfx.playGunshot('shotgun');
              onRestart();
            }}
            className="chamfer-button flex w-full items-center justify-center gap-2 border border-[#3F4752] bg-[#121417] py-2.5 font-tactical text-sm font-bold text-[#F2E8DC] transition hover:border-[#E63946] hover:text-[#E63946] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>REINICIAR SETOR (RESTART - R)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
