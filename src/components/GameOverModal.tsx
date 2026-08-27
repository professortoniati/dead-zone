import React, { useState } from 'react';
import { RotateCcw, Trophy, Skull, Dog, UserCheck, CheckCircle2 } from 'lucide-react';
import { HighScoreEntry } from '../game/types';
import { sfx } from '../audio/soundSystem';

interface GameOverModalProps {
  score: number;
  wave: number;
  zombiesKilled: number;
  survivorsSaved: number;
  dogsSaved: number;
  highScores: HighScoreEntry[];
  onSaveScoreAndRestart: (callsign: string) => void;
  onInstantRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  score,
  wave,
  zombiesKilled,
  survivorsSaved,
  dogsSaved,
  highScores,
  onSaveScoreAndRestart,
}) => {
  const [callsign, setCallsign] = useState('CMD');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    sfx.playSurvivorRescue();
    onSaveScoreAndRestart(callsign);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="chamfer-card w-full max-w-2xl border border-[#E63946] bg-[#1B2027] p-6 sm:p-8 shadow-[0_0_55px_rgba(230,57,70,0.45)]">
        {/* Dossier Header */}
        <div className="mb-5 flex items-center justify-between border-b border-[#3F4752] pb-3">
          <div className="flex items-center gap-2 text-[#E63946]">
            <Skull className="h-6 w-6" />
            <h2 className="font-stencil text-2xl sm:text-3xl uppercase tracking-wider">
              RELATÓRIO DE MISSÃO // SETOR PERDIDO
            </h2>
          </div>
          <span className="font-mono-code text-xs font-bold text-[#FFB703] bg-[#121417] px-2.5 py-1 border border-[#3F4752]">
            ONDA {wave} ALCANÇADA
          </span>
        </div>

        {/* 4 Performance Metrics Grid */}
        <div className="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="chamfer-card border border-[#FFB703]/50 bg-[#121417] p-3">
            <div className="font-mono-code text-[11px] text-[#8A99AD]">PONTUAÇÃO FINAL</div>
            <div className="font-stencil text-2xl text-[#FFB703] mt-1">
              {score.toLocaleString('pt-BR')}
            </div>
          </div>

          <div className="chamfer-card border border-[#2EC4B6]/50 bg-[#121417] p-3">
            <div className="flex items-center justify-center gap-1 font-mono-code text-[11px] text-[#8A99AD]">
              <UserCheck className="h-3.5 w-3.5 text-[#2EC4B6]" /> CIVIS SALVOS
            </div>
            <div className="font-stencil text-2xl text-[#2EC4B6] mt-1">{survivorsSaved}</div>
          </div>

          <div className="chamfer-card border border-[#FFB703]/50 bg-[#121417] p-3">
            <div className="flex items-center justify-center gap-1 font-mono-code text-[11px] text-[#8A99AD]">
              <Dog className="h-3.5 w-3.5 text-[#FFB703]" /> CÃES SALVOS
            </div>
            <div className="font-stencil text-2xl text-[#FFB703] mt-1">{dogsSaved}</div>
          </div>

          <div className="chamfer-card border border-[#E63946]/50 bg-[#121417] p-3">
            <div className="font-mono-code text-[11px] text-[#8A99AD]">ZUMBIS ABATIDOS</div>
            <div className="font-stencil text-2xl text-[#E63946] mt-1">{zombiesKilled}</div>
          </div>
        </div>

        {/* Callsign Form + Top High Scores Table */}
        <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Submit Callsign Form */}
          <form
            onSubmit={handleSave}
            className="border border-[#3F4752] bg-[#121417] p-4 flex flex-col justify-between"
          >
            <div>
              <label className="block font-mono-code text-xs font-bold text-[#FFB703] mb-1.5">
                REGISTRAR SIGLA DO PILOTO (3 LETRAS)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={3}
                  value={callsign}
                  onChange={(e) => setCallsign(e.target.value.toUpperCase())}
                  className="w-24 border border-[#FFB703] bg-[#1B2027] px-3 py-2 font-mono-code text-center text-xl font-bold uppercase text-[#F2E8DC] focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex-1 chamfer-button bg-[#2EC4B6] px-4 py-2 font-stencil text-sm uppercase text-[#121417] font-bold hover:bg-[#FFB703] transition cursor-pointer"
                >
                  {saved ? (
                    <span className="flex items-center justify-center gap-1">
                      <CheckCircle2 className="h-4 w-4" /> REGISTRADO & JOGAR
                    </span>
                  ) : (
                    'GRAVAR RECORD & RECOMEÇAR'
                  )}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-[#8A99AD] mt-2">
              Seu recorde fica salvo localmente no dispositivo (localStorage).
            </p>
          </form>

          {/* High Scores Leaderboard */}
          <div className="border border-[#3F4752] bg-[#121417] p-4">
            <div className="mb-2 flex items-center gap-1.5 font-mono-code text-xs font-bold text-[#FFB703]">
              <Trophy className="h-4 w-4" /> TOP 5 RECORDES DO SETOR BRAVO
            </div>
            <div className="space-y-1.5 font-mono-code text-xs">
              {highScores.slice(0, 5).map((hs, i) => (
                <div
                  key={hs.id}
                  className="flex items-center justify-between rounded bg-[#1B2027] px-2.5 py-1.5"
                >
                  <span className="font-bold text-[#FFB703]">
                    #{i + 1} [{hs.name}]
                  </span>
                  <span className="text-[#8A99AD]">
                    {hs.survivorsSaved + hs.dogsSaved} Resgatados
                  </span>
                  <span className="font-bold text-[#F2E8DC]">
                    {hs.score.toLocaleString('pt-BR')} PTS
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Immediate Restart Button */}
        <button
          onClick={() => {
            sfx.playGunshot('shotgun');
            onSaveScoreAndRestart(callsign);
          }}
          className="chamfer-button group flex w-full items-center justify-center gap-3 border border-[#FFB703] bg-gradient-to-r from-[#FF6B00] to-[#E63946] py-3.5 font-stencil text-lg uppercase tracking-wider text-[#121417] shadow-[0_0_30px_rgba(255,107,0,0.5)] transition hover:scale-102 cursor-pointer"
        >
          <RotateCcw className="h-5 w-5 transition group-hover:-rotate-90" />
          <span>RECOMEÇAR MISSÃO IMEDIATO (TECLA R)</span>
        </button>
      </div>
    </div>
  );
};
