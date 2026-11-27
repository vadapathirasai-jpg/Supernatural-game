// A* grid pathfinding using a MinHeap priority queue.
import { MinHeap } from './heap.js';

const DIRS_4 = [
    { dc: 1, dr: 0, cost: 1 },
    { dc: -1, dr: 0, cost: 1 },
    { dc: 0, dr: 1, cost: 1 },
    { dc: 0, dr: -1, cost: 1 }
];

const DIRS_8 = [
    ...DIRS_4,
    { dc: 1, dr: 1, cost: Math.SQRT2 },
    { dc: 1, dr: -1, cost: Math.SQRT2 },
    { dc: -1, dr: 1, cost: Math.SQRT2 },
    { dc: -1, dr: -1, cost: Math.SQRT2 }
];

export const manhattan = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);

export const octile = (a, b) => {
    const dx = Math.abs(a.col - b.col);
    const dy = Math.abs(a.row - b.row);
    return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
};

const keyOf = (t) => `${t.col},${t.row}`;

function reconstructPath(cameFrom, current) {
    const path = [];
    let cur = current;
    while (cur) {
        path.push({ col: cur.col, row: cur.row });
        cur = cameFrom.get(keyOf(cur));
    }
    return path.reverse();
}

export function findPathWithStats(tileMap, startTile, goalTile, options = {}) {
    const allowDiagonal = options.allowDiagonal ?? false;
    const heuristic = options.heuristic ?? (allowDiagonal ? octile : manhattan);
    const dirs = allowDiagonal ? DIRS_8 : DIRS_4;

    if (!tileMap.isWalkable(startTile.col, startTile.row) ||
        !tileMap.isWalkable(goalTile.col, goalTile.row)) {
        return { path: null, openSet: [], closedSet: [], nodesExpanded: 0 };
    }

    if (startTile.col === goalTile.col && startTile.row === goalTile.row) {
        return {
            path: [{ col: startTile.col, row: startTile.row }],
            openSet: [],
            closedSet: [],
            nodesExpanded: 0
        };
    }

    const openHeap = new MinHeap((a, b) => a.f - b.f);
    const openKeys = new Map();
    const closedSet = new Set();
    const gScore = new Map();
    const cameFrom = new Map();

    const startKey = keyOf(startTile);
    const goalKey = keyOf(goalTile);
    gScore.set(startKey, 0);
    const startNode = { col: startTile.col, row: startTile.row, f: heuristic(startTile, goalTile) };
    openHeap.push(startNode);
    openKeys.set(startKey, startNode);

    let nodesExpanded = 0;

    while (!openHeap.isEmpty) {
        const current = openHeap.pop();
        const curKey = keyOf(current);

        // Lazy deletion: skip stale heap entries already closed with a better score.
        if (closedSet.has(curKey)) continue;
        openKeys.delete(curKey);
        closedSet.add(curKey);
        nodesExpanded++;

        if (curKey === goalKey) {
            return {
                path: reconstructPath(cameFrom, current),
                openSet: Array.from(openKeys.values(), ({ col, row }) => ({ col, row })),
                closedSet: Array.from(closedSet, (k) => {
                    const [col, row] = k.split(',').map(Number);
                    return { col, row };
                }),
                nodesExpanded
            };
        }

        const curG = gScore.get(curKey);
        for (const { dc, dr, cost } of dirs) {
            const nc = current.col + dc;
            const nr = current.row + dr;
            if (!tileMap.isWalkable(nc, nr)) continue;

            // Forbid diagonal corner-cutting if either adjacent cardinal tile is blocked.
            if (dc !== 0 && dr !== 0) {
                if (!tileMap.isWalkable(current.col + dc, current.row) ||
                    !tileMap.isWalkable(current.col, current.row + dr)) {
                    continue;
                }
            }

            const nKey = `${nc},${nr}`;
            if (closedSet.has(nKey)) continue;

            const tentativeG = curG + cost;
            if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
                cameFrom.set(nKey, current);
                gScore.set(nKey, tentativeG);
                const f = tentativeG + heuristic({ col: nc, row: nr }, goalTile);
                const nextNode = { col: nc, row: nr, f };
                openHeap.push(nextNode);
                openKeys.set(nKey, nextNode);
            }
        }
    }

    return {
        path: null,
        openSet: [],
        closedSet: Array.from(closedSet, (k) => {
            const [col, row] = k.split(',').map(Number);
            return { col, row };
        }),
        nodesExpanded
    };
}

export function findPath(tileMap, startTile, goalTile, options = {}) {
    return findPathWithStats(tileMap, startTile, goalTile, options).path;
}
