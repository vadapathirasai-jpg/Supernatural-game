# Case File 001: Haunted Cinema

A 2D top-down found-footage horror game built with vanilla JavaScript and HTML5 Canvas, structured to showcase game algorithms stage by stage.

## Stage 1

Stage 1 refactors the single-room prototype into ES modules and replaces the open room with a `20x15` tile-grid map (`800x600` px at `40px` tiles) featuring connected rooms, corridors, doors, pillars, and circle-vs-tile wall collision.

### Project Structure

```text
index.html
style.css
src/
  main.js              # Game loop, input wiring, and vision-mode timing
  config.js            # Constants (TILE_SIZE, MAP_W, MAP_H, speeds, palettes)
  map/
    tilemap.js         # TileMap class & circle-vs-tile collision
    level1.js          # Hand-authored 20x15 cinema layout
  entities/
    player.js          # Player state and WASD + mouse-aim movement
    ghost.js           # Watcher ghost (straight-line chase + wall collision)
  render/
    renderer.js        # Tilemap, doors, player, and ghost drawing
    lighting.js        # Flashlight/lamp mask and CRT grain/scanline/vignette
    hud.js             # Analog HP/BATT dials, ammo counter, and REC overlay
```

### How Tile Collision Works

Both the player and the ghost are modeled as circles (`radius`) moving through a grid of `40x40` px tiles (`TileMap.moveAndCollide`):

1. **Sub-stepping**: Large displacements are split into steps smaller than half a tile so entities cannot tunnel through walls.
2. **Axis-separated resolution**: Movement is applied and resolved on the **X axis first**, then on the **Y axis**.
   - After moving along an axis, only the tiles overlapping the circle's bounding box are checked.
   - For each solid (`#`) tile, the closest point on the tile rectangle to the circle center is compared against `radius`.
   - If overlapping, the circle is pushed back just outside the tile along the active movement axis (with a `0.001` px margin) and that axis's velocity is zeroed.
3. **Smooth wall sliding**: Because X and Y are resolved independently, pressing diagonally into a wall stops movement into the wall while letting the entity slide freely along the other axis.

## Stage 2

Stage 2 adds a binary min-heap priority queue (`src/algorithms/heap.js`), A* grid pathfinding (`src/algorithms/astar.js`), Jest unit tests (`tests/`), and updates the Watcher ghost to navigate around walls toward the player.

### How A* Works

For each tile, A* tracks $f(n) = g(n) + h(n)$:
- **$g(n)$**: exact movement cost from the start tile to $n$.
- **$h(n)$**: admissible heuristic estimate from $n$ to the goal tile.

At each step, A* pops the tile with the lowest $f(n)$ from the `MinHeap` open set, marks it in the closed set, and relaxes its walkable neighbors. When the goal tile is popped, `cameFrom` is walked backward to reconstruct the optimal path. The ghost only recomputes this path when the player moves to a different tile or when the ghost reaches the end of its current path.

### Heuristic Choice

- **4-directional movement (default)**: **Manhattan distance** ($|x_1 - x_2| + |y_1 - y_2|$), which is exact on a 4-way grid with unit step cost.
- **8-directional movement (`allowDiagonal: true`)**: **Octile distance**, which accounts for $\sqrt{2}$ diagonal steps while preventing corner-cutting through wall tiles.

### Complexity

- **`MinHeap`**: `push` and `pop` run in $O(\log N)$ time; `peek` is $O(1)$.
- **A\***: With $V$ walkable tiles and $E \le 8V$ edges, worst-case time is $O(V \log V)$ and space is $O(V)$ for the open set, closed set, `gScore`, and `cameFrom` maps.

