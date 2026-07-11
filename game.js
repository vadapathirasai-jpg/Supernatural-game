// Case File 001: Haunted Cinema - Core Game Script
// A 2D top-down retro found-footage horror game.

(function () {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    // Create offscreen canvases for lighting mask and noise texture
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = canvas.width;
    maskCanvas.height = canvas.height;
    const maskCtx = maskCanvas.getContext('2d');

    const noiseCanvas = document.createElement('canvas');
    const noiseCtx = noiseCanvas.getContext('2d');

    // Color Palettes
    const Palette = {
        // Normal Vision (Amber/Charcoal)
        normal: {
            bg: '#0d0906',         // Near-black shadow background under light
            maskBg: '#000000',     // True black outside the light radius
            lightTint: 'rgba(232, 181, 98, 0.22)', // Dusty brown/amber light tint
            gridColor: '#1a140f',
            floorDetail: '#241b14',
            accent: '#e8b562',     // Bright dusty amber for HUD/Lines
            accentMuted: 'rgba(232, 181, 98, 0.4)',
            player: '#524332',     // Dark brown jacket
            wall: '#3b2f23',       // Wooden walls
            booth: '#241b12'
        },
        // Camera Vision (Desaturated Green-Grey VHS)
        camera: {
            bg: '#161d16',         // Night vision dark green-grey background (visible in dark)
            maskBg: '#161d16',     // Solid dark green-grey background for unlit camera view
            lightTint: 'rgba(169, 199, 154, 0.28)', // Glowing green-grey tint
            gridColor: '#202a20',
            floorDetail: '#2b382b',
            accent: '#a9c79a',     // Active green-grey HUD/Lines
            accentMuted: 'rgba(169, 199, 154, 0.3)',
            player: '#3e4f3c',
            wall: '#2e3a2b',
            booth: '#1d261b'
        }
    };

    // Game State
    let rightClickHeld = false;
    let cameraVisionActive = false;
    let gameStartTime = Date.now();
    let elapsedCameraTime = 0; // ms accumulated in camera vision
    let lastTime = Date.now();

    const keys = { w: false, a: false, s: false, d: false, Shift: false, c: false };
    const mouse = { x: 400, y: 300 };

    const player = {
        x: 400,
        y: 480,
        vx: 0,
        vy: 0,
        radius: 14,
        speed: 2.2,
        friction: 0.82,
        angle: -Math.PI / 2, // looking up
        health: 100,
        battery: 100 // camera battery percentage
    };

    // Ticket booth wall collider (centered)
    const booth = {
        x: 320,
        y: 220,
        w: 160,
        h: 120,
        lampX: 400,
        lampY: 200, // lamp is placed just above the booth
        lampRadius: 140
    };

    // Floor layout walls (inner borders)
    const walls = {
        left: 40,
        right: 760,
        top: 40,
        bottom: 560
    };

    // The Watcher (Ghost)
    const watcher = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        speed: 0.65,
        radius: 16,
        active: false,
        glitchX: 0,
        glitchY: 0,
        wobblePhase: 0,
        spawnCooldown: 120, // frames before next spawn check if inactive
        opacity: 0
    };

    // Pre-generated floor details (cracks/dust)
    const floorDetails = [];
    for (let i = 0; i < 40; i++) {
        floorDetails.push({
            x: Math.random() * (walls.right - walls.left) + walls.left,
            y: Math.random() * (walls.bottom - walls.top) + walls.top,
            size: Math.random() * 2 + 1,
            type: Math.random() < 0.45 ? 'crack' : 'dust',
            length: Math.random() * 12 + 4,
            angle: Math.random() * Math.PI * 2
        });
    }

    // Pre-generated secret symbols (only visible in camera mode)
    const secretSymbols = [
        { x: 180, y: 160, size: 30, text: "IT SEES YOU", symbolType: 'eye' },
        { x: 620, y: 440, size: 25, text: "NO ESCAPE", symbolType: 'cross' }
    ];

    // Initialize film grain
    function createNoiseTexture() {
        noiseCanvas.width = 128;
        noiseCanvas.height = 128;
        const imgData = noiseCtx.createImageData(128, 128);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
            const val = Math.floor(Math.random() * 255);
            data[i] = val;
            data[i + 1] = val;
            data[i + 2] = val;
            data[i + 3] = 22; // very subtle alpha
        }
        noiseCtx.putImageData(imgData, 0, 0);
    }
    createNoiseTexture();

    // Event Listeners
    window.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('mousedown', e => {
        if (e.button === 2) {
            rightClickHeld = true;
        }
    });

    window.addEventListener('mouseup', e => {
        if (e.button === 2) {
            rightClickHeld = false;
        }
    });

    canvas.addEventListener('mousemove', e => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
    });

    window.addEventListener('keydown', e => {
        const key = e.key.toLowerCase();
        if (key === 'w' || key === 'arrowup') keys.w = true;
        if (key === 's' || key === 'arrowdown') keys.s = true;
        if (key === 'a' || key === 'arrowleft') keys.a = true;
        if (key === 'd' || key === 'arrowright') keys.d = true;
        if (e.key === 'Shift') keys.Shift = true;
        if (key === 'c') keys.c = true;
    });

    window.addEventListener('keyup', e => {
        const key = e.key.toLowerCase();
        if (key === 'w' || key === 'arrowup') keys.w = false;
        if (key === 's' || key === 'arrowdown') keys.s = false;
        if (key === 'a' || key === 'arrowleft') keys.a = false;
        if (key === 'd' || key === 'arrowright') keys.d = false;
        if (e.key === 'Shift') keys.Shift = false;
        if (key === 'c') keys.c = false;
    });

    // Helper: spawn Watcher behind player
    function spawnWatcher() {
        // Calculate vector opposite to player's looking direction
        const oppAngle = player.angle + Math.PI + (Math.random() - 0.5) * 0.6;
        const dist = 240 + Math.random() * 80;

        watcher.x = player.x + Math.cos(oppAngle) * dist;
        watcher.y = player.y + Math.sin(oppAngle) * dist;

        // Clamp to room walls so it doesn't spawn outside bounds
        watcher.x = Math.max(walls.left + watcher.radius, Math.min(watcher.x, walls.right - watcher.radius));
        watcher.y = Math.max(walls.top + watcher.radius, Math.min(watcher.y, walls.bottom - watcher.radius));

        // Prevent spawning directly inside ticket booth
        const buffer = 20;
        if (watcher.x > booth.x - buffer && watcher.x < booth.x + booth.w + buffer &&
            watcher.y > booth.y - buffer && watcher.y < booth.y + booth.h + buffer) {
            // Shift to safe spot
            watcher.x = walls.left + 50;
            watcher.y = walls.top + 50;
        }

        watcher.active = true;
        watcher.opacity = 0; // Fade in
        watcher.spawnCooldown = 240; // frames cooldown
    }

    // Update Game Logic
    function update(dt) {
        // 1. Determine active vision mode
        const wantsCamera = rightClickHeld || keys.Shift || keys.c;
        if (wantsCamera && player.battery > 0) {
            cameraVisionActive = true;
            // Battery drains
            player.battery = Math.max(0, player.battery - dt * 4.5); // drains in ~22 seconds
            elapsedCameraTime += dt * 1000;
        } else {
            cameraVisionActive = false;
            // Battery recharges slowly
            player.battery = Math.min(100, player.battery + dt * 3.5); // recharges in ~28 seconds
        }

        // 2. Player Movement
        let dx = 0;
        let dy = 0;
        if (keys.w) dy -= 1;
        if (keys.s) dy += 1;
        if (keys.a) dx -= 1;
        if (keys.d) dx += 1;

        if (dx !== 0 && dy !== 0) {
            const len = Math.hypot(dx, dy);
            dx /= len;
            dy /= len;
        }

        player.vx += dx * player.speed * 0.22;
        player.vy += dy * player.speed * 0.22;

        player.vx *= player.friction;
        player.vy *= player.friction;

        player.x += player.vx;
        player.y += player.vy;

        // 3. Aim Angle (points to mouse)
        player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

        // 4. Wall Collisions
        if (player.x < walls.left + player.radius) {
            player.x = walls.left + player.radius;
            player.vx = 0;
        }
        if (player.x > walls.right - player.radius) {
            player.x = walls.right - player.radius;
            player.vx = 0;
        }
        if (player.y < walls.top + player.radius) {
            player.y = walls.top + player.radius;
            player.vy = 0;
        }
        if (player.y > walls.bottom - player.radius) {
            player.y = walls.bottom - player.radius;
            player.vy = 0;
        }

        // 5. Ticket Booth Collision
        const pxClosest = Math.max(booth.x, Math.min(player.x, booth.x + booth.w));
        const pyClosest = Math.max(booth.y, Math.min(player.y, booth.y + booth.h));
        const distToBooth = Math.hypot(player.x - pxClosest, player.y - pyClosest);

        if (distToBooth < player.radius) {
            const angle = Math.atan2(player.y - pyClosest, player.x - pxClosest);
            const pushDist = player.radius - distToBooth;
            if (distToBooth === 0) {
                player.y += player.radius;
            } else {
                player.x += Math.cos(angle) * pushDist;
                player.y += Math.sin(angle) * pushDist;
            }
            player.vx *= 0.4;
            player.vy *= 0.4;
        }

        // 6. Watcher Ghost Logic
        if (watcher.active) {
            const wdx = player.x - watcher.x;
            const wdy = player.y - watcher.y;
            const wdist = Math.hypot(wdx, wdy);

            // Stalk the player: slow down when very close to build suspense
            if (wdist > 8) {
                const currentSpeed = wdist < 55 ? watcher.speed * 0.15 : watcher.speed;
                watcher.x += (wdx / wdist) * currentSpeed;
                watcher.y += (wdy / wdist) * currentSpeed;
            }

            // Ghost visual wobble
            watcher.wobblePhase += dt * 3;
            if (Math.random() < 0.15) {
                watcher.glitchX = (Math.random() - 0.5) * 6;
                watcher.glitchY = (Math.random() - 0.5) * 4;
            } else {
                watcher.glitchX *= 0.6;
                watcher.glitchY *= 0.6;
            }

            // Fade in smoothly when active
            watcher.opacity = Math.min(1.0, watcher.opacity + dt * 1.5);

            // Occasional ghost repositioning if user is playing normal mode for a long time
            // so that when they turn on the camera, they get surprised
            if (!cameraVisionActive && Math.random() < 0.001) {
                spawnWatcher();
            }
        } else {
            // Check for spawning
            watcher.spawnCooldown--;
            if (watcher.spawnCooldown <= 0) {
                spawnWatcher();
            }
        }
    }

    // Draw Floor Tiles & Environment Detail
    function drawEnvironment(theme) {
        // Floor base color
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw tile grid lines
        ctx.strokeStyle = theme.gridColor;
        ctx.lineWidth = 1;
        const tileSize = 50;
        
        // Render lobby floor grid inside inner walls
        for (let x = walls.left; x < walls.right; x += tileSize) {
            for (let y = walls.top; y < walls.bottom; y += tileSize) {
                ctx.strokeRect(x, y, tileSize, tileSize);
            }
        }

        // Draw pre-generated dust & cracks
        ctx.strokeStyle = theme.floorDetail;
        ctx.fillStyle = theme.floorDetail;
        floorDetails.forEach(detail => {
            if (detail.type === 'crack') {
                ctx.beginPath();
                ctx.moveTo(detail.x, detail.y);
                ctx.lineTo(
                    detail.x + Math.cos(detail.angle) * detail.length,
                    detail.y + Math.sin(detail.angle) * detail.length
                );
                ctx.lineWidth = 1.2;
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.arc(detail.x, detail.y, detail.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // Draw Secret Symbols (Camera Vision Only!)
        if (cameraVisionActive) {
            ctx.strokeStyle = 'rgba(169, 199, 154, 0.4)';
            ctx.fillStyle = 'rgba(169, 199, 154, 0.4)';
            ctx.lineWidth = 1.5;
            ctx.font = '13px "Share Tech Mono", monospace';

            secretSymbols.forEach(symbol => {
                ctx.save();
                ctx.translate(symbol.x, symbol.y);
                
                // Drawing occult symbols procedurally
                if (symbol.symbolType === 'eye') {
                    // Draw eye
                    ctx.beginPath();
                    ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(0, 0, 5, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    // Draw standard warning cross
                    ctx.beginPath();
                    ctx.moveTo(-12, -12); ctx.lineTo(12, 12);
                    ctx.moveTo(12, -12); ctx.lineTo(-12, 12);
                    ctx.stroke();
                    ctx.strokeRect(-15, -15, 30, 30);
                }

                // text label
                ctx.textAlign = 'center';
                ctx.fillText(symbol.text, 0, 24);
                ctx.restore();
            });
        }

        // Draw outer walls as a thick, gritty border
        ctx.fillStyle = theme.wall;
        // Top Wall
        ctx.fillRect(0, 0, canvas.width, walls.top);
        // Bottom Wall
        ctx.fillRect(0, walls.bottom, canvas.width, canvas.height - walls.bottom);
        // Left Wall
        ctx.fillRect(0, walls.top, walls.left, walls.bottom - walls.top);
        // Right Wall
        ctx.fillRect(walls.right, walls.top, canvas.width - walls.right, walls.bottom - walls.top);

        // Draw wall accents/lines
        ctx.strokeStyle = theme.accentMuted;
        ctx.lineWidth = 2;
        ctx.strokeRect(walls.left, walls.top, walls.right - walls.left, walls.bottom - walls.top);

        // Draw Ticket Booth (Obstacle)
        ctx.fillStyle = theme.booth;
        ctx.fillRect(booth.x, booth.y, booth.w, booth.h);
        ctx.strokeRect(booth.x, booth.y, booth.w, booth.h);

        // Ticket Counter Window (Front slot facing down)
        ctx.fillStyle = theme.bg;
        ctx.fillRect(booth.x + 35, booth.y + booth.h - 15, booth.w - 70, 10);
        ctx.strokeRect(booth.x + 35, booth.y + booth.h - 15, booth.w - 70, 10);
        
        ctx.fillStyle = theme.accentMuted;
        ctx.font = '10px "Share Tech Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText("TICKETS", booth.x + booth.w / 2, booth.y + booth.h - 22);

        // Stationary Ticket Booth Lamp (Yellow glow point)
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(booth.lampX, booth.lampY, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(booth.lampX, booth.lampY, 10, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Draw Player sprite
    function drawPlayer(theme) {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.angle);

        // Player body circle
        ctx.fillStyle = theme.player;
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Direction indicator (nose/shoulders or hands holding flashlight)
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(player.radius - 2, -6, 3, 0, Math.PI * 2); // left hand
        ctx.arc(player.radius - 2, 6, 3, 0, Math.PI * 2);  // right hand
        ctx.fill();

        ctx.restore();
    }

    // Draw The Watcher Ghost (Camera mode only!)
    function drawWatcher(theme) {
        if (!cameraVisionActive || !watcher.active) return;

        ctx.save();
        // Floating hover motion offset
        const hoverOffsetY = Math.sin(watcher.wobblePhase) * 3;
        
        ctx.translate(
            watcher.x + watcher.glitchX, 
            watcher.y + watcher.glitchY + hoverOffsetY
        );

        ctx.globalAlpha = watcher.opacity * (0.65 + Math.random() * 0.15); // jittery alpha

        // Ghost body silhouette (hooded cloak path)
        ctx.fillStyle = 'rgba(169, 199, 154, 0.45)';
        ctx.strokeStyle = '#a9c79a';
        ctx.lineWidth = 1.5;
        
        ctx.beginPath();
        // Hood
        ctx.arc(0, -10, 10, Math.PI, 0); 
        // Shoulders & robe bottom
        ctx.bezierCurveTo(12, -5, 16, 12, 14, 18);
        ctx.lineTo(-14, 18);
        ctx.bezierCurveTo(-16, 12, -12, -5, -10, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glitchy horizontal slice lines across the body
        if (Math.random() < 0.4) {
            ctx.strokeStyle = '#a9c79a';
            ctx.lineWidth = 1;
            const sliceY = Math.floor(Math.random() * 20) - 10;
            ctx.beginPath();
            ctx.moveTo(-18, sliceY);
            ctx.lineTo(18, sliceY);
            ctx.stroke();
        }

        // Creepy glowing hollow eyes
        ctx.fillStyle = '#a9c79a';
        ctx.beginPath();
        ctx.arc(-4, -8, 2, 0, Math.PI * 2);
        ctx.arc(4, -8, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.globalAlpha = 1.0;
    }

    // Lighting Mask System
    function applyLightingMask(theme) {
        // Clear offscreen mask to black
        maskCtx.fillStyle = theme.maskBg;
        maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

        // Punch out light circles using destination-out
        maskCtx.globalCompositeOperation = 'destination-out';
        
        // 1. Ticket booth static lamp light pool (hard-edged circle)
        maskCtx.fillStyle = '#ffffff';
        maskCtx.beginPath();
        maskCtx.arc(booth.lampX, booth.lampY, booth.lampRadius, 0, Math.PI * 2);
        maskCtx.fill();

        // 2. Player Flashlight cone (hard-edged wedge)
        const flashRange = 280;
        const flashSpread = 0.35; // rad
        maskCtx.beginPath();
        maskCtx.moveTo(player.x, player.y);
        maskCtx.arc(
            player.x,
            player.y,
            flashRange,
            player.angle - flashSpread,
            player.angle + flashSpread
        );
        maskCtx.closePath();
        maskCtx.fill();

        // Restore composite operation
        maskCtx.globalCompositeOperation = 'source-over';

        // Draw lighting mask canvas onto main canvas
        ctx.drawImage(maskCanvas, 0, 0);

        // Draw color tints inside the lit areas on main canvas (screen blend for warm/green lighting glow)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        
        // Draw Flashlight Tint
        ctx.fillStyle = theme.lightTint;
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        ctx.arc(
            player.x,
            player.y,
            flashRange,
            player.angle - flashSpread,
            player.angle + flashSpread
        );
        ctx.closePath();
        ctx.fill();

        // Draw Booth Lamp Tint
        ctx.beginPath();
        ctx.arc(booth.lampX, booth.lampY, booth.lampRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // Draw HUD Displays
    function drawHUD(theme) {
        ctx.strokeStyle = theme.accent;
        ctx.fillStyle = theme.accent;
        ctx.lineWidth = 1.5;
        
        // Needle wobble representing physical noise
        const wobble = (Math.random() - 0.5) * 2.0;

        // 1. WORN HEALTH DIAL (Top-Left)
        const hx = 65, hy = 65, hr = 30;
        ctx.save();
        ctx.translate(hx, hy);
        
        // Outer dial ring
        ctx.beginPath();
        ctx.arc(0, 0, hr, 0.75 * Math.PI, 2.25 * Math.PI);
        ctx.stroke();

        // Dial scale tick marks
        for (let a = 0.75 * Math.PI; a <= 2.25 * Math.PI; a += 0.25 * Math.PI) {
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (hr - 4), Math.sin(a) * (hr - 4));
            ctx.lineTo(Math.cos(a) * hr, Math.sin(a) * hr);
            ctx.stroke();
        }

        // Calculate health angle (0% to 100% -> 0.75*PI to 2.25*PI)
        const healthPct = Math.max(0, Math.min(100, player.health));
        const healthAngle = 0.75 * Math.PI + (healthPct / 100) * 1.5 * Math.PI + (wobble * 0.01);

        // Draw Needle
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(healthAngle) * (hr - 6), Math.sin(healthAngle) * (hr - 6));
        ctx.stroke();

        // Needle cap center pivot
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        // Draw faint decorative rust/scratches on dial
        ctx.strokeStyle = theme.accentMuted;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-18, -12); ctx.lineTo(-12, -18);
        ctx.moveTo(15, 10); ctx.lineTo(10, 18);
        ctx.stroke();

        // Label
        ctx.fillStyle = theme.accent;
        ctx.font = '10px "Share Tech Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText("HP DIAL", 0, hr + 12);
        ctx.restore();


        // 2. ANALOG CAMERA BATTERY GAUGE (Top-Right)
        const bx = 735, by = 65, br = 30;
        ctx.save();
        ctx.translate(bx, by);

        // Battery scale arc
        ctx.beginPath();
        ctx.arc(0, 0, br, 0.75 * Math.PI, 2.25 * Math.PI);
        ctx.stroke();

        // Major markings (E ... F)
        ctx.font = '9px "Share Tech Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("E", Math.cos(0.75 * Math.PI) * (br - 8), Math.sin(0.75 * Math.PI) * (br - 8));
        ctx.fillText("F", Math.cos(2.25 * Math.PI) * (br - 8), Math.sin(2.25 * Math.PI) * (br - 8));

        // Scale ticks
        for (let a = 0.75 * Math.PI; a <= 2.25 * Math.PI; a += 0.3 * Math.PI) {
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (br - 3), Math.sin(a) * (br - 3));
            ctx.lineTo(Math.cos(a) * br, Math.sin(a) * br);
            ctx.stroke();
        }

        // Needle angle based on battery charge (0 to 100 -> 0.75*PI to 2.25*PI)
        const batteryAngle = 0.75 * Math.PI + (player.battery / 100) * 1.5 * Math.PI + (wobble * 0.015);
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(batteryAngle) * (br - 4), Math.sin(batteryAngle) * (br - 4));
        ctx.stroke();

        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '10px "Share Tech Mono", monospace';
        ctx.fillText("BATT", 0, br + 12);
        ctx.restore();


        // 3. MECHANICAL COUNTER AMMO READOUT (Bottom-Right)
        const ax = 720, ay = 525;
        const boxW = 20, boxH = 30;
        ctx.save();
        
        ctx.fillStyle = theme.bg;
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 2;
        
        // Counter casing box
        ctx.strokeRect(ax, ay, boxW * 3 + 10, boxH + 8);
        ctx.fillRect(ax, ay, boxW * 3 + 10, boxH + 8);

        // Draw mechanical rollers [0] [0] [5]
        const digits = [0, 0, 5];
        ctx.lineWidth = 1;
        ctx.font = 'bold 20px "Share Tech Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < 3; i++) {
            const rx = ax + 5 + i * boxW;
            const ry = ay + 4;

            ctx.fillStyle = '#050505'; // hollow dark wheel
            ctx.fillRect(rx, ry, boxW - 2, boxH);
            ctx.strokeStyle = theme.accentMuted;
            ctx.strokeRect(rx, ry, boxW - 2, boxH);

            // Print digit with slight vintage misalignment
            ctx.fillStyle = theme.accent;
            const shiftY = (i === 2) ? 1 : -1; // offset wheels slightly
            ctx.fillText(digits[i].toString(), rx + (boxW - 2) / 2, ry + boxH / 2 + shiftY);

            // Draw shadow dividers
            ctx.strokeStyle = 'rgba(0,0,0,0.6)';
            ctx.beginPath();
            ctx.moveTo(rx, ry + boxH / 2);
            ctx.lineTo(rx + boxW - 2, ry + boxH / 2);
            ctx.stroke();
        }

        ctx.fillStyle = theme.accent;
        ctx.font = '10px "Share Tech Mono", monospace';
        ctx.fillText("AMMO", ax + 35, ay + boxH + 20);
        ctx.restore();


        // 4. CAMERA STATE REC OVERLAY (Top-Left, Camera Vision Only!)
        if (cameraVisionActive) {
            ctx.fillStyle = '#a9c79a';
            ctx.font = '24px "VT323", monospace';
            ctx.textAlign = 'left';

            // Blink ● every 500ms
            const showDot = Math.floor(Date.now() / 500) % 2 === 0;
            const recLabel = `REC ${showDot ? '●' : ' '} ${formatTime(elapsedCameraTime)}`;
            ctx.fillText(recLabel, 115, 60);

            // Screen status tags
            ctx.font = '14px "Share Tech Mono", monospace';
            ctx.fillText("STBY", 115, 80);
            ctx.fillText("16:9 LOBBY_001", 115, 96);
        }
    }

    function formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    }

    // Apply film grain & vignette (on top of everything)
    function applyPostProcessEffects(theme) {
        // 1. Film Grain
        const grainX = Math.floor(Math.random() * 128);
        const grainY = Math.floor(Math.random() * 128);
        
        ctx.save();
        ctx.globalAlpha = cameraVisionActive ? 0.16 : 0.08;
        ctx.translate(-grainX, -grainY);
        
        const pattern = ctx.createPattern(noiseCanvas, 'repeat');
        ctx.fillStyle = pattern;
        ctx.fillRect(grainX, grainY, canvas.width + 128, canvas.height + 128);
        ctx.restore();

        // 2. Camera Scanlines & VHS static tracking glitch (Camera Mode Only)
        if (cameraVisionActive) {
            ctx.save();
            ctx.strokeStyle = 'rgba(169, 199, 154, 0.07)';
            ctx.lineWidth = 1;
            
            // Scanlines
            for (let y = 0; y < canvas.height; y += 4) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(canvas.width, y);
                ctx.stroke();
            }

            // Random horizontal glitch bar
            if (Math.random() < 0.06) {
                const glitchY = Math.random() * canvas.height;
                const glitchH = Math.random() * 12 + 2;
                ctx.fillStyle = 'rgba(169, 199, 154, 0.12)';
                ctx.fillRect(0, glitchY, canvas.width, glitchH);
            }

            // CRT vignette shadow (green-grey)
            const vign = ctx.createRadialGradient(
                canvas.width / 2, canvas.height / 2, 200, 
                canvas.width / 2, canvas.height / 2, 450
            );
            vign.addColorStop(0, 'rgba(22, 29, 22, 0)');
            vign.addColorStop(1, 'rgba(22, 29, 22, 0.6)');
            ctx.fillStyle = vign;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.restore();
        } else {
            // Normal vision vignette shadow (black/charcoal)
            ctx.save();
            const vign = ctx.createRadialGradient(
                canvas.width / 2, canvas.height / 2, 180, 
                canvas.width / 2, canvas.height / 2, 440
            );
            vign.addColorStop(0, 'rgba(13, 9, 6, 0)');
            vign.addColorStop(1, 'rgba(13, 9, 6, 0.85)');
            ctx.fillStyle = vign;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
        }
    }

    // Main Loop
    function loop() {
        const now = Date.now();
        const dt = Math.min(0.1, (now - lastTime) / 1000.0); // cap dt at 100ms
        lastTime = now;

        update(dt);

        const currentTheme = cameraVisionActive ? Palette.camera : Palette.normal;

        // Render steps
        drawEnvironment(currentTheme);
        drawPlayer(currentTheme);
        drawWatcher(currentTheme);
        
        // Apply shadows and lighting cones
        applyLightingMask(currentTheme);
        
        // Overlay HUD & overlays
        drawHUD(currentTheme);
        applyPostProcessEffects(currentTheme);

        requestAnimationFrame(loop);
    }

    // Start Game
    spawnWatcher();
    requestAnimationFrame(loop);
})();
