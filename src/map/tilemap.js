// Tile-grid map representation and circle-vs-tile collision resolution.
import { TILE_SIZE } from '../config.js';

export class TileMap {
    constructor(rows, tileSize = TILE_SIZE) {
        this.rows = rows;
        this.tileSize = tileSize;
        this.height = rows.length;
        this.width = rows[0].length;
        this.playerStart = { x: tileSize * 1.5, y: tileSize * 1.5 };
        this.ghostSpawn = { x: tileSize * 1.5, y: tileSize * 1.5 };

        for (let r = 0; r < this.height; r++) {
            for (let c = 0; c < this.width; c++) {
                const ch = this.rows[r][c];
                if (ch === 'P') this.playerStart = this.tileToWorld(c, r);
                if (ch === 'G') this.ghostSpawn = this.tileToWorld(c, r);
            }
        }
    }

    inBounds(col, row) {
        return col >= 0 && col < this.width && row >= 0 && row < this.height;
    }

    getTile(col, row) {
        if (!this.inBounds(col, row)) return '#';
        return this.rows[row][col];
    }

    isWall(col, row) {
        // Out-of-bounds acts as a solid wall so entities cannot leave the map.
        return !this.inBounds(col, row) || this.rows[row][col] === '#';
    }

    isWalkable(col, row) {
        return !this.isWall(col, row);
    }

    worldToTile(x, y) {
        return {
            col: Math.floor(x / this.tileSize),
            row: Math.floor(y / this.tileSize)
        };
    }

    tileToWorld(col, row) {
        return {
            x: (col + 0.5) * this.tileSize,
            y: (row + 0.5) * this.tileSize
        };
    }

    // Move a circular entity by (dx, dy), resolving X then Y so it slides along walls.
    moveAndCollide(entity, dx, dy) {
        // Sub-step if displacement is large to prevent tunneling through thin walls.
        const maxStep = this.tileSize * 0.4;
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / maxStep));
        const stepX = dx / steps;
        const stepY = dy / steps;

        for (let s = 0; s < steps; s++) {
            if (stepX !== 0) {
                entity.x += stepX;
                if (this._resolveAxis(entity, 'x', stepX)) entity.vx = 0;
            }
            if (stepY !== 0) {
                entity.y += stepY;
                if (this._resolveAxis(entity, 'y', stepY)) entity.vy = 0;
            }
        }
    }

    _resolveAxis(entity, axis, dir) {
        const r = entity.radius;
        const ts = this.tileSize;
        const minCol = Math.floor((entity.x - r) / ts);
        const maxCol = Math.floor((entity.x + r) / ts);
        const minRow = Math.floor((entity.y - r) / ts);
        const maxRow = Math.floor((entity.y + r) / ts);
        let hit = false;

        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                if (!this.isWall(col, row)) continue;

                const left = col * ts;
                const right = left + ts;
                const top = row * ts;
                const bottom = top + ts;

                // Closest point on the tile rectangle to the circle center.
                const cx = Math.max(left, Math.min(entity.x, right));
                const cy = Math.max(top, Math.min(entity.y, bottom));
                const distX = entity.x - cx;
                const distY = entity.y - cy;

                if (distX * distX + distY * distY >= r * r) continue;

                hit = true;
                // Push out along the active movement axis; 0.001px margin avoids re-triggering on the next axis.
                if (axis === 'x') {
                    const offset = Math.sqrt(Math.max(0, r * r - distY * distY)) + 0.001;
                    entity.x = dir > 0 ? left - offset : right + offset;
                } else {
                    const offset = Math.sqrt(Math.max(0, r * r - distX * distX)) + 0.001;
                    entity.y = dir > 0 ? top - offset : bottom + offset;
                }
            }
        }
        return hit;
    }
}
