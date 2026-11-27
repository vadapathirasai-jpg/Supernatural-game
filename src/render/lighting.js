// Offscreen lighting mask (flashlight + static lamp) and CRT post-processing.
import { PLAYER_CONFIG } from '../config.js';

export function createLighting(width, height) {
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = width;
    maskCanvas.height = height;
    const maskCtx = maskCanvas.getContext('2d');

    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = 128;
    noiseCanvas.height = 128;
    const noiseCtx = noiseCanvas.getContext('2d');

    const imgData = noiseCtx.createImageData(128, 128);
    for (let i = 0; i < imgData.data.length; i += 4) {
        const val = Math.floor(Math.random() * 255);
        imgData.data[i] = val;
        imgData.data[i + 1] = val;
        imgData.data[i + 2] = val;
        imgData.data[i + 3] = 22;
    }
    noiseCtx.putImageData(imgData, 0, 0);

    return { maskCanvas, maskCtx, noiseCanvas };
}

export function applyLightingMask(ctx, lighting, theme, player, lampPos) {
    const { maskCanvas, maskCtx } = lighting;
    const { flashRange, flashSpread, lampRadius } = PLAYER_CONFIG;

    maskCtx.fillStyle = theme.maskBg;
    maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

    // Punch out lit areas so underlying world shows through.
    maskCtx.globalCompositeOperation = 'destination-out';
    maskCtx.fillStyle = '#ffffff';

    maskCtx.beginPath();
    maskCtx.arc(lampPos.x, lampPos.y, lampRadius, 0, Math.PI * 2);
    maskCtx.fill();

    maskCtx.beginPath();
    maskCtx.moveTo(player.x, player.y);
    maskCtx.arc(player.x, player.y, flashRange, player.angle - flashSpread, player.angle + flashSpread);
    maskCtx.closePath();
    maskCtx.fill();

    maskCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(maskCanvas, 0, 0);

    // Screen-blend warm amber or green-grey tint inside lit regions.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = theme.lightTint;

    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.arc(player.x, player.y, flashRange, player.angle - flashSpread, player.angle + flashSpread);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(lampPos.x, lampPos.y, lampRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export function applyPostProcessEffects(ctx, lighting, cameraVisionActive) {
    const { width, height } = ctx.canvas;
    const grainX = Math.floor(Math.random() * 128);
    const grainY = Math.floor(Math.random() * 128);

    ctx.save();
    ctx.globalAlpha = cameraVisionActive ? 0.16 : 0.08;
    ctx.translate(-grainX, -grainY);
    ctx.fillStyle = ctx.createPattern(lighting.noiseCanvas, 'repeat');
    ctx.fillRect(grainX, grainY, width + 128, height + 128);
    ctx.restore();

    ctx.save();
    if (cameraVisionActive) {
        ctx.strokeStyle = 'rgba(169, 199, 154, 0.07)';
        ctx.lineWidth = 1;
        for (let y = 0; y < height; y += 4) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
        if (Math.random() < 0.06) {
            ctx.fillStyle = 'rgba(169, 199, 154, 0.12)';
            ctx.fillRect(0, Math.random() * height, width, Math.random() * 12 + 2);
        }
        const vign = ctx.createRadialGradient(width / 2, height / 2, 200, width / 2, height / 2, 450);
        vign.addColorStop(0, 'rgba(22, 29, 22, 0)');
        vign.addColorStop(1, 'rgba(22, 29, 22, 0.6)');
        ctx.fillStyle = vign;
    } else {
        const vign = ctx.createRadialGradient(width / 2, height / 2, 180, width / 2, height / 2, 440);
        vign.addColorStop(0, 'rgba(13, 9, 6, 0)');
        vign.addColorStop(1, 'rgba(13, 9, 6, 0.85)');
        ctx.fillStyle = vign;
    }
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
}
