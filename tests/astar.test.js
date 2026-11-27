import { findPath, findPathWithStats } from '../src/algorithms/astar.js';
import { TileMap } from '../src/map/tilemap.js';
import { LEVEL_1 } from '../src/map/level1.js';

function bfsLength(tileMap, start, goal) {
    const queue = [{ ...start, dist: 1 }];
    const visited = new Set([`${start.col},${start.row}`]);
    while (queue.length > 0) {
        const cur = queue.shift();
        if (cur.col === goal.col && cur.row === goal.row) return cur.dist;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nc = cur.col + dc;
            const nr = cur.row + dr;
            const key = `${nc},${nr}`;
            if (tileMap.isWalkable(nc, nr) && !visited.has(key)) {
                visited.add(key);
                queue.push({ col: nc, row: nr, dist: cur.dist + 1 });
            }
        }
    }
    return null;
}

describe('A* pathfinding', () => {
    const openMap = new TileMap([
        '.......',
        '..###..',
        '....#..',
        '..###..',
        '.......'
    ]);

    test('finds straight-line path on open row', () => {
        const path = findPath(openMap, { col: 0, row: 0 }, { col: 4, row: 0 });
        expect(path).toHaveLength(5);
        expect(path[0]).toEqual({ col: 0, row: 0 });
        expect(path[path.length - 1]).toEqual({ col: 4, row: 0 });
    });

    test('navigates around a wall and matches BFS optimal length', () => {
        const start = { col: 1, row: 2 };
        const goal = { col: 5, row: 2 };
        const path = findPath(openMap, start, goal);
        expect(path).not.toBeNull();
        expect(path).toHaveLength(bfsLength(openMap, start, goal));
    });

    test('returns null when no path exists', () => {
        const walled = new TileMap([
            '###',
            '#.#',
            '###',
            '#.#',
            '###'
        ]);
        expect(findPath(walled, { col: 1, row: 1 }, { col: 1, row: 3 })).toBeNull();
    });

    test('handles start == goal and wall endpoints', () => {
        expect(findPath(openMap, { col: 0, row: 0 }, { col: 0, row: 0 })).toEqual([{ col: 0, row: 0 }]);
        expect(findPath(openMap, { col: 0, row: 0 }, { col: 2, row: 1 })).toBeNull();
        expect(findPath(openMap, { col: 2, row: 1 }, { col: 0, row: 0 })).toBeNull();
    });

    test('finds optimal path on LEVEL_1 from Player start to Ghost start', () => {
        const level1 = new TileMap(LEVEL_1);
        const start = level1.worldToTile(level1.playerStart.x, level1.playerStart.y);
        const goal = level1.worldToTile(level1.ghostSpawn.x, level1.ghostSpawn.y);
        const result = findPathWithStats(level1, start, goal);

        expect(result.path).not.toBeNull();
        expect(result.path[0]).toEqual(start);
        expect(result.path[result.path.length - 1]).toEqual(goal);
        expect(result.path).toHaveLength(bfsLength(level1, start, goal));
        expect(result.nodesExpanded).toBeGreaterThan(0);
    });
});
