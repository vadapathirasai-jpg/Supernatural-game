// Watcher ghost entity: follows A* tile-center path with wall collision (Stage 2).
import { GHOST_CONFIG } from '../config.js';
import { findPath } from '../algorithms/astar.js';

export function createGhost(spawnPos) {
    return {
        x: spawnPos.x,
        y: spawnPos.y,
        vx: 0,
        vy: 0,
        speed: GHOST_CONFIG.speed,
        radius: GHOST_CONFIG.radius,
        active: true,
        glitchX: 0,
        glitchY: 0,
        wobblePhase: 0,
        opacity: 0,
        path: [],
        pathIndex: 0,
        lastGoalKey: ''
    };
}

export function updateGhost(ghost, player, tileMap, dt) {
    if (!ghost.active) return;

    const playerTile = tileMap.worldToTile(player.x, player.y);
    const goalKey = `${playerTile.col},${playerTile.row}`;

    // Recompute A* path only when the player's tile changes or the current path finishes.
    if (goalKey !== ghost.lastGoalKey || ghost.pathIndex >= ghost.path.length) {
        ghost.lastGoalKey = goalKey;
        const ghostTile = tileMap.worldToTile(ghost.x, ghost.y);
        ghost.path = findPath(tileMap, ghostTile, playerTile) ?? [];
        ghost.pathIndex = ghost.path.length > 1 ? 1 : 0;
    }

    const wdist = Math.hypot(player.x - ghost.x, player.y - ghost.y);
    if (wdist > 8 && ghost.pathIndex < ghost.path.length) {
        const waypoint = tileMap.tileToWorld(
            ghost.path[ghost.pathIndex].col,
            ghost.path[ghost.pathIndex].row
        );
        const dx = waypoint.x - ghost.x;
        const dy = waypoint.y - ghost.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 4) {
            ghost.pathIndex++;
        } else {
            const currentSpeed = wdist < 55 ? ghost.speed * 0.15 : ghost.speed;
            const step = Math.min(currentSpeed, dist);
            tileMap.moveAndCollide(ghost, (dx / dist) * step, (dy / dist) * step);
        }
    }

    ghost.wobblePhase += dt * 3;
    if (Math.random() < 0.15) {
        ghost.glitchX = (Math.random() - 0.5) * 6;
        ghost.glitchY = (Math.random() - 0.5) * 4;
    } else {
        ghost.glitchX *= 0.6;
        ghost.glitchY *= 0.6;
    }

    ghost.opacity = Math.min(1.0, ghost.opacity + dt * 1.5);
}
