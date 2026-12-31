/**
 * Paper figures that stroll left and right across a stage (reusable ES module).
 * One transform per figure and step, no timers: the page calls step() from its frame loop.
 * walker = { id, node, x, y, s, speed, dir, turnAt }
 * turnAt = distance from the edge where the figure turns round, so it never leaves the stage.
 */
export function createStageWalkers({ width, margin = 60 }) {
  let walkers = [];
  let before = [];
  const place = (w) => w.node.setAttribute('transform', `translate(${w.x.toFixed(1)} ${w.y}) scale(${w.dir * w.s} ${w.s})`);

  return {
    /** Starts a new cast. Somebody who comes back keeps walking from where they were. */
    begin() {
      before = walkers;
      walkers = [];
    },
    add(id, node, props) {
      const old = before.find((w) => w.id === id);
      const walker = { id, node, ...props, ...(old ? { x: old.x, dir: old.dir } : {}) };
      walkers.push(walker);
      place(walker);
    },
    /** Nodes from far to near, ready to append. */
    nodes: () => [...walkers].sort((a, b) => a.y - b.y).map((w) => w.node),
    step(dtMs) {
      for (const w of walkers) {
        w.x += (w.dir * w.speed * dtMs) / 1000;
        if (w.turnAt && (w.dir > 0 ? w.x > width - w.turnAt : w.x < w.turnAt)) w.dir = -w.dir;
        else if (w.x > width + margin) w.x = -margin;
        else if (w.x < -margin) w.x = width + margin;
        place(w);
      }
    },
    clear() {
      walkers = [];
      before = [];
    },
  };
}
