/**
 * Paper diorama stage (reusable ES module).
 * A scene is a list of parts drawn back to front. Each part has a key: when the key stays
 * the same the part is left alone, so one small change never redraws the whole picture.
 * Parts are built one by one, which gives a loading screen real progress to show.
 *
 * part = { id, key(ctx) -> string, draw(ctx) -> Node | Node[] }
 */
const nextTurn = () => new Promise((done) => setTimeout(done, 0));

export function createDiorama({ root, parts, makeGroup }) {
  const slots = parts.map((part) => ({ part, node: makeGroup(part.id), key: null }));
  let alive = true;

  function paint(slot, ctx) {
    const key = String(slot.part.key(ctx));
    if (key === slot.key) return false;
    slot.node.replaceChildren(...[slot.part.draw(ctx)].flat().filter(Boolean));
    slot.key = key;
    return true;
  }

  return {
    /** Returns false when the scene was destroyed while it was still being built. */
    async build(ctx, onProgress = () => {}) {
      for (let i = 0; i < slots.length; i += 1) {
        paint(slots[i], ctx);
        root.appendChild(slots[i].node);
        onProgress((i + 1) / slots.length);
        await nextTurn();
        if (!alive) return false;
      }
      return true;
    },
    /** Redraws only the parts whose key changed and returns their ids. */
    update(ctx) {
      return alive ? slots.filter((slot) => paint(slot, ctx)).map((slot) => slot.part.id) : [];
    },
    destroy() {
      alive = false;
      for (const slot of slots) slot.node.remove();
      slots.length = 0;
    },
  };
}
