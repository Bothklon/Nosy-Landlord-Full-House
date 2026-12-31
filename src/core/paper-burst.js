/** Short burst of paper confetti at a point of an SVG stage (reusable ES module). Removes itself. */
import { el, f, R, SHADOWBOX_PALETTE as P } from './scene-kit.js';

const COLORS = [P.coral, P.mustard, P.tealSoft, P.creamCore, P.leafLight];

export function burstPaper(svg, x, y, { count = 22, colors = COLORS } = {}) {
  if (typeof svg.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, 'pointer-events': 'none' });
  for (let i = 0; i < count; i += 1) {
    const bit = f(R(-4.5, -5.5, 9, 11), colors[i % colors.length]);
    const a = (i * Math.PI * 2) / count;
    const far = 60 + ((i * 29) % 56);
    const dx = Math.round(Math.cos(a) * far);
    const dy = Math.round(Math.sin(a) * far * 0.7 - 30);
    bit.animate([
      { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${i * 40}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${Math.round(dx * 1.2)}px, ${dy + 70}px) rotate(${i * 80}deg)`, opacity: 0 },
    ], { duration: 1100 + (i % 4) * 90, easing: 'ease-out', fill: 'both' });
    layer.appendChild(bit);
  }
  svg.appendChild(layer);
  setTimeout(() => layer.remove(), 1500);
}
