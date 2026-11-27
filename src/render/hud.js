// Analog HUD dials, mechanical ammo counter, and camera REC overlay.

export function drawHUD(ctx, theme, player, cameraVisionActive, elapsedCameraTime) {
    const wobble = (Math.random() - 0.5) * 2.0;

    drawAnalogDial(ctx, theme, {
        x: 65, y: 65, r: 30,
        value: player.health,
        label: 'HP DIAL',
        tickStep: 0.25 * Math.PI,
        wobble: wobble * 0.01,
        needleLen: 24,
        scratches: true
    });

    drawAnalogDial(ctx, theme, {
        x: 735, y: 65, r: 30,
        value: player.battery,
        label: 'BATT',
        tickStep: 0.3 * Math.PI,
        wobble: wobble * 0.015,
        needleLen: 26,
        endLabels: ['E', 'F']
    });

    drawAmmoCounter(ctx, theme);
    if (cameraVisionActive) drawRecOverlay(ctx, elapsedCameraTime);
}

function drawAnalogDial(ctx, theme, opts) {
    const { x, y, r, value, label, tickStep, wobble, needleLen, scratches, endLabels } = opts;
    const startA = 0.75 * Math.PI;
    const endA = 2.25 * Math.PI;

    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = theme.accent;
    ctx.fillStyle = theme.accent;
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(0, 0, r, startA, endA);
    ctx.stroke();

    for (let a = startA; a <= endA + 0.001; a += tickStep) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
    }

    if (endLabels) {
        ctx.font = '9px "Share Tech Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(endLabels[0], Math.cos(startA) * (r - 8), Math.sin(startA) * (r - 8));
        ctx.fillText(endLabels[1], Math.cos(endA) * (r - 8), Math.sin(endA) * (r - 8));
    }

    const pct = Math.max(0, Math.min(100, value));
    const angle = startA + (pct / 100) * 1.5 * Math.PI + wobble;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * needleLen, Math.sin(angle) * needleLen);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    if (scratches) {
        ctx.strokeStyle = theme.accentMuted;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-18, -12); ctx.lineTo(-12, -18);
        ctx.moveTo(15, 10); ctx.lineTo(10, 18);
        ctx.stroke();
    }

    ctx.font = '10px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, 0, r + 12);
    ctx.restore();
}

function drawAmmoCounter(ctx, theme) {
    const ax = 720, ay = 525, boxW = 20, boxH = 30;
    const digits = [0, 0, 5];

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(ax, ay, boxW * 3 + 10, boxH + 8);
    ctx.fillRect(ax, ay, boxW * 3 + 10, boxH + 8);

    ctx.lineWidth = 1;
    ctx.font = 'bold 20px "Share Tech Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < 3; i++) {
        const rx = ax + 5 + i * boxW;
        const ry = ay + 4;
        ctx.fillStyle = '#050505';
        ctx.fillRect(rx, ry, boxW - 2, boxH);
        ctx.strokeStyle = theme.accentMuted;
        ctx.strokeRect(rx, ry, boxW - 2, boxH);

        ctx.fillStyle = theme.accent;
        ctx.fillText(String(digits[i]), rx + (boxW - 2) / 2, ry + boxH / 2 + (i === 2 ? 1 : -1));

        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.moveTo(rx, ry + boxH / 2);
        ctx.lineTo(rx + boxW - 2, ry + boxH / 2);
        ctx.stroke();
    }

    ctx.fillStyle = theme.accent;
    ctx.font = '10px "Share Tech Mono", monospace';
    ctx.fillText('AMMO', ax + 35, ay + boxH + 20);
    ctx.restore();
}

function drawRecOverlay(ctx, elapsedMs) {
    const totalSec = Math.floor(elapsedMs / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const timeStr = `${pad(Math.floor(totalSec / 3600))}:${pad(Math.floor((totalSec % 3600) / 60))}:${pad(totalSec % 60)}`;
    const showDot = Math.floor(Date.now() / 500) % 2 === 0;

    ctx.fillStyle = '#a9c79a';
    ctx.font = '24px "VT323", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`REC ${showDot ? '●' : ' '} ${timeStr}`, 115, 60);

    ctx.font = '14px "Share Tech Mono", monospace';
    ctx.fillText('STBY', 115, 80);
    ctx.fillText('16:9 LOBBY_001', 115, 96);
}
