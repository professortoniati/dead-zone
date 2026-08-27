import React from 'react';
import {
  Crosshair,
  Dog,
  Users,
  Pause,
  Volume2,
  VolumeX,
  Flame,
  Shield,
} from 'lucide-react';
import { WeaponType } from '../game/types';
import { sfx } from '../audio/soundSystem';

interface TacticalHudOverlayProps {
  score: number;
  wave: number;
  combo: number;
  survivorsSaved: number;
  dogsSaved: number;
  cityIntegrity: number;
  activeWeapon: WeaponType;
  onSelectWeapon: (weapon: WeaponType) => void;
  onPause: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onMobileFire: () => void;
  onMobilePan: (dx: number, dy: number) => void;
}

export const TacticalHudOverlay: React.FC<TacticalHudOverlayProps> = ({
  score,
  wave,
  combo,
  survivorsSaved,
  dogsSaved,
  cityIntegrity,
  activeWeapon,
  onSelectWeapon,
  onPause,
  muted,
  onToggleMute,
  onMobileFire,
  onMobilePan,
}) => {
  const weapons: {
    id: WeaponType;
    keyNum: string;
    label: string;
    sub: string;
    color: string;
  }[] = [
    {
      id: 'sniper',
      keyNum: '1',
      label: 'FUZIL M82',
      sub: 'CRIT NA CABEÇA x1.8',
      color: '#FFB703',
    },
    {
      id: 'shotgun',
      keyNum: '2',
      label: 'ESCOPETA 12',
      sub: 'DISPARO EM LEQUE',
      color: '#FF6B00',
    },
    {
      id: 'rail_cannon',
      keyNum: '3',
      label: 'CANHÃO PLASMA',
      sub: 'FEIXE PERFURANTE',
      color: '#2EC4B6',
    },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP HUD BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Score Telemetry & Rescues */}
        <div className="pointer-events-auto chamfer-card border border-[#3F4752] bg-[#1B2027]/90 px-3.5 py-2.5 shadow-lg backdrop-blur-sm">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#8A99AD] font-mono-code">
            <span className="flex h-2 w-2 rounded-full bg-[#2EC4B6] animate-pulse" />
            HELICÓPTERO SUPORTE // ONDA {wave}
          </div>

          <div className="mt-0.5 flex items-baseline gap-3">
            <span className="font-stencil text-2xl sm:text-3xl text-[#FFB703] drop-shadow-[0_2px_8px_rgba(255,183,3,0.35)]">
              {score.toLocaleString('pt-BR')}
            </span>
            {combo > 1 && (
              <span className="rounded bg-[#FF6B00] px-1.5 py-0.5 font-stencil text-xs text-[#121417] animate-bounce">
                {combo}X COMBO
              </span>
            )}
          </div>

          {/* Civilians & Dog Saved Badges */}
          <div className="mt-2 flex items-center gap-3 border-t border-[#3F4752]/70 pt-1.5 font-mono-code text-xs">
            <div className="flex items-center gap-1.5 text-[#2EC4B6]" title="Humanos Salvos">
              <Users className="h-3.5 w-3.5" />
              <span className="font-bold">{survivorsSaved}</span>
              <span className="text-[10px] text-[#8A99AD]">CIVIS</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#FFB703]" title="Cães Salvos">
              <Dog className="h-3.5 w-3.5" />
              <span className="font-bold">{dogsSaved}</span>
              <span className="text-[10px] text-[#8A99AD]">CÃES</span>
            </div>
          </div>
        </div>

        {/* Top-Center: Helicopter Evacuation Pad & City Health Bar */}
        <div className="hidden sm:flex flex-col items-center chamfer-card border border-[#3F4752] bg-[#1B2027]/90 px-4 py-2 shadow-lg backdrop-blur-sm">
          <div className="flex items-center gap-1.5 font-mono-code text-[11px] font-bold text-[#F2E8DC]">
            <Shield className="h-3.5 w-3.5 text-[#2EC4B6]" />
            <span>INTEGRIDADE DO PERÍMETRO DE RESGATE</span>
            <span className="text-[#FFB703]">{Math.round(cityIntegrity)}%</span>
          </div>
          <div className="mt-1 h-2 w-48 overflow-hidden rounded bg-[#121417] border border-[#3F4752]">
            <div
              className={`h-full transition-all duration-300 ${
                cityIntegrity > 60
                  ? 'bg-[#2EC4B6]'
                  : cityIntegrity > 30
                  ? 'bg-[#FFB703]'
                  : 'bg-[#E63946]'
              }`}
              style={{ width: `${cityIntegrity}%` }}
            />
          </div>
        </div>

        {/* Top-Right: Quick Pause & Mute controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={onToggleMute}
            className="chamfer-button flex items-center gap-1.5 border border-[#3F4752] bg-[#1B2027]/90 px-3 py-2 text-xs font-bold text-[#F2E8DC] transition hover:border-[#FFB703] hover:text-[#FFB703] cursor-pointer"
            title="Áudio"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#E63946]" /> : <Volume2 className="h-4 w-4 text-[#2EC4B6]" />}
          </button>

          <button
            onClick={() => {
              sfx.playBarrelDrop();
              onPause();
            }}
            className="chamfer-button flex items-center gap-1.5 border border-[#FFB703] bg-[#1B2027]/90 px-3.5 py-2 font-stencil text-xs uppercase text-[#FFB703] shadow-md transition hover:bg-[#FFB703] hover:text-[#121417] cursor-pointer"
          >
            <Pause className="h-4 w-4" />
            <span>PAUSAR [P]</span>
          </button>
        </div>
      </div>

      {/* BOTTOM WEAPON SELECTOR DOCK + TACTICAL HINT */}
      <div className="flex flex-col sm:flex-row items-end sm:items-center justify-between gap-3">
        {/* Mobile Touch Camera Panning Pad (visible on touch screens or small devices) */}
        <div className="pointer-events-auto flex sm:hidden gap-2">
          <button
            onTouchStart={() => onMobilePan(-35, 0)}
            onClick={() => onMobilePan(-35, 0)}
            className="h-12 w-12 rounded border border-[#3F4752] bg-[#1B2027]/85 font-mono-code font-bold text-[#FFB703] active:scale-90"
          >
            ←
          </button>
          <button
            onTouchStart={() => onMobilePan(35, 0)}
            onClick={() => onMobilePan(35, 0)}
            className="h-12 w-12 rounded border border-[#3F4752] bg-[#1B2027]/85 font-mono-code font-bold text-[#FFB703] active:scale-90"
          >
            →
          </button>
        </div>

        {/* Center Weapon Armory Cards */}
        <div className="pointer-events-auto mx-auto flex items-center gap-2 chamfer-card border border-[#3F4752] bg-[#1B2027]/95 p-1.5 shadow-[0_4px_25px_rgba(0,0,0,0.7)] backdrop-blur-md">
          {weapons.map((w) => {
            const isActive = activeWeapon === w.id;
            return (
              <button
                key={w.id}
                onClick={() => {
                  sfx.playBarrelDrop();
                  onSelectWeapon(w.id);
                }}
                className={`chamfer-button relative flex items-center gap-2.5 px-3.5 py-2 transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'border-2 border-[#FFB703] bg-gradient-to-r from-[#FF6B00]/90 to-[#E63946]/90 text-[#121417] shadow-[0_0_20px_rgba(255,183,3,0.45)] scale-105'
                    : 'border border-[#3F4752] bg-[#121417]/90 text-[#F2E8DC] hover:border-[#FFB703]/60'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded font-mono-code text-xs font-extrabold ${
                    isActive ? 'bg-[#121417] text-[#FFB703]' : 'bg-[#1B2027] text-[#8A99AD]'
                  }`}
                >
                  {w.keyNum}
                </span>

                <div className="text-left">
                  <div className="font-stencil text-xs sm:text-sm uppercase tracking-wide">
                    {w.label}
                  </div>
                  <div
                    className={`hidden sm:block text-[10px] font-mono-code ${
                      isActive ? 'text-[#121417] font-bold' : 'text-[#8A99AD]'
                    }`}
                  >
                    {w.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Mobile Touch FIRE Button (right thumb trigger) */}
        <div className="pointer-events-auto flex sm:hidden items-center gap-2">
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              navigator.vibrate?.([30]);
              onMobileFire();
            }}
            onClick={onMobileFire}
            className="chamfer-button flex h-14 px-5 items-center justify-center gap-2 border-2 border-[#FFB703] bg-gradient-to-r from-[#FF6B00] to-[#E63946] font-stencil text-base text-[#121417] shadow-[0_0_25px_rgba(255,107,0,0.6)] active:scale-95"
          >
            <Crosshair className="h-6 w-6" />
            <span>ATIRAR</span>
          </button>
        </div>

        {/* Pro Tip badge on desktop bottom right */}
        <div className="hidden lg:flex items-center gap-2 chamfer-card border border-[#FF6B00]/40 bg-[#1B2027]/90 px-3 py-1.5 text-xs text-[#F2E8DC]">
          <Flame className="h-4 w-4 text-[#FF6B00]" />
          <span>
            ATIRE NOS <strong>CARROS ENFERRUJADOS</strong> PARA DETONAR EXPLOSÃO EM CADEIA
          </span>
        </div>
      </div>
    </div>
  );
};
