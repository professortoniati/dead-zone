import {
  Zombie,
  Survivor,
  WreckedCar,
  Particle,
  FloatingText,
  Decal,
  StreetLamp,
} from './types';
import { worldToScreen } from './isoMath';

/**
 * Draws the full 2.5D Isometric Post-Apocalyptic City Scene
 */
export function renderIsometricScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraX: number,
  cameraY: number,
  timeSec: number,
  cars: WreckedCar[],
  zombies: Zombie[],
  survivors: Survivor[],
  decals: Decal[],
  particles: Particle[],
  floatingTexts: FloatingText[],
  lamps: StreetLamp[],
  mouseScreenX: number,
  mouseScreenY: number,
  hoveredTarget: { type: 'zombie' | 'car'; id: number; hpRatio: number } | null,
  activeWeapon: 'sniper' | 'shotgun' | 'rail_cannon',
  comboMultiplier: number
) {
  const cx = width * 0.5;
  const cy = height * 0.52;

  // 1. Asphalt & Concrete Isometric Grid Floor
  drawIsometricStreets(ctx, width, height, cameraX, cameraY, cx, cy, timeSec);

  // 2. Persistent Ground Decals (blood splatters, scorch marks, tire marks)
  for (const decal of decals) {
    const s = worldToScreen(decal.x, decal.y, 0, cameraX, cameraY, cx, cy);
    if (s.x < -80 || s.x > width + 80 || s.y < -80 || s.y > height + 80) continue;
    ctx.save();
    ctx.globalAlpha = decal.alpha;
    ctx.translate(s.x, s.y);
    ctx.scale(1.7, 0.85); // isometric oval footprint
    ctx.beginPath();
    ctx.arc(0, 0, decal.radius, 0, Math.PI * 2);
    ctx.fillStyle = decal.color;
    ctx.fill();
    ctx.restore();
  }

  // 3. Build Depth-Sorted Render Queue (Iso X + Iso Y)
  interface RenderableItem {
    depth: number;
    render: () => void;
  }
  const queue: RenderableItem[] = [];

  // Corner Ruined Isometric Buildings & Barricades around border
  queue.push({
    depth: -300,
    render: () => drawRuinedBuildingsBackground(ctx, cameraX, cameraY, cx, cy, timeSec),
  });

  // Wrecked cars
  for (const car of cars) {
    queue.push({
      depth: car.x + car.y,
      render: () => drawIsometricCar(ctx, car, cameraX, cameraY, cx, cy, timeSec),
    });
  }

  // Street Lamps
  for (const lamp of lamps) {
    queue.push({
      depth: lamp.x + lamp.y + 12,
      render: () => drawIsometricStreetLamp(ctx, lamp, cameraX, cameraY, cx, cy, timeSec),
    });
  }

  // Survivors (Humans & Dogs)
  for (const survivor of survivors) {
    if (survivor.rescued) continue;
    queue.push({
      depth: survivor.x + survivor.y,
      render: () => drawIsometricSurvivor(ctx, survivor, cameraX, cameraY, cx, cy, timeSec),
    });
  }

  // Zombies
  for (const zombie of zombies) {
    queue.push({
      depth: zombie.x + zombie.y,
      render: () => drawIsometricZombie(ctx, zombie, cameraX, cameraY, cx, cy, timeSec),
    });
  }

  // Sort back-to-front
  queue.sort((a, b) => a.depth - b.depth);
  for (const item of queue) {
    item.render();
  }

  // 4. Helicopter Searchlight Cone sweeping ground
  drawHelicopterSearchlight(ctx, width, height, timeSec, mouseScreenX, mouseScreenY);

  // 5. Additive Flame Embers & Particles
  ctx.save();
  for (const p of particles) {
    const sp = worldToScreen(p.x, p.y, p.z, cameraX, cameraY, cx, cy);
    ctx.globalAlpha = Math.max(0, p.alpha);

    if (p.type === 'ember' || p.type === 'spark') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'shockwave') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, p.size * 1.6, p.size * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.type === 'blood') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, p.size * 1.2, p.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 6. Floating Score Popups / Rescue Callouts
  ctx.save();
  for (const ft of floatingTexts) {
    const sp = worldToScreen(ft.x, ft.y, 35, cameraX, cameraY, cx, cy);
    ctx.globalAlpha = Math.max(0, ft.alpha);
    ctx.font = `${ft.bold ? '900' : '700'} ${ft.size}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, sp.x, sp.y);
  }
  ctx.restore();

  // 7. Tactical Laser Beam from Helicopter Gunship to Aim Point
  drawHeloLaserAndCrosshair(
    ctx,
    width,
    height,
    mouseScreenX,
    mouseScreenY,
    hoveredTarget,
    activeWeapon,
    comboMultiplier,
    timeSec
  );
}

function drawIsometricStreets(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraX: number,
  cameraY: number,
  cx: number,
  cy: number,
  timeSec: number
) {
  // Dark wet asphalt base
  ctx.fillStyle = '#121417';
  ctx.fillRect(0, 0, width, height);

  // Draw isometric grid road tiles around camera
  const step = 80;
  const startX = Math.floor((cameraX - 420) / step) * step;
  const endX = Math.floor((cameraX + 420) / step) * step;
  const startY = Math.floor((cameraY - 420) / step) * step;
  const endY = Math.floor((cameraY + 420) / step) * step;

  ctx.lineWidth = 1;

  for (let gx = startX; gx <= endX; gx += step) {
    for (let gy = startY; gy <= endY; gy += step) {
      const p1 = worldToScreen(gx, gy, 0, cameraX, cameraY, cx, cy);
      const p2 = worldToScreen(gx + step, gy, 0, cameraX, cameraY, cx, cy);
      const p3 = worldToScreen(gx + step, gy + step, 0, cameraX, cameraY, cx, cy);
      const p4 = worldToScreen(gx, gy + step, 0, cameraX, cameraY, cx, cy);

      const isMainAvenue = Math.abs(gx) <= 80 || Math.abs(gy) <= 80;
      const isSidewalk = Math.abs(gx) > 260 || Math.abs(gy) > 260;

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();

      if (isSidewalk) {
        ctx.fillStyle = '#1b2027';
      } else if (isMainAvenue) {
        ctx.fillStyle = '#15191e';
      } else {
        ctx.fillStyle = '#13161a';
      }
      ctx.fill();

      // Subtle concrete cracks & tile seams
      ctx.strokeStyle = 'rgba(242, 232, 220, 0.055)';
      ctx.stroke();

      // Dashed yellow road stripes along center avenues
      if (gx === 0 && Math.abs(gy) < 240) {
        ctx.strokeStyle = 'rgba(255, 183, 3, 0.42)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (gy === 0 && Math.abs(gx) < 240) {
        ctx.strokeStyle = 'rgba(255, 183, 3, 0.42)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // Sewer steam grate near intersection
  const gratePos = worldToScreen(25, -25, 0, cameraX, cameraY, cx, cy);
  ctx.save();
  ctx.strokeStyle = '#434A54';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(gratePos.x, gratePos.y, 16, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Orange steam glow
  const steamAlpha = 0.15 + Math.sin(timeSec * 2.5) * 0.08;
  const grad = ctx.createRadialGradient(gratePos.x, gratePos.y, 2, gratePos.x, gratePos.y - 15, 26);
  grad.addColorStop(0, `rgba(255, 107, 0, ${steamAlpha})`);
  grad.addColorStop(1, 'rgba(255, 107, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(gratePos.x, gratePos.y - 12, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRuinedBuildingsBackground(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  cameraY: number,
  cx: number,
  cy: number,
  timeSec: number
) {
  // Draw two ruined corner isometric buildings so the apocalypse feels enclosed
  const corners = [
    { wx: -300, wy: -300, name: 'HOTEL METRÓPOLE', neon: '#FFB703' },
    { wx: 310, wy: -310, name: 'FARMÁCIA SETOR 9', neon: '#2EC4B6' },
  ];

  for (const b of corners) {
    const base = worldToScreen(b.wx, b.wy, 0, cameraX, cameraY, cx, cy);
    const roof = worldToScreen(b.wx, b.wy, 120, cameraX, cameraY, cx, cy);

    ctx.save();
    // Left facade
    ctx.fillStyle = '#1D222A';
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x - 75, base.y - 38);
    ctx.lineTo(roof.x - 75, roof.y - 38);
    ctx.lineTo(roof.x, roof.y);
    ctx.closePath();
    ctx.fill();

    // Right facade
    ctx.fillStyle = '#262D38';
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x + 75, base.y - 38);
    ctx.lineTo(roof.x + 75, roof.y - 38);
    ctx.lineTo(roof.x, roof.y);
    ctx.closePath();
    ctx.fill();

    // Broken glowing windows on right facade
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const wx = base.x + 20 + c * 24;
        const wy = base.y - 32 - r * 28 - c * 10;
        const flicker = Math.sin(timeSec * 8 + r * 3) > -0.6;
        ctx.fillStyle = flicker ? 'rgba(255, 107, 0, 0.75)' : '#0d1014';
        ctx.fillRect(wx, wy, 12, 14);
      }
    }

    // Neon sign
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = b.neon;
    ctx.shadowColor = b.neon;
    ctx.shadowBlur = 8;
    ctx.fillText(b.name, roof.x - 36, roof.y - 12);
    ctx.restore();
  }
}

function drawIsometricCar(
  ctx: CanvasRenderingContext2D,
  car: WreckedCar,
  cameraX: number,
  cameraY: number,
  cx: number,
  cy: number,
  timeSec: number
) {
  const p = worldToScreen(car.x, car.y, 0, cameraX, cameraY, cx, cy);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Color palette depending on model
  const bodyTop = car.color;
  const bodySide = car.exploded ? '#2b2c30' : shadeColor(car.color, -35);

  // 2.5D Isometric Car Chassis (box with windshield cabin)
  // Lower chassis
  ctx.fillStyle = bodySide;
  ctx.beginPath();
  ctx.moveTo(-28, 2);
  ctx.lineTo(28, 14);
  ctx.lineTo(28, 0);
  ctx.lineTo(-28, -12);
  ctx.closePath();
  ctx.fill();

  // Top hood / trunk deck
  ctx.fillStyle = car.exploded ? '#1E2024' : bodyTop;
  ctx.beginPath();
  ctx.moveTo(-28, -12);
  ctx.lineTo(4, -28);
  ctx.lineTo(28, 0);
  ctx.lineTo(-4, 16);
  ctx.closePath();
  ctx.fill();

  // Cabin roof
  ctx.fillStyle = car.exploded ? '#181A1D' : shadeColor(bodyTop, 15);
  ctx.beginPath();
  ctx.moveTo(-14, -19);
  ctx.lineTo(8, -30);
  ctx.lineTo(20, -14);
  ctx.lineTo(-2, -3);
  ctx.closePath();
  ctx.fill();

  // Shattered windshield with amber fire reflection
  ctx.fillStyle = car.onFire ? 'rgba(255, 107, 0, 0.75)' : '#3F4752';
  ctx.beginPath();
  ctx.moveTo(-10, -11);
  ctx.lineTo(4, -18);
  ctx.lineTo(14, -6);
  ctx.lineTo(0, 1);
  ctx.closePath();
  ctx.fill();

  // Wheels
  ctx.fillStyle = '#0D0E11';
  ctx.beginPath();
  ctx.ellipse(-18, 5, 6, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(14, 15, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Volumetric Raging Fire & Ground Glow if on fire
  if (car.onFire) {
    // Dynamic ground fire halo
    const glowRad = 45 + Math.sin(timeSec * 7 + car.flamePhase) * 6;
    const grad = ctx.createRadialGradient(0, -6, 4, 0, -6, glowRad);
    grad.addColorStop(0, 'rgba(255, 107, 0, 0.62)');
    grad.addColorStop(0.55, 'rgba(230, 57, 70, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -6, glowRad, 0, Math.PI * 2);
    ctx.fill();

    // Stylized low-poly flame tongues
    ctx.globalCompositeOperation = 'lighter';
    const numFlames = 4;
    for (let i = 0; i < numFlames; i++) {
      const fx = (i - 1.5) * 8;
      const wave = Math.sin(timeSec * 11 + i * 1.7 + car.flamePhase) * 7;
      const fh = 20 + Math.cos(timeSec * 9 + i) * 8;

      ctx.fillStyle = i % 2 === 0 ? '#FF6B00' : '#FFB703';
      ctx.beginPath();
      ctx.moveTo(fx - 7, -8);
      ctx.quadraticCurveTo(fx + wave, -8 - fh, fx + 2, -14 - fh);
      ctx.quadraticCurveTo(fx + 4, -8 - fh * 0.6, fx + 7, -8);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Health indicator bar when damaged
  if (car.hp < car.maxHp && !car.exploded) {
    const barW = 34;
    const ratio = Math.max(0, car.hp / car.maxHp);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(-barW / 2, -42, barW, 5);
    ctx.fillStyle = ratio > 0.4 ? '#FFB703' : '#E63946';
    ctx.fillRect(-barW / 2, -42, barW * ratio, 5);
  }

  ctx.restore();
}

function drawIsometricZombie(
  ctx: CanvasRenderingContext2D,
  z: Zombie,
  cameraX: number,
  cameraY: number,
  cx: number,
  cy: number,
  timeSec: number
) {
  const p = worldToScreen(z.x, z.y, 0, cameraX, cameraY, cx, cy);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Shambling / running limb offset
  const bob = Math.sin(z.walkCycle) * (z.type === 'runner' ? 5 : 2.5);
  const legSwing = Math.cos(z.walkCycle) * 7;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 14 * z.scale, 7 * z.scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // If on fire from car explosion
  if (z.onFire) {
    ctx.fillStyle = 'rgba(255, 107, 0, 0.45)';
    ctx.beginPath();
    ctx.arc(0, -18, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  const isHit = z.hitFlash > 0;

  // Zombie outfit colors by class
  let skinColor = '#5C7457';
  let shirtColor = '#3A2E39';
  let pantsColor = '#21252B';

  if (z.type === 'runner') {
    skinColor = '#7A916E';
    shirtColor = '#8D2828';
  } else if (z.type === 'brute') {
    skinColor = '#465A42';
    shirtColor = '#2B303A';
  } else if (z.type === 'hazard_suit') {
    skinColor = '#8CB369';
    shirtColor = '#D4A319'; // Biohazard yellow suit
  }

  if (isHit) {
    skinColor = '#FFFFFF';
    shirtColor = '#FFFFFF';
    pantsColor = '#FFFFFF';
  }

  // Direction face flip based on velocity
  const faceLeft = z.vx < 0;
  if (faceLeft) ctx.scale(-1, 1);

  // Legs
  ctx.strokeStyle = pantsColor;
  ctx.lineWidth = 4 * z.scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -12);
  ctx.lineTo(-4 - legSwing, 0);
  ctx.moveTo(3, -12);
  ctx.lineTo(4 + legSwing, 0);
  ctx.stroke();

  // Torso leaning forward toward prey
  ctx.fillStyle = shirtColor;
  ctx.beginPath();
  ctx.ellipse(2, -22 + bob, 8 * z.scale, 11 * z.scale, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Outstretched hungry arms reaching out
  ctx.strokeStyle = skinColor;
  ctx.lineWidth = 3.5 * z.scale;
  ctx.beginPath();
  ctx.moveTo(4, -23 + bob);
  ctx.lineTo(16 * z.scale, -20 + bob + Math.sin(timeSec * 10) * 2);
  ctx.stroke();

  // Blood splatters on shirt
  if (!isHit) {
    ctx.fillStyle = '#8B0000';
    ctx.beginPath();
    ctx.arc(3, -21 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  const headRadius = (z.type === 'brute' ? 7.5 : 6) * z.scale;
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(5, -34 + bob, headRadius, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Infected Crimson Eyes
  ctx.fillStyle = '#FF1E27';
  ctx.shadowColor = '#FF1E27';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(8, -35 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Mini HP bar above zombie head if damaged or brute
  if (z.hp < z.maxHp || z.type === 'brute') {
    if (faceLeft) ctx.scale(-1, 1); // un-flip bar
    const barW = 24 * z.scale;
    const ratio = Math.max(0, z.hp / z.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(-barW / 2, -48 * z.scale, barW, 4);
    ctx.fillStyle = z.type === 'brute' ? '#FF6B00' : '#E63946';
    ctx.fillRect(-barW / 2, -48 * z.scale, barW * ratio, 4);
  }

  ctx.restore();
}

function drawIsometricSurvivor(
  ctx: CanvasRenderingContext2D,
  s: Survivor,
  cameraX: number,
  cameraY: number,
  cx: number,
  cy: number,
  timeSec: number
) {
  const p = worldToScreen(s.x, s.y, 0, cameraX, cameraY, cx, cy);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft rescue beacon floor ring (cyan/amber pulse)
  const ringRad = 20 + Math.sin(timeSec * 5) * 3;
  ctx.strokeStyle = s.type === 'dog' ? 'rgba(255, 183, 3, 0.7)' : 'rgba(46, 196, 182, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.ellipse(0, 3, ringRad, ringRad * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const faceLeft = s.vx < 0;
  if (faceLeft) ctx.scale(-1, 1);

  if (s.type === 'dog') {
    // Golden Retriever Hero Dog
    const hop = Math.abs(Math.sin(s.walkCycle)) * 5;

    // Dog body
    ctx.fillStyle = '#F4A261';
    ctx.beginPath();
    ctx.ellipse(0, -11 - hop, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // White chest fluff
    ctx.fillStyle = '#FDF0D5';
    ctx.beginPath();
    ctx.arc(6, -11 - hop, 4, 0, Math.PI * 2);
    ctx.fill();

    // Wagging tail
    const tailWag = Math.sin(timeSec * 16) * 6;
    ctx.strokeStyle = '#E76F51';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -12 - hop);
    ctx.lineTo(-17, -18 - hop + tailWag);
    ctx.stroke();

    // Dog legs running
    const legMove = Math.sin(s.walkCycle) * 4;
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -8 - hop);
    ctx.lineTo(-6 - legMove, 0);
    ctx.moveTo(6, -8 - hop);
    ctx.lineTo(6 + legMove, 0);
    ctx.stroke();

    // Head + floppy ear
    ctx.fillStyle = '#F4A261';
    ctx.beginPath();
    ctx.arc(10, -17 - hop, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Rescue Bandana (Cyan collar)
    ctx.fillStyle = '#2EC4B6';
    ctx.fillRect(5, -15 - hop, 4, 6);

    // Eye
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(12, -18 - hop, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Civilian Survivor in High-Vis Yellow Jacket
    const runBob = Math.abs(Math.sin(s.walkCycle)) * 4;
    const legSwing = Math.sin(s.walkCycle) * 6;

    // Legs
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-2, -11);
    ctx.lineTo(-4 - legSwing, 0);
    ctx.moveTo(2, -11);
    ctx.lineTo(4 + legSwing, 0);
    ctx.stroke();

    // High-Vis Safety Yellow Jacket (#FFB703) + reflective stripes
    ctx.fillStyle = '#FFB703';
    ctx.beginPath();
    ctx.ellipse(0, -20 - runBob, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Reflective cyan safety stripe
    ctx.strokeStyle = '#2EC4B6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -20 - runBob);
    ctx.lineTo(6, -20 - runBob);
    ctx.stroke();

    // Waving arms for help
    const armWave = Math.sin(timeSec * 12) * 5;
    ctx.strokeStyle = '#F2E8DC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -22 - runBob);
    ctx.lineTo(-10, -32 - runBob + armWave);
    ctx.moveTo(4, -22 - runBob);
    ctx.lineTo(10, -32 - runBob - armWave);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#F2E8DC';
    ctx.beginPath();
    ctx.arc(0, -33 - runBob, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Hard hat / helmet
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.arc(0, -35 - runBob, 5.8, Math.PI, 0);
    ctx.fill();
  }

  // Restore flip before speech bubble
  if (faceLeft) ctx.scale(-1, 1);

  // Dynamic Speech / Bark callout bubble above head
  if (s.speechTimer > 0 && s.speechText) {
    ctx.save();
    ctx.translate(0, -48);
    ctx.font = '800 11px "Chakra Petch", sans-serif';
    const textWidth = ctx.measureText(s.speechText).width + 14;
    ctx.fillStyle = s.type === 'dog' ? '#FFB703' : '#2EC4B6';
    ctx.strokeStyle = '#121417';
    ctx.lineWidth = 2;

    // Chamfered tag
    ctx.beginPath();
    ctx.roundRect(-textWidth / 2, -18, textWidth, 18, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#121417';
    ctx.textAlign = 'center';
    ctx.fillText(s.speechText, 0, -5);
    ctx.restore();
  }

  // Distance / Rescue hint ring label
  ctx.fillStyle = s.type === 'dog' ? '#FFB703' : '#2EC4B6';
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    s.type === 'dog' ? 'CÃO [SALVAR]' : 'CIVIL [SALVAR]',
    0,
    18
  );

  ctx.restore();
}

function drawIsometricStreetLamp(
  ctx: CanvasRenderingContext2D,
  lamp: StreetLamp,
  cameraX: number,
  cameraY: number,
  cx: number,
  cy: number,
  timeSec: number
) {
  const base = worldToScreen(lamp.x, lamp.y, 0, cameraX, cameraY, cx, cy);
  const head = worldToScreen(lamp.x, lamp.y, 75, cameraX, cameraY, cx, cy);

  ctx.save();
  // Pole
  ctx.strokeStyle = '#4A5568';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(head.x, head.y);
  ctx.stroke();

  // Lamp arm
  ctx.beginPath();
  ctx.moveTo(head.x, head.y);
  ctx.lineTo(head.x + 14, head.y + 6);
  ctx.stroke();

  // Flickering amber cone of light
  const isLit = !lamp.flickering || Math.sin(timeSec * 14 + lamp.flickerPhase) > -0.3;
  if (isLit) {
    const groundCenter = worldToScreen(lamp.x + 15, lamp.y + 15, 0, cameraX, cameraY, cx, cy);
    const grad = ctx.createRadialGradient(
      groundCenter.x,
      groundCenter.y,
      6,
      groundCenter.x,
      groundCenter.y,
      95
    );
    grad.addColorStop(0, 'rgba(255, 183, 3, 0.24)');
    grad.addColorStop(1, 'rgba(255, 183, 3, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(groundCenter.x, groundCenter.y, 95, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bulb glow
    ctx.fillStyle = '#FFB703';
    ctx.beginPath();
    ctx.arc(head.x + 14, head.y + 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHelicopterSearchlight(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  mouseX: number,
  mouseY: number
) {
  ctx.save();
  // Clamp searchlight inside canvas boundary
  const spotX = Math.max(80, Math.min(width - 80, mouseX + Math.sin(timeSec * 1.5) * 35));
  const spotY = Math.max(80, Math.min(height - 80, mouseY + Math.cos(timeSec * 1.2) * 20));

  const grad = ctx.createRadialGradient(spotX, spotY, 15, spotX, spotY, 185);
  grad.addColorStop(0, 'rgba(242, 232, 220, 0.16)');
  grad.addColorStop(0.6, 'rgba(255, 183, 3, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(spotX, spotY, 185, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeloLaserAndCrosshair(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mouseX: number,
  mouseY: number,
  hoveredTarget: { type: 'zombie' | 'car'; id: number; hpRatio: number } | null,
  activeWeapon: 'sniper' | 'shotgun' | 'rail_cannon',
  comboMultiplier: number,
  timeSec: number
) {
  ctx.save();

  // Overhead Gunship Laser Sight beam coming down from top-center edge
  const heloX = width * 0.5;
  const heloY = Math.min(0, height - height - 15);

  const laserColor = hoveredTarget
    ? '#E63946'
    : activeWeapon === 'rail_cannon'
    ? '#2EC4B6'
    : '#FF6B00';

  ctx.strokeStyle = laserColor;
  ctx.lineWidth = hoveredTarget ? 2 : 1;
  ctx.globalAlpha = 0.45;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(heloX, heloY);
  ctx.lineTo(mouseX, mouseY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Custom Military Reticle at Mouse Point
  const spin = timeSec * (hoveredTarget ? 4 : 1.2);
  ctx.translate(mouseX, mouseY);
  ctx.rotate(spin);

  // Outer segmented targeting ring
  const reticleRad = hoveredTarget ? 22 : 18;
  ctx.strokeStyle = hoveredTarget ? '#E63946' : '#FFB703';
  ctx.lineWidth = 2;

  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.arc(0, 0, reticleRad, -0.35, 0.35);
    ctx.stroke();
  }

  // Inner tick marks
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-4, 0);
  ctx.moveTo(10, 0);
  ctx.lineTo(4, 0);
  ctx.moveTo(0, -10);
  ctx.lineTo(0, -4);
  ctx.moveTo(0, 10);
  ctx.lineTo(0, 4);
  ctx.stroke();

  // Center laser dot
  ctx.fillStyle = hoveredTarget ? '#E63946' : '#FF6B00';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Target lock telemetry pill near crosshair
  if (hoveredTarget) {
    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#E63946';
    ctx.fillText(
      hoveredTarget.type === 'car' ? 'ALVO: CARRO EXPLOSIVO [ATIRAR]' : 'ALVO: INFECTADO [TRAVADO]',
      mouseX + 24,
      mouseY - 14
    );
    ctx.restore();
  }

  // Display combo multiplier badge around reticle when combo > 1
  if (comboMultiplier > 1) {
    ctx.save();
    ctx.font = '800 11px "Black Ops One", sans-serif';
    ctx.fillStyle = '#FFB703';
    ctx.shadowColor = '#FF6B00';
    ctx.shadowBlur = 8;
    ctx.fillText(`${comboMultiplier}X COMBO`, mouseX + 24, mouseY + 18);
    ctx.restore();
  }
}

function shadeColor(hex: string, percent: number): string {
  let R = parseInt(hex.substring(1, 3), 16);
  let G = parseInt(hex.substring(3, 5), 16);
  let B = parseInt(hex.substring(5, 7), 16);

  R = Math.min(255, Math.max(0, R + percent));
  G = Math.min(255, Math.max(0, G + percent));
  B = Math.min(255, Math.max(0, B + percent));

  const RR = R.toString(16).length === 1 ? '0' + R.toString(16) : R.toString(16);
  const GG = G.toString(16).length === 1 ? '0' + G.toString(16) : G.toString(16);
  const BB = B.toString(16).length === 1 ? '0' + B.toString(16) : B.toString(16);

  return '#' + RR + GG + BB;
}
