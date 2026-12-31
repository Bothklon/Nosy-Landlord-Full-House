/**
 * Scene piece cache (reusable ES module, knows nothing about the game).
 * A big paper scene is made of many small pieces (a room, a stair, a counter). When one of
 * them changes, only that piece is drawn again; the rest of the nodes are moved over as they are.
 *
 * It also remembers which pieces are already inside the flat picture (plate) on screen, so a
 * rebuild can keep showing the old picture and draw just the new pieces on top of it:
 * new pieces get the attribute `data-fresh`, the others can be hidden with CSS.
 */
export function createPieceCache() {
  let prev = new Map(); // `${key}@${pos}` -> nodes[]
  let next = new Map();
  let keys = new Set();
  let platedKeys = null;

  const place = (layer, key, nodes) => {
    const isFresh = Boolean(platedKeys) && !platedKeys.has(key);
    keys.add(key);
    for (const n of nodes) {
      if (isFresh) n.setAttribute('data-fresh', '1');
      else if (platedKeys || n.hasAttribute?.('data-fresh')) n.removeAttribute?.('data-fresh');
      layer.appendChild(n);
    }
  };

  const collect = (draw) => {
    const nodes = [];
    draw({ appendChild(n) { nodes.push(n); return n; } });
    return nodes;
  };

  return {
    /** Call before a rebuild. */
    begin() {
      next = new Map();
      keys = new Set();
    },
    /**
     * Adds one piece to a layer, reusing its nodes when nothing about it changed.
     * @param {string} key what the piece looks like, without its height in the world
     * @param {string|number} pos where it stands; a moved piece is drawn again but is not "new"
     */
    piece(layer, key, pos, draw) {
      const id = `${key}@${pos}`;
      const nodes = prev.get(id) || collect(draw);
      next.set(id, nodes);
      place(layer, key, nodes);
      return nodes;
    },
    /** Same as piece() for art that must always be drawn again. */
    drawn(layer, key, draw) {
      place(layer, key, collect(draw));
    },
    /** Call after a rebuild: pieces that are gone are forgotten. */
    end() {
      prev = next;
      return keys;
    },
    /** The picture on screen now contains these pieces (null: there is no picture). */
    setPlated(nextKeys) { platedKeys = nextKeys || null; },
    size: () => prev.size,
  };
}
