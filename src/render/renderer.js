// World, tilemap, player, and ghost rendering.

const SECRET_SYMBOLS = [
    { x: 100, y: 100, text: 'IT SEES YOU', type: 'eye' },
    { x: 660, y: 500, text: 'NO ESCAPE', type: 'cross' }
];

export function createFloorDetails(tileMap) {
    const details = [];
    const ts = tileMap.tileSize;
    for (let i = 0; i < 45; i++) {
        const col = Math.floor(Math.random() * tileMap.width);
        const row = Math.floor(Math.random() * tileMap.height);
        if (!tileMap.isWalkable(col, row)) continue;
        details.push({
            x: (col + 0.15 + Math.random() * 0.7) * ts,
            y: (row + 0.15 + Math.random() * 0.7) * ts,
            size: Math.random() * 2 + 1,
            type: Math.random() < 0.45 ? 'crack' : 'dust',
            length: Math.random() * 12 + 4,
            angle: Math.random() * Math.PI * 2
        });
    }
    return details;
}

export function drawMap(ctx, tileMap, theme, cameraVisionActive, floorDetails, lampPos) {
    const ts = tileMap.tileSize;
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, tileMap.width * ts, tileMap.height * ts);

    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = 1;
    for (let r = 0; r < tileMap.height; r++) {
        for (let c = 0; c < tileMap.width; c++) {
            ctx.strokeRect(c * ts, r * ts, ts, ts);
        }
    }

    ctx.strokeStyle = theme.floorDetail;
    ctx.fillStyle = theme.floorDetail;
    for (const d of floorDetails) {
        ctx.beginPath();
        if (d.type === 'crack') {
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + Math.cos(d.angle) * d.length, d.y + Math.sin(d.angle) * d.length);
            ctx.lineWidth = 1.2;
            ctx.stroke();
        } else {
            ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    if (cameraVisionActive) drawSecretSymbols(ctx);

    for (let r = 0; r < tileMap.height; r++) {
        for (let c = 0; c < tileMap.width; c++) {
            const tile = tileMap.getTile(c, r);
            const x = c * ts, y = r * ts;
            if (tile === '#') {
                ctx.fillStyle = theme.wall;
                ctx.fillRect(x, y, ts, ts);
                ctx.strokeStyle = theme.accentMuted;
                ctx.lineWidth = 1.5;
                ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
            } else if (tile === 'D') {
                // Door threshold marker (walkable in Stage 1)
                ctx.fillStyle = theme.door;
                ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);
                ctx.strokeStyle = theme.accentMuted;
                ctx.lineWidth = 1;
                ctx.strokeRect(x + 4, y + 4, ts - 8, ts - 8);
            }
        }
    }

    // Stationary lobby lamp fixture
    ctx.fillStyle = theme.accent;
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lampPos.x, lampPos.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lampPos.x, lampPos.y, 10, 0, Math.PI * 2);
    ctx.stroke();
}

function drawSecretSymbols(ctx) {
    ctx.strokeStyle = 'rgba(169, 199, 154, 0.4)';
    ctx.fillStyle = 'rgba(169, 199, 154, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.font = '13px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    for (const s of SECRET_SYMBOLS) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.beginPath();
        if (s.type === 'eye') {
            ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, 5, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.moveTo(-12, -12); ctx.lineTo(12, 12);
            ctx.moveTo(12, -12); ctx.lineTo(-12, 12);
            ctx.stroke();
            ctx.strokeRect(-15, -15, 30, 30);
        }
        ctx.fillText(s.text, 0, 24);
        ctx.restore();
    }
}

export function drawPlayer(ctx, player, theme) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.fillStyle = theme.player;
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(player.radius - 2, -6, 3, 0, Math.PI * 2);
    ctx.arc(player.radius - 2, 6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export function drawGhost(ctx, ghost, cameraVisionActive) {
    if (!cameraVisionActive || !ghost.active) return;
    ctx.save();
    ctx.translate(ghost.x + ghost.glitchX, ghost.y + ghost.glitchY + Math.sin(ghost.wobblePhase) * 3);
    ctx.globalAlpha = ghost.opacity * (0.65 + Math.random() * 0.15);
    ctx.fillStyle = 'rgba(169, 199, 154, 0.45)';
    ctx.strokeStyle = '#a9c79a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -10, 10, Math.PI, 0);
    ctx.bezierCurveTo(12, -5, 16, 12, 14, 18);
    ctx.lineTo(-14, 18);
    ctx.bezierCurveTo(-16, 12, -12, -5, -10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (Math.random() < 0.4) {
        const sliceY = Math.floor(Math.random() * 20) - 10;
        ctx.beginPath();
        ctx.moveTo(-18, sliceY);
        ctx.lineTo(18, sliceY);
        ctx.stroke();
    }
    ctx.fillStyle = '#a9c79a';
    ctx.beginPath();
    ctx.arc(-4, -8, 2, 0, Math.PI * 2);
    ctx.arc(4, -8, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
