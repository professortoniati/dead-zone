import { useState, useRef, useCallback } from 'react';
import {
  Zombie,
  Survivor,
  WreckedCar,
  Particle,
  FloatingText,
  Decal,
  StreetLamp,
  WeaponType,
  HighScoreEntry,
} from './types';
import { screenToWorldGround, distWorld } from './isoMath';
import { sfx } from '../audio/soundSystem';

export type GameStatus = 'start' | 'playing' | 'paused' | 'gameover';

const INITIAL_HIGH_SCORES: HighScoreEntry[] = [
  {
    id: 'hs-1',
    name: 'BOP',
    score: 18450,
    survivorsSaved: 14,
    dogsSaved: 6,
    zombiesKilled: 94,
    date: '2026-03-12',
  },
  {
    id: 'hs-2',
    name: 'ALF',
    score: 12900,
    survivorsSaved: 10,
    dogsSaved: 4,
    zombiesKilled: 68,
    date: '2026-03-11',
  },
  {
    id: 'hs-3',
    name: 'REX',
    score: 9800,
    survivorsSaved: 8,
    dogsSaved: 5,
    zombiesKilled: 51,
    date: '2026-03-10',
  },
];

const LOCAL_STORAGE_KEY = 'dead_zone_25d_highscores_v1';

export function useDeadZoneGame() {
  const [status, setStatus] = useState<GameStatus>('start');
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [combo, setCombo] = useState(1);
  const [zombiesKilled, setZombiesKilled] = useState(0);
  const [survivorsSaved, setSurvivorsSaved] = useState(0);
  const [dogsSaved, setDogsSaved] = useState(0);
  const [activeWeapon, setActiveWeapon] = useState<WeaponType>('sniper');
  const [ammo, setAmmo] = useState({ sniper: 24, shotgun: 12, rail_cannon: 6 });
  const [cityIntegrity, setCityIntegrity] = useState(100); // 0-100% base sector health
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_HIGH_SCORES;
    } catch {
      return INITIAL_HIGH_SCORES;
    }
  });

  // Camera coordinates (isometric ground center)
  const cameraRef = useRef({ x: 0, y: 0 });
  const mouseScreenRef = useRef({ x: 400, y: 300 });
  const screenShakeRef = useRef(0);
  const comboTimerRef = useRef(0);
  const nextSpawnTimerRef = useRef(1.4);

  // Entities refs for 60fps mutation loop
  const carsRef = useRef<WreckedCar[]>([]);
  const zombiesRef = useRef<Zombie[]>([]);
  const survivorsRef = useRef<Survivor[]>([]);
  const decalsRef = useRef<Decal[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const lampsRef = useRef<StreetLamp[]>([]);
  const hoveredTargetRef = useRef<{ type: 'zombie' | 'car'; id: number; hpRatio: number } | null>(
    null
  );

  const lastShotTimeRef = useRef(0);
  const entityIdCounter = useRef(100);

  // Helper to spawn initial immediate 10-second action scene
  const initLevelScene = useCallback(() => {
    entityIdCounter.current = 100;
    cameraRef.current = { x: 0, y: 0 };
    screenShakeRef.current = 0;
    setScore(0);
    setWave(1);
    setCombo(1);
    setZombiesKilled(0);
    setSurvivorsSaved(0);
    setDogsSaved(0);
    setCityIntegrity(100);
    setAmmo({ sniper: 28, shotgun: 14, rail_cannon: 6 });

    // Wrecked burning & explosive cars right in the action zone
    carsRef.current = [
      {
        id: 1,
        x: -75,
        y: 40,
        angle: 0.4,
        model: 'taxi_wreck',
        hp: 75,
        maxHp: 75,
        onFire: true,
        exploded: false,
        color: '#FFB703',
        flamePhase: 0.2,
      },
      {
        id: 2,
        x: 110,
        y: -65,
        angle: -0.6,
        model: 'sedan_rust',
        hp: 60,
        maxHp: 60,
        onFire: true,
        exploded: false,
        color: '#E63946',
        flamePhase: 1.8,
      },
      {
        id: 3,
        x: -160,
        y: -140,
        angle: 1.1,
        model: 'swat_van',
        hp: 120,
        maxHp: 120,
        onFire: false,
        exploded: false,
        color: '#262D38',
        flamePhase: 0,
      },
      {
        id: 4,
        x: 175,
        y: 145,
        angle: -0.2,
        model: 'fuel_pickup',
        hp: 55,
        maxHp: 55,
        onFire: true,
        exploded: false,
        color: '#FF6B00',
        flamePhase: 2.9,
      },
    ];

    // Flickering street lamps
    lampsRef.current = [
      { id: 11, x: -110, y: -20, flickering: true, flickerPhase: 0 },
      { id: 12, x: 120, y: 35, flickering: false, flickerPhase: 1.5 },
      { id: 13, x: -40, y: 155, flickering: true, flickerPhase: 3.2 },
    ];

    // 2 human survivors + 1 golden retriever dog running toward center evacuation helicopter
    survivorsRef.current = [
      {
        id: 21,
        type: 'human',
        name: 'CAP. RAFAEL',
        x: -130,
        y: 95,
        vx: 1.1,
        vy: -0.8,
        hp: 100,
        maxHp: 100,
        panicLevel: 1,
        rescued: false,
        walkCycle: 0,
        barkTimer: 0,
        speechText: 'SOCORRO! ATIRE NOS CARROS!',
        speechTimer: 4.5,
      },
      {
        id: 22,
        type: 'dog',
        name: 'BENTO (GOLDEN)',
        x: 95,
        y: 115,
        vx: -1.2,
        vy: -1.0,
        hp: 100,
        maxHp: 100,
        panicLevel: 1,
        rescued: false,
        walkCycle: 1.2,
        barkTimer: 1.5,
        speechText: 'AU! AU!',
        speechTimer: 3.5,
      },
      {
        id: 23,
        type: 'human',
        name: 'DRA. HELENA',
        x: 140,
        y: -135,
        vx: -0.9,
        vy: 1.0,
        hp: 100,
        maxHp: 100,
        panicLevel: 1,
        rescued: false,
        walkCycle: 2.1,
        barkTimer: 0,
        speechText: 'COBERTURA AÉREA AQUI!!',
        speechTimer: 4.0,
      },
    ];

    // Initial pack of 6 zombies closing in on the survivors (immediate 10-second fun!)
    zombiesRef.current = [
      {
        id: 31,
        x: -210,
        y: 140,
        vx: 1.4,
        vy: -0.4,
        type: 'runner',
        hp: 45,
        maxHp: 45,
        speed: 1.45,
        targetId: 21,
        targetType: 'human',
        walkCycle: 0,
        hitFlash: 0,
        scale: 1,
        pointsValue: 150,
        onFire: false,
        fireTimer: 0,
      },
      {
        id: 32,
        x: -160,
        y: 165,
        vx: 1.2,
        vy: -0.6,
        type: 'walker',
        hp: 60,
        maxHp: 60,
        speed: 1.05,
        targetId: 21,
        targetType: 'human',
        walkCycle: 1.1,
        hitFlash: 0,
        scale: 1.05,
        pointsValue: 100,
        onFire: false,
        fireTimer: 0,
      },
      {
        id: 33,
        x: 185,
        y: 175,
        vx: -1.3,
        vy: -0.7,
        type: 'runner',
        hp: 45,
        maxHp: 45,
        speed: 1.52,
        targetId: 22,
        targetType: 'dog',
        walkCycle: 2.4,
        hitFlash: 0,
        scale: 0.98,
        pointsValue: 150,
        onFire: false,
        fireTimer: 0,
      },
      {
        id: 34,
        x: 215,
        y: -195,
        vx: -1.0,
        vy: 1.0,
        type: 'hazard_suit',
        hp: 75,
        maxHp: 75,
        speed: 1.15,
        targetId: 23,
        targetType: 'human',
        walkCycle: 0.7,
        hitFlash: 0,
        scale: 1.08,
        pointsValue: 180,
        onFire: false,
        fireTimer: 0,
      },
      {
        id: 35,
        x: -45,
        y: 220,
        vx: 0.4,
        vy: -1.2,
        type: 'brute',
        hp: 135,
        maxHp: 135,
        speed: 0.85,
        targetId: 22,
        targetType: 'dog',
        walkCycle: 3.1,
        hitFlash: 0,
        scale: 1.32,
        pointsValue: 275,
        onFire: false,
        fireTimer: 0,
      },
      {
        id: 36,
        x: 10,
        y: -220,
        vx: 0.2,
        vy: 1.1,
        type: 'walker',
        hp: 60,
        maxHp: 60,
        speed: 1.0,
        targetId: 23,
        targetType: 'human',
        walkCycle: 4.2,
        hitFlash: 0,
        scale: 1.0,
        pointsValue: 100,
        onFire: false,
        fireTimer: 0,
      },
    ];

    decalsRef.current = [
      { x: -30, y: 15, radius: 24, color: 'rgba(125, 0, 0, 0.65)', type: 'blood_pool', alpha: 0.65 },
      { x: 75, y: -20, radius: 32, color: 'rgba(15, 16, 20, 0.8)', type: 'scorch_mark', alpha: 0.8 },
    ];
    particlesRef.current = [];
    floatingTextsRef.current = [];
  }, []);

  // Spawn new wave of zombies or new survivor/dog
  const spawnWaveReinforcements = useCallback((currentWave: number) => {
    const angleBase = Math.random() * Math.PI * 2;
    const dist = 280 + Math.random() * 40;

    // Spawn 2-3 zombies from street edge
    const count = Math.min(6, 2 + Math.floor(currentWave * 0.75));
    for (let i = 0; i < count; i++) {
      const angle = angleBase + (i * Math.PI * 2) / count;
      const zx = Math.cos(angle) * dist;
      const zy = Math.sin(angle) * dist;

      const types: Zombie['type'][] = ['walker', 'runner', 'hazard_suit', 'brute'];
      const weightIdx =
        Math.random() < 0.22 && currentWave >= 2 ? 3 : Math.random() < 0.45 ? 1 : 0;
      const zType = types[weightIdx];

      entityIdCounter.current += 1;
      const isBrute = zType === 'brute';
      zombiesRef.current.push({
        id: entityIdCounter.current,
        x: zx,
        y: zy,
        vx: 0,
        vy: 0,
        type: zType,
        hp: isBrute ? 150 : zType === 'hazard_suit' ? 80 : 55,
        maxHp: isBrute ? 150 : zType === 'hazard_suit' ? 80 : 55,
        speed: zType === 'runner' ? 1.55 : isBrute ? 0.88 : 1.12,
        targetId: null,
        targetType: 'human',
        walkCycle: Math.random() * 6,
        hitFlash: 0,
        scale: isBrute ? 1.3 : 1.0 + (Math.random() - 0.5) * 0.1,
        pointsValue: isBrute ? 275 : zType === 'runner' ? 140 : 100,
        onFire: false,
        fireTimer: 0,
      });
    }

    // Every 1.6 waves, spawn a new fleeing human or dog survivor from the perimeter
    if (Math.random() < 0.65) {
      entityIdCounter.current += 1;
      const isDog = Math.random() < 0.48;
      const sAngle = Math.random() * Math.PI * 2;
      survivorsRef.current.push({
        id: entityIdCounter.current,
        type: isDog ? 'dog' : 'human',
        name: isDog ? 'CARAMELO (CÃO)' : 'CIVIL RESGATÁVEL',
        x: Math.cos(sAngle) * 260,
        y: Math.sin(sAngle) * 260,
        vx: -Math.cos(sAngle) * 1.15,
        vy: -Math.sin(sAngle) * 1.15,
        hp: 100,
        maxHp: 100,
        panicLevel: 1,
        rescued: false,
        walkCycle: 0,
        barkTimer: isDog ? 0.2 : 0,
        speechText: isDog ? 'AU AU!!' : 'ME TIREM DAQUI!!',
        speechTimer: 4.0,
      });
      if (isDog) sfx.playDogBark();
    }
  }, []);

  // Trigger massive car explosion
  const triggerCarExplosion = useCallback(
    (car: WreckedCar) => {
      if (car.exploded) return;
      car.exploded = true;
      car.onFire = true;
      car.hp = 0;
      screenShakeRef.current = Math.min(24, screenShakeRef.current + 16);
      sfx.playCarExplosion();

      // Scorch decal
      decalsRef.current.push({
        x: car.x,
        y: car.y,
        radius: 46,
        color: 'rgba(12, 14, 18, 0.92)',
        type: 'scorch_mark',
        alpha: 0.95,
      });

      // Shockwave particle
      particlesRef.current.push({
        x: car.x,
        y: car.y,
        z: 10,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 20,
        color: '#FFB703',
        alpha: 1,
        decay: 0.045,
        type: 'shockwave',
      });

      // Fire debris particles
      for (let i = 0; i < 34; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 5;
        particlesRef.current.push({
          x: car.x,
          y: car.y,
          z: 8 + Math.random() * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          vz: 3 + Math.random() * 4,
          size: 4 + Math.random() * 6,
          color: i % 2 === 0 ? '#FF6B00' : '#FFB703',
          alpha: 1,
          decay: 0.02 + Math.random() * 0.02,
          type: 'ember',
        });
      }

      // Damage & ignite all nearby zombies within 110px
      let killedCount = 0;
      zombiesRef.current.forEach((z) => {
        const d = distWorld(car.x, car.y, z.x, z.y);
        if (d < 115) {
          z.hp -= 180;
          z.onFire = true;
          z.fireTimer = 3.5;
          z.hitFlash = 0.2;
          if (z.hp <= 0) {
            killedCount++;
          }
        }
      });

      // Floating text reward
      entityIdCounter.current += 1;
      floatingTextsRef.current.push({
        id: entityIdCounter.current,
        x: car.x,
        y: car.y,
        text: killedCount > 0 ? `EXPLOSÃO! ${killedCount}X ZUMBIS (+${killedCount * 220})` : 'CARRO DETONADO! +250',
        color: '#FFB703',
        size: 17,
        alpha: 1,
        vy: -1.3,
        bold: true,
      });

      setScore((prev) => prev + 250 + killedCount * 220);
      if (killedCount > 0) {
        setZombiesKilled((prev) => prev + killedCount);
        setCombo((c) => Math.min(10, c + 1));
      }
    },
    []
  );

  // Shoot weapon at target coordinate
  const fireWeaponAtWorldPoint = useCallback(
    (worldX: number, worldY: number) => {
      if (status !== 'playing') return;

      const now = performance.now();
      const weaponCooldowns: Record<WeaponType, number> = {
        sniper: 240,
        shotgun: 520,
        rail_cannon: 650,
      };

      if (now - lastShotTimeRef.current < weaponCooldowns[activeWeapon]) {
        return;
      }
      lastShotTimeRef.current = now;

      // Play sound
      sfx.playGunshot(
        activeWeapon === 'sniper'
          ? 'rifle'
          : activeWeapon === 'rail_cannon'
          ? 'railgun'
          : 'shotgun'
      );
      screenShakeRef.current =
        activeWeapon === 'shotgun' ? 7 : activeWeapon === 'rail_cannon' ? 10 : 4;

      // Eject shell casing particle
      particlesRef.current.push({
        x: cameraRef.current.x + (Math.random() - 0.5) * 15,
        y: cameraRef.current.y + 10,
        z: 45,
        vx: 1.5 + Math.random() * 2,
        vy: -1.5 + Math.random() * 1.5,
        vz: 3,
        size: 3.5,
        color: '#FFB703',
        alpha: 1,
        decay: 0.028,
        type: 'casing',
      });

      // Find closest zombie or car within aiming radius
      const hitRadius = activeWeapon === 'shotgun' ? 52 : activeWeapon === 'rail_cannon' ? 75 : 32;

      // 1. Check cars first if shooting directly at a burning or fuel car
      for (const car of carsRef.current) {
        if (car.exploded) continue;
        const d = distWorld(worldX, worldY, car.x, car.y);
        if (d < 36) {
          car.hp -= activeWeapon === 'rail_cannon' ? 95 : activeWeapon === 'shotgun' ? 45 : 35;
          car.onFire = true;
          // Spark particles
          for (let i = 0; i < 10; i++) {
            particlesRef.current.push({
              x: car.x,
              y: car.y,
              z: 15,
              vx: (Math.random() - 0.5) * 4,
              vy: (Math.random() - 0.5) * 4,
              vz: 2 + Math.random() * 3,
              size: 3,
              color: '#FFB703',
              alpha: 1,
              decay: 0.04,
              type: 'spark',
            });
          }
          if (car.hp <= 0) {
            triggerCarExplosion(car);
          }
          return;
        }
      }

      // 2. Check Zombies hit
      let hitAny = false;
      const baseDamage =
        activeWeapon === 'sniper' ? 68 : activeWeapon === 'shotgun' ? 95 : 160;

      zombiesRef.current.forEach((z) => {
        const d = distWorld(worldX, worldY, z.x, z.y);
        if (d <= hitRadius) {
          hitAny = true;
          const isHeadshot = activeWeapon === 'sniper' && d < 16;
          const dmg = isHeadshot ? baseDamage * 1.8 : baseDamage;

          z.hp -= dmg;
          z.hitFlash = 0.16;
          sfx.playSplatter(isHeadshot);

          // Blood spray particles
          for (let i = 0; i < (isHeadshot ? 16 : 10); i++) {
            const ang = Math.random() * Math.PI * 2;
            particlesRef.current.push({
              x: z.x,
              y: z.y,
              z: 22,
              vx: Math.cos(ang) * (2 + Math.random() * 3),
              vy: Math.sin(ang) * (2 + Math.random() * 3),
              vz: 1.5 + Math.random() * 2,
              size: 3 + Math.random() * 3,
              color: isHeadshot ? '#FF1E27' : '#990000',
              alpha: 1,
              decay: 0.035,
              type: 'blood',
            });
          }

          // Permanent blood decal
          decalsRef.current.push({
            x: z.x + (Math.random() - 0.5) * 12,
            y: z.y + (Math.random() - 0.5) * 12,
            radius: 12 + Math.random() * 8,
            color: 'rgba(140, 10, 15, 0.72)',
            type: 'blood_pool',
            alpha: 0.72,
          });

          // Check if zombie died
          if (z.hp <= 0) {
            const pts = Math.round(z.pointsValue * combo);
            setScore((s) => s + pts);
            setZombiesKilled((k) => k + 1);
            setCombo((c) => {
              const nextC = Math.min(10, c + 1);
              if (nextC > c && nextC % 2 === 0) sfx.playComboUp();
              return nextC;
            });
            comboTimerRef.current = 4.2; // keep combo alive for 4.2 sec

            entityIdCounter.current += 1;
            floatingTextsRef.current.push({
              id: entityIdCounter.current,
              x: z.x,
              y: z.y,
              text: isHeadshot ? `NA CABEÇA! +${pts}` : `+${pts}`,
              color: isHeadshot ? '#FFB703' : '#F2E8DC',
              size: isHeadshot ? 16 : 14,
              alpha: 1,
              vy: -1.4,
              bold: isHeadshot,
            });

            // Replenish ammo bonus every kill
            setAmmo((prev) => ({
              sniper: Math.min(45, prev.sniper + 1),
              shotgun: Math.min(24, prev.shotgun + (Math.random() < 0.5 ? 1 : 0)),
              rail_cannon: Math.min(10, prev.rail_cannon + (isHeadshot ? 1 : 0)),
            }));
          } else {
            entityIdCounter.current += 1;
            floatingTextsRef.current.push({
              id: entityIdCounter.current,
              x: z.x,
              y: z.y,
              text: `-${Math.round(dmg)}`,
              color: '#E63946',
              size: 13,
              alpha: 0.9,
              vy: -1.0,
            });
          }

          // If sniper or shotgun, only hit 1 or multi targets
          if (activeWeapon === 'sniper') {
            // Sniper pierces max 1 zombie
          }
        }
      });

      // Remove dead zombies
      zombiesRef.current = zombiesRef.current.filter((z) => z.hp > 0);

      // If missed all targets, small dust puff
      if (!hitAny) {
        for (let i = 0; i < 5; i++) {
          particlesRef.current.push({
            x: worldX + (Math.random() - 0.5) * 8,
            y: worldY + (Math.random() - 0.5) * 8,
            z: 2,
            vx: (Math.random() - 0.5) * 1.5,
            vy: (Math.random() - 0.5) * 1.5,
            vz: 1 + Math.random(),
            size: 4,
            color: '#8A99AD',
            alpha: 0.7,
            decay: 0.05,
            type: 'smoke',
          });
        }
      }
    },
    [status, activeWeapon, combo, triggerCarExplosion]
  );

  // Save new high score entry
  const saveHighScore = useCallback(
    (callsign: string) => {
      const entry: HighScoreEntry = {
        id: `hs-${Date.now()}`,
        name: (callsign.trim() || 'CMD').toUpperCase().slice(0, 3),
        score,
        survivorsSaved,
        dogsSaved,
        zombiesKilled,
        date: new Date().toISOString().split('T')[0],
      };
      const updated = [...highScores, entry].sort((a, b) => b.score - a.score).slice(0, 6);
      setHighScores(updated);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
    },
    [highScores, score, survivorsSaved, dogsSaved, zombiesKilled]
  );

  // Main 60FPS update tick
  const tickGame = useCallback(
    (dt: number, canvasWidth: number, canvasHeight: number) => {
      if (status !== 'playing') return;

      // 1. Decay Screen shake
      if (screenShakeRef.current > 0.1) {
        screenShakeRef.current *= 0.88;
      } else {
        screenShakeRef.current = 0;
      }

      // 2. Combo Timer Decay
      if (comboTimerRef.current > 0) {
        comboTimerRef.current -= dt;
        if (comboTimerRef.current <= 0) {
          setCombo(1);
        }
      }

      // 3. Update Hovered Target under Mouse Crosshair
      const centerScreenX = canvasWidth * 0.5;
      const centerScreenY = canvasHeight * 0.52;
      const worldGround = screenToWorldGround(
        mouseScreenRef.current.x,
        mouseScreenRef.current.y,
        cameraRef.current.x,
        cameraRef.current.y,
        centerScreenX,
        centerScreenY
      );

      let foundHover: { type: 'zombie' | 'car'; id: number; hpRatio: number } | null = null;
      for (const car of carsRef.current) {
        if (!car.exploded && distWorld(worldGround.worldX, worldGround.worldY, car.x, car.y) < 36) {
          foundHover = { type: 'car', id: car.id, hpRatio: car.hp / car.maxHp };
          break;
        }
      }
      if (!foundHover) {
        for (const z of zombiesRef.current) {
          if (distWorld(worldGround.worldX, worldGround.worldY, z.x, z.y) < 32) {
            foundHover = { type: 'zombie', id: z.id, hpRatio: z.hp / z.maxHp };
            break;
          }
        }
      }
      hoveredTargetRef.current = foundHover;

      // 4. Update Survivors (Humans & Dogs run toward center helicopter extraction zone at 0,0)
      survivorsRef.current.forEach((s) => {
        if (s.rescued) return;
        s.walkCycle += dt * 8;

        if (s.speechTimer > 0) {
          s.speechTimer -= dt;
        }

        // Dog bark timer
        if (s.type === 'dog') {
          s.barkTimer -= dt;
          if (s.barkTimer <= 0) {
            s.barkTimer = 3.2 + Math.random() * 2;
            s.speechText = 'AU! AU!';
            s.speechTimer = 2.0;
          }
        }

        // Move toward helicopter extraction point (0, 0)
        const dToEvac = distWorld(s.x, s.y, 0, 0);
        const ang = Math.atan2(0 - s.y, 0 - s.x);
        const moveSpeed = s.type === 'dog' ? 58 : 46;
        s.vx = Math.cos(ang) * moveSpeed;
        s.vy = Math.sin(ang) * moveSpeed;

        s.x += s.vx * dt;
        s.y += s.vy * dt;

        // If survivor reaches extraction center (within 35 units) -> Airlifted to Safety!
        if (dToEvac < 38) {
          s.rescued = true;
          sfx.playSurvivorRescue();

          const pts = s.type === 'dog' ? 500 : 350;
          setScore((sc) => sc + pts);
          if (s.type === 'dog') {
            setDogsSaved((d) => d + 1);
          } else {
            setSurvivorsSaved((sv) => sv + 1);
          }
          setCityIntegrity((ci) => Math.min(100, ci + 8));

          entityIdCounter.current += 1;
          floatingTextsRef.current.push({
            id: entityIdCounter.current,
            x: s.x,
            y: s.y,
            text:
              s.type === 'dog'
                ? `CÃO RESGATADO PELO HELICÓPTERO! +500`
                : `CIVIL SALVO NO HELICÓPTERO! +350`,
            color: '#2EC4B6',
            size: 15,
            alpha: 1,
            vy: -1.6,
            bold: true,
          });
        }
      });
      survivorsRef.current = survivorsRef.current.filter((s) => !s.rescued);

      // 5. Update Zombies AI (seek closest human or dog, or city center)
      zombiesRef.current.forEach((z) => {
        z.walkCycle += dt * 6.5;
        if (z.hitFlash > 0) z.hitFlash -= dt;

        if (z.onFire) {
          z.fireTimer -= dt;
          z.hp -= dt * 15;
          if (Math.random() < 0.25) {
            particlesRef.current.push({
              x: z.x + (Math.random() - 0.5) * 8,
              y: z.y + (Math.random() - 0.5) * 8,
              z: 22,
              vx: 0,
              vy: 0,
              vz: 2,
              size: 4,
              color: '#FF6B00',
              alpha: 0.8,
              decay: 0.05,
              type: 'ember',
            });
          }
        }

        // Find nearest survivor (human or dog)
        let nearestSurvivor: Survivor | null = null;
        let nearestDist = 9999;
        for (const s of survivorsRef.current) {
          const d = distWorld(z.x, z.y, s.x, s.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearestSurvivor = s;
          }
        }

        let targetX = 0;
        let targetY = 0;

        if (nearestSurvivor && nearestDist < 260) {
          targetX = nearestSurvivor.x;
          targetY = nearestSurvivor.y;
        }

        const ang = Math.atan2(targetY - z.y, targetX - z.x);
        const actualSpeed = z.speed * 44;
        z.vx = Math.cos(ang) * actualSpeed;
        z.vy = Math.sin(ang) * actualSpeed;

        z.x += z.vx * dt;
        z.y += z.vy * dt;

        // If zombie attacks a survivor
        if (nearestSurvivor && nearestDist < 20) {
          nearestSurvivor.hp -= dt * 45;
          if (nearestSurvivor.hp <= 0) {
            nearestSurvivor.rescued = true; // removed from active
            setCityIntegrity((ci) => {
              const next = Math.max(0, ci - 22);
              if (next <= 0) {
                setStatus('gameover');
              }
              return next;
            });
            entityIdCounter.current += 1;
            floatingTextsRef.current.push({
              id: entityIdCounter.current,
              x: nearestSurvivor.x,
              y: nearestSurvivor.y,
              text: 'BAIXA NO SETOR! -22% INTEGRIDADE',
              color: '#E63946',
              size: 15,
              alpha: 1,
              vy: -1.3,
              bold: true,
            });
          }
        }
      });
      zombiesRef.current = zombiesRef.current.filter((z) => z.hp > 0);

      // 6. Update Wrecked Cars fire animations
      carsRef.current.forEach((car) => {
        car.flamePhase += dt;
      });

      // 7. Update Particles
      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;
        if (p.z > 0) p.vz -= 0.18; // gravity
        else p.z = 0;
        p.alpha -= p.decay;
        if (p.type === 'shockwave') {
          p.size += 4.5;
        }
      });
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0);

      // 8. Update Floating Score Popups
      floatingTextsRef.current.forEach((ft) => {
        ft.y += ft.vy;
        ft.alpha -= dt * 0.95;
      });
      floatingTextsRef.current = floatingTextsRef.current.filter((ft) => ft.alpha > 0);

      // 9. Wave Spawn Check
      nextSpawnTimerRef.current -= dt;
      if (nextSpawnTimerRef.current <= 0 || zombiesRef.current.length < 3) {
        setWave((w) => {
          const nextW = w + 1;
          spawnWaveReinforcements(nextW);
          return nextW;
        });
        nextSpawnTimerRef.current = 5.2;
      }
    },
    [status, spawnWaveReinforcements]
  );

  return {
    status,
    setStatus,
    score,
    wave,
    combo,
    zombiesKilled,
    survivorsSaved,
    dogsSaved,
    activeWeapon,
    setActiveWeapon,
    ammo,
    cityIntegrity,
    highScores,
    saveHighScore,
    initLevelScene,
    cameraRef,
    mouseScreenRef,
    screenShakeRef,
    carsRef,
    zombiesRef,
    survivorsRef,
    decalsRef,
    particlesRef,
    floatingTextsRef,
    lampsRef,
    hoveredTargetRef,
    fireWeaponAtWorldPoint,
    triggerCarExplosion,
    tickGame,
  };
}
