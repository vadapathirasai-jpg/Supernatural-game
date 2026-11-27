// Central configuration constants: map dimensions, entity speeds, and color palettes.

export const TILE_SIZE = 40;
export const MAP_W = 20;
export const MAP_H = 15;

export const CANVAS_W = MAP_W * TILE_SIZE; // 800
export const CANVAS_H = MAP_H * TILE_SIZE; // 600

export const PLAYER_CONFIG = {
    radius: 14,
    speed: 2.2,
    friction: 0.82,
    flashRange: 280,
    flashSpread: 0.35, // radians
    lampRadius: 140
};

export const GHOST_CONFIG = {
    radius: 16,
    speed: 0.65
};

export const PALETTE = {
    // Normal Vision (Amber/Charcoal)
    normal: {
        bg: '#0d0906',
        maskBg: '#000000',
        lightTint: 'rgba(232, 181, 98, 0.22)',
        gridColor: '#1a140f',
        floorDetail: '#241b14',
        accent: '#e8b562',
        accentMuted: 'rgba(232, 181, 98, 0.4)',
        player: '#524332',
        wall: '#3b2f23',
        door: '#5a4632'
    },
    // Camera Vision (Desaturated Green-Grey VHS)
    camera: {
        bg: '#161d16',
        maskBg: '#161d16',
        lightTint: 'rgba(169, 199, 154, 0.28)',
        gridColor: '#202a20',
        floorDetail: '#2b382b',
        accent: '#a9c79a',
        accentMuted: 'rgba(169, 199, 154, 0.3)',
        player: '#3e4f3c',
        wall: '#2e3a2b',
        door: '#41523e'
    }
};
