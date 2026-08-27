export interface IsoPoint {
  isoX: number; // world grid X coordinate (-400 to 400)
  isoY: number; // world grid Y coordinate (-400 to 400)
  isoZ: number; // height above ground (0 for street, >0 for jump/roof)
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export type ZombieType = 'walker' | 'runner' | 'brute' | 'hazard_suit';

export interface Zombie {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: ZombieType;
  hp: number;
  maxHp: number;
  speed: number;
  targetId: number | null; // ID of human/dog being pursued
  targetType: 'human' | 'dog' | 'player_noise';
  walkCycle: number;
  hitFlash: number;
  scale: number;
  pointsValue: number;
  onFire: boolean;
  fireTimer: number;
}

export interface Survivor {
  id: number;
  type: 'human' | 'dog';
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  panicLevel: number;
  rescued: boolean;
  walkCycle: number;
  barkTimer: number;
  speechText?: string;
  speechTimer: number;
}

export interface WreckedCar {
  id: number;
  x: number;
  y: number;
  angle: number; // orientation along road
  model: 'sedan_rust' | 'taxi_wreck' | 'swat_van' | 'fuel_pickup';
  hp: number;
  maxHp: number;
  onFire: boolean;
  exploded: boolean;
  color: string;
  flamePhase: number;
}

export interface StreetLamp {
  id: number;
  x: number;
  y: number;
  flickering: boolean;
  flickerPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  type: 'blood' | 'spark' | 'ember' | 'smoke' | 'shockwave' | 'casing' | 'heal_cross';
  maxLife?: number;
  life?: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  alpha: number;
  vy: number;
  bold?: boolean;
}

export interface Decal {
  x: number;
  y: number;
  radius: number;
  color: string;
  type: 'blood_pool' | 'scorch_mark' | 'tire_skid';
  alpha: number;
}

export type WeaponType = 'sniper' | 'shotgun' | 'rail_cannon';

export interface WeaponConfig {
  id: WeaponType;
  name: string;
  ammoCost: number;
  maxAmmo: number;
  damage: number;
  cooldownMs: number;
  spreadAngle: number;
  pellets: number;
  piercing: boolean;
  explosionRadius: number;
}

export interface HighScoreEntry {
  id: string;
  name: string;
  score: number;
  survivorsSaved: number;
  dogsSaved: number;
  zombiesKilled: number;
  date: string;
}
