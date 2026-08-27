import { useEffect, useRef, useState, useCallback } from 'react';
import { useDeadZoneGame } from './game/useDeadZoneGame';
import { renderIsometricScene } from './game/isoRenderer';
import { screenToWorldGround } from './game/isoMath';
import { StartScreenModal } from './components/StartScreenModal';
import { PauseScreenModal } from './components/PauseScreenModal';
import { GameOverModal } from './components/GameOverModal';
import { TacticalHudOverlay } from './components/TacticalHudOverlay';
import { sfx } from './audio/soundSystem';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [muted, setMuted] = useState(false);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  const {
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
    tickGame,
  } = useDeadZoneGame();

  // Toggle Sound FX
  const handleToggleMute = useCallback(() => {
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  }, []);

  // Start fresh game level (guarantees fun in first 10 seconds)
  const handleStartMission = useCallback(() => {
    initLevelScene();
    setStatus('playing');
  }, [initLevelScene, setStatus]);

  // Instant Restart (`R` key or Restart button)
  const handleInstantRestart = useCallback(() => {
    initLevelScene();
    setStatus('playing');
  }, [initLevelScene, setStatus]);

  // Keyboard hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;

      // Weapon shortcuts 1, 2, 3
      if (e.key === '1') setActiveWeapon('sniper');
      if (e.key === '2') setActiveWeapon('shotgun');
      if (e.key === '3') setActiveWeapon('rail_cannon');

      // Pause toggle
      if (e.key.toLowerCase() === 'p' || e.key === 'Escape') {
        setStatus((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
      }

      // Quick restart with R
      if (e.key.toLowerCase() === 'r' && (status === 'playing' || status === 'gameover' || status === 'paused')) {
        handleInstantRestart();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [status, setActiveWeapon, setStatus, handleInstantRestart]);

  // Mouse wheel cycles tactical weapons
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (status !== 'playing') return;
      const order = ['sniper', 'shotgun', 'rail_cannon'] as const;
      const currentIdx = order.indexOf(activeWeapon);
      const nextIdx = e.deltaY > 0 ? (currentIdx + 1) % 3 : (currentIdx + 2) % 3;
      setActiveWeapon(order[nextIdx]);
    };

    window.addEventListener('wheel', handleWheel);
    return () => window.removeEventListener('wheel', handleWheel);
  }, [status, activeWeapon, setActiveWeapon]);

  // Shoot at screen coordinate (mouse click or touch tap)
  const shootAtScreenPos = useCallback(
    (sx: number, sy: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const clientX = sx - rect.left;
      const clientY = sy - rect.top;
      mouseScreenRef.current = { x: clientX, y: clientY };

      const cx = canvas.width * 0.5;
      const cy = canvas.height * 0.52;
      const wGround = screenToWorldGround(
        clientX,
        clientY,
        cameraRef.current.x,
        cameraRef.current.y,
        cx,
        cy
      );

      fireWeaponAtWorldPoint(wGround.worldX, wGround.worldY);
    },
    [cameraRef, mouseScreenRef, fireWeaponAtWorldPoint]
  );

  // Main 60 FPS Game Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastTimestamp = performance.now();

    const loop = (timestamp: number) => {
      const deltaSec = Math.min(0.045, (timestamp - lastTimestamp) / 1000);
      lastTimestamp = timestamp;

      // Handle keyboard camera movement WASD or Arrows
      const panSpeed = 190 * deltaSec;
      if (keysPressed.current['w'] || keysPressed.current['arrowup']) {
        cameraRef.current.y -= panSpeed;
      }
      if (keysPressed.current['s'] || keysPressed.current['arrowdown']) {
        cameraRef.current.y += panSpeed;
      }
      if (keysPressed.current['a'] || keysPressed.current['arrowleft']) {
        cameraRef.current.x -= panSpeed;
      }
      if (keysPressed.current['d'] || keysPressed.current['arrowright']) {
        cameraRef.current.x += panSpeed;
      }

      // Clamp camera within city limits (-280 to 280)
      cameraRef.current.x = Math.max(-280, Math.min(280, cameraRef.current.x));
      cameraRef.current.y = Math.max(-280, Math.min(280, cameraRef.current.y));

      const canvas = canvasRef.current;
      if (canvas) {
        // Resize canvas backing store to match window display size
        const dpr = window.devicePixelRatio || 1;
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          // Apply juicy screen shake offset
          const shake = screenShakeRef.current;
          if (shake > 0.1) {
            ctx.translate(
              (Math.random() - 0.5) * shake * 1.5,
              (Math.random() - 0.5) * shake * 1.5
            );
          }

          // Advance game state if playing
          tickGame(deltaSec, w, h);

          // Render 2.5D isometric city block
          renderIsometricScene(
            ctx,
            w,
            h,
            cameraRef.current.x,
            cameraRef.current.y,
            timestamp / 1000,
            carsRef.current,
            zombiesRef.current,
            survivorsRef.current,
            decalsRef.current,
            particlesRef.current,
            floatingTextsRef.current,
            lampsRef.current,
            mouseScreenRef.current.x,
            mouseScreenRef.current.y,
            hoveredTargetRef.current,
            activeWeapon,
            combo
          );

          ctx.restore();
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [
    cameraRef,
    screenShakeRef,
    tickGame,
    carsRef,
    zombiesRef,
    survivorsRef,
    decalsRef,
    particlesRef,
    floatingTextsRef,
    lampsRef,
    mouseScreenRef,
    hoveredTargetRef,
    activeWeapon,
    combo,
  ]);

  // Touch Drag-to-Pan state
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#121417] select-none cursor-none">
      {/* 2.5D Isometric Full-Screen Canvas */}
      <canvas
        ref={canvasRef}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          mouseScreenRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          };
        }}
        onMouseDown={(e) => {
          if (e.button === 0 && status === 'playing') {
            shootAtScreenPos(e.clientX, e.clientY);
          }
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (!t) return;
          touchStartPos.current = { x: t.clientX, y: t.clientY };
          if (status === 'playing') {
            shootAtScreenPos(t.clientX, t.clientY);
          }
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (!t || !touchStartPos.current) return;
          const dx = t.clientX - touchStartPos.current.x;
          const dy = t.clientY - touchStartPos.current.y;

          // Pan camera isometric
          cameraRef.current.x -= dx * 0.45;
          cameraRef.current.y -= dy * 0.45;

          touchStartPos.current = { x: t.clientX, y: t.clientY };
          mouseScreenRef.current = { x: t.clientX, y: t.clientY };
        }}
        className="block h-full w-full"
      />

      {/* Subtle CRT Scanlines Overlay */}
      <div className="scanlines pointer-events-none fixed inset-0 z-10" />

      {/* Critical Perimeter Warning Vignette */}
      {cityIntegrity < 35 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 animate-pulse transition-opacity"
          style={{
            boxShadow: 'inset 0 0 95px rgba(230, 57, 70, 0.55)',
          }}
        />
      )}

      {/* TACTICAL HUD OVERLAY (When actively playing) */}
      {status === 'playing' && (
        <TacticalHudOverlay
          score={score}
          wave={wave}
          combo={combo}
          survivorsSaved={survivorsSaved}
          dogsSaved={dogsSaved}
          cityIntegrity={cityIntegrity}
          activeWeapon={activeWeapon}
          onSelectWeapon={setActiveWeapon}
          onPause={() => setStatus('paused')}
          muted={muted}
          onToggleMute={handleToggleMute}
          onMobileFire={() => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            shootAtScreenPos(mouseScreenRef.current.x || w / 2, mouseScreenRef.current.y || h / 2);
          }}
          onMobilePan={(dx, dy) => {
            cameraRef.current.x += dx;
            cameraRef.current.y += dy;
          }}
        />
      )}

      {/* START SCREEN MODAL */}
      {status === 'start' && (
        <StartScreenModal
          onStartMission={handleStartMission}
          highScores={highScores}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* PAUSE SCREEN MODAL */}
      {status === 'paused' && (
        <PauseScreenModal
          onResume={() => setStatus('playing')}
          onRestart={handleInstantRestart}
          muted={muted}
          onToggleMute={handleToggleMute}
          score={score}
          survivorsSaved={survivorsSaved}
          dogsSaved={dogsSaved}
        />
      )}

      {/* GAME OVER DOSSIER & HIGH SCORE MODAL */}
      {status === 'gameover' && (
        <GameOverModal
          score={score}
          wave={wave}
          zombiesKilled={zombiesKilled}
          survivorsSaved={survivorsSaved}
          dogsSaved={dogsSaved}
          highScores={highScores}
          onSaveScoreAndRestart={(callsign) => {
            saveHighScore(callsign);
            handleInstantRestart();
          }}
          onInstantRestart={handleInstantRestart}
        />
      )}
    </div>
  );
}

export default App;
