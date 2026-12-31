/**
 * Paper-cut loading gate (reusable ES module): two paper doors, a sign, a tip and a real
 * progress bar. The doors slide apart when the place behind them is ready.
 * Optional art = { left, right, rider, motion }: a picture for each door and a small figure that
 * rides along the bar. motion 'curtain' gathers the doors to the sides like cloth. When the doors carry the place name themselves, the title plate stays hidden.
 * Styles: .loading-gate in the game stylesheet. No timers keep running after close.
 */
function make(tag, className, text = null) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export function createLoadingGate(host, { title, tip, art = null, minMs = 450, openMs = art ? 620 : 380 }) {
  const startedAt = Date.now();
  const node = make('div', 'loading-gate');
  node.setAttribute('role', 'status');
  if (art) node.classList.add('has-art');
  if (art?.motion === 'curtain') node.classList.add('is-curtain');
  const card = make('div', 'loading-gate-card');
  const tipEl = make('p', 'loading-gate-tip', tip);
  const track = make('div', 'loading-gate-track');
  const fill = make('div', 'loading-gate-fill');
  track.appendChild(fill);
  const ride = make('div', 'loading-gate-ride');
  if (art?.rider) ride.appendChild(art.rider);
  card.append(make('div', 'loading-gate-title', title), tipEl, ...(art?.rider ? [ride] : []), track);
  const left = make('div', 'loading-gate-door is-left');
  const right = make('div', 'loading-gate-door is-right');
  if (art) {
    left.appendChild(art.left);
    right.appendChild(art.right);
  }
  node.append(left, right, card);
  host.appendChild(node);

  return {
    setProgress(ratio) {
      const r = Math.max(0, Math.min(1, ratio));
      fill.style.transform = `scaleX(${r.toFixed(3)})`;
      ride.style.transform = `translateX(${(r * 100).toFixed(1)}%)`;
    },
    async open() {
      // Long enough to read the sign, so a fast phone does not just flash
      await wait(Math.max(0, minMs - (Date.now() - startedAt)));
      node.classList.add('is-open');
      await wait(openMs);
      node.remove();
    },
    /** buttons = [{ label, act }]; the game handles the clicks through data-act. */
    fail(message, buttons) {
      tipEl.textContent = message;
      track.remove();
      ride.remove();
      const row = make('div', 'loading-gate-actions');
      for (const [index, { label, act }] of buttons.entries()) {
        const btn = make('button', index ? 'btn-neutral' : 'btn-sage', label);
        btn.type = 'button';
        btn.dataset.act = act;
        row.appendChild(btn);
      }
      card.appendChild(row);
    },
    remove: () => node.remove(),
  };
}
