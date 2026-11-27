// Game loop, input wiring, and module coordination (Stage 1).
import { PALETTE, TILE_SIZE } from './config.js';
import { LEVEL_1 } from './map/level1.js';
import { TileMap } from './map/tilemap.js';
import { createPlayer, updatePlayer } from './entities/player.js';
import { createGhost, updateGhost } from './entities/ghost.js';
import { createFloorDetails, drawMap, drawPlayer, drawGhost } from './render/renderer.js';
import { createLighting, applyLightingMask, applyPostProcessEffects } from './render/lighting.js';
import { drawHUD } from './render/hud.js';

function init() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const tileMap = new TileMap(LEVEL_1, TILE_SIZE);
    const player = createPlayer(tileMap.playerStart);
    const ghost = createGhost(tileMap.ghostSpawn);
    const floorDetails = createFloorDetails(tileMap);
    const lighting = createLighting(canvas.width, canvas.height);

    // Static lobby lamp positioned near the entrance lobby
    const lampPos = tileMap.tileToWorld(9, 10);

    const keys = { w: false, a: false, s: false, d: false, Shift: false, c: false };
    const mouse = { x: player.x, y: player.y - 60 };
    let rightClickHeld = false;
    let cameraVisionActive = false;
    let elapsedCameraTime = 0;
    let lastTime = Date.now();

    const setKey = (e, pressed) => {
        const key = e.key.toLowerCase();
        if (key === 'w' || key === 'arrowup') keys.w = pressed;
        if (key === 's' || key === 'arrowdown') keys.s = pressed;
        if (key === 'a' || key === 'arrowleft') keys.a = pressed;
        if (key === 'd' || key === 'arrowright') keys.d = pressed;
        if (e.key === 'Shift') keys.Shift = pressed;
        if (key === 'c') keys.c = pressed;
    };

    window.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousedown', (e) => { if (e.button === 2) rightClickHeld = true; });
    window.addEventListener('mouseup', (e) => { if (e.button === 2) rightClickHeld = false; });
    window.addEventListener('keydown', (e) => setKey(e, true));
    window.addEventListener('keyup', (e) => setKey(e, false));
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
    });

    function loop() {
        const now = Date.now();
        const dt = Math.min(0.1, (now - lastTime) / 1000.0);
        lastTime = now;

        const wantsCamera = rightClickHeld || keys.Shift || keys.c;
        if (wantsCamera && player.battery > 0) {
            cameraVisionActive = true;
            player.battery = Math.max(0, player.battery - dt * 4.5);
            elapsedCameraTime += dt * 1000;
        } else {
            cameraVisionActive = false;
            player.battery = Math.min(100, player.battery + dt * 3.5);
        }

        updatePlayer(player, keys, mouse, tileMap);
        updateGhost(ghost, player, tileMap, dt);

        const theme = cameraVisionActive ? PALETTE.camera : PALETTE.normal;
        drawMap(ctx, tileMap, theme, cameraVisionActive, floorDetails, lampPos);
        drawPlayer(ctx, player, theme);
        drawGhost(ctx, ghost, cameraVisionActive);
        applyLightingMask(ctx, lighting, theme, player, lampPos);
        drawHUD(ctx, theme, player, cameraVisionActive, elapsedCameraTime);
        applyPostProcessEffects(ctx, lighting, cameraVisionActive);

        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
}

init();
