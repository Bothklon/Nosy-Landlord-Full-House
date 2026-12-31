/**
 * Cuts one drawing into the two doors of a loading gate (reusable ES module).
 * Both halves show the same picture, so they meet at the seam and part when the gate opens.
 */
import { el } from './scene-kit.js';

export function splitPicture(draw, { width = 390, height = 844 } = {}) {
  const half = (isLeft) => {
    const svg = el('svg', {
      class: 'loading-gate-art',
      viewBox: `${isLeft ? 0 : width / 2} 0 ${width / 2} ${height}`,
      preserveAspectRatio: `${isLeft ? 'xMaxYMax' : 'xMinYMax'} meet`,
      'aria-hidden': 'true',
    });
    svg.append(...draw());
    return svg;
  };
  return { left: half(true), right: half(false) };
}
