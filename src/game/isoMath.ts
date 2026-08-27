import { ScreenPoint } from './types';

// Standard 2:1 isometric projection angles
// worldX goes down-right, worldY goes down-left
export const ISO_TILE_WIDTH = 64;
export const ISO_TILE_HEIGHT = 32;

/**
 * Project world isometric coordinates (worldX, worldY, heightZ) to 2D screen coordinates
 */
export function worldToScreen(
  worldX: number,
  worldY: number,
  worldZ: number,
  cameraX: number,
  cameraY: number,
  screenCenterX: number,
  screenCenterY: number
): ScreenPoint {
  const relX = worldX - cameraX;
  const relY = worldY - cameraY;

  const sx = screenCenterX + (relX - relY) * 0.82;
  const sy = screenCenterY + (relX + relY) * 0.41 - worldZ;

  return { x: sx, y: sy };
}

/**
 * Inverse project screen coordinates back onto the ground plane (worldZ = 0)
 */
export function screenToWorldGround(
  screenX: number,
  screenY: number,
  cameraX: number,
  cameraY: number,
  screenCenterX: number,
  screenCenterY: number
): { worldX: number; worldY: number } {
  const dx = screenX - screenCenterX;
  const dy = screenY - screenCenterY;

  // Solve 2x2 linear system for relX and relY:
  // dx = (relX - relY) * 0.82
  // dy = (relX + relY) * 0.41
  const u = dx / 0.82; // relX - relY
  const v = dy / 0.41; // relX + relY

  const relX = (u + v) * 0.5;
  const relY = (v - u) * 0.5;

  return {
    worldX: relX + cameraX,
    worldY: relY + cameraY,
  };
}

/**
 * True 2D Euclidean distance on the ground plane
 */
export function distWorld(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.hypot(dx, dy);
}

/**
 * Isometric depth sort key: entities lower/forward in iso space render on top
 */
export function getDepthSortKey(worldX: number, worldY: number, bias: number = 0): number {
  return worldX + worldY + bias;
}
