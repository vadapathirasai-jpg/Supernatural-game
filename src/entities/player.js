// Player state creation and movement with tile-map collision.
import { PLAYER_CONFIG } from '../config.js';

export function createPlayer(startPos) {
    return {
        x: startPos.x,
        y: startPos.y,
        vx: 0,
        vy: 0,
        radius: PLAYER_CONFIG.radius,
        speed: PLAYER_CONFIG.speed,
        friction: PLAYER_CONFIG.friction,
        angle: -Math.PI / 2,
        health: 100,
        battery: 100
    };
}

export function updatePlayer(player, keys, mouse, tileMap) {
    let dx = 0;
    let dy = 0;
    if (keys.w) dy -= 1;
    if (keys.s) dy += 1;
    if (keys.a) dx -= 1;
    if (keys.d) dx += 1;

    // Normalize diagonal input so diagonal speed matches cardinal speed.
    if (dx !== 0 && dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
    }

    player.vx = (player.vx + dx * player.speed * 0.22) * player.friction;
    player.vy = (player.vy + dy * player.speed * 0.22) * player.friction;

    tileMap.moveAndCollide(player, player.vx, player.vy);
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
}
