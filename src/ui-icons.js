/**
 * Papercraft SVG Icon Kit (Zero-Emoji Discipline, Zero innerHTML, Zero <filter>)
 * All icons are created via document.createElementNS for crisp 2x rendering.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function sEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  return n;
}

const ICON_SHAPES = {
  play: (g) => {
    g.appendChild(sEl('polygon', { points: '6,4 19,12 6,20', fill: 'currentColor' }));
  },
  pause: (g) => {
    g.append(
      sEl('rect', { x: 5, y: 4, width: 4.5, height: 16, rx: 1.5, fill: 'currentColor' }),
      sEl('rect', { x: 14.5, y: 4, width: 4.5, height: 16, rx: 1.5, fill: 'currentColor' })
    );
  },
  heart: (g) => {
    g.appendChild(sEl('path', {
      d: 'M12 20.5 L4.5 13 C2.2 10.6 2.5 6.8 5.2 5.2 C7.3 4 9.9 4.7 12 7 C14.1 4.7 16.7 4 18.8 5.2 C21.5 6.8 21.8 10.6 19.5 13 Z',
      fill: '#D95C66',
    }));
  },
  settings: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 12, r: 8.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-dasharray': '3.4 2.4' }),
      sEl('circle', { cx: 12, cy: 12, r: 4.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 }),
      sEl('circle', { cx: 12, cy: 12, r: 1.6, fill: 'currentColor' })
    );
  },
  summer: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 12, r: 5, fill: '#F2C14E' }),
      sEl('path', {
        d: 'M12 2.5 V5.2 M12 18.8 V21.5 M2.5 12 H5.2 M18.8 12 H21.5 M5.3 5.3 L7.2 7.2 M16.8 16.8 L18.7 18.7 M18.7 5.3 L16.8 7.2 M7.2 16.8 L5.3 18.7',
        stroke: '#F2C14E',
        'stroke-width': 2.1,
        'stroke-linecap': 'round',
      })
    );
  },
  rainy: (g) => {
    g.append(
      sEl('path', { d: 'M6.5 13.5 H17.5 C19.5 13.5 21 12 21 10.2 C21 8.5 19.6 7.1 17.8 7 C17.1 4.8 15 3.4 12.6 3.5 C10.3 3.6 8.4 5.1 7.9 7.2 C5.6 7.4 4 9.1 4 11 C4 12.5 5.1 13.5 6.5 13.5 Z', fill: '#C7EEFF' }),
      sEl('path', { d: 'M8.5 16 L7.2 20 M13 16 L11.7 20 M17.5 16 L16.2 20', stroke: '#7CCCEB', 'stroke-width': 2, 'stroke-linecap': 'round' })
    );
  },
  cool: (g) => {
    g.append(
      sEl('path', { d: 'M12 3 V21 M3 12 H21 M5.6 5.6 L18.4 18.4 M18.4 5.6 L5.6 18.4', stroke: '#D7F3FF', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sEl('circle', { cx: 12, cy: 12, r: 2.6, fill: '#9CDCF6' })
    );
  },
  police: (g) => {
    g.append(
      sEl('path', { d: 'M12 3.3 L20 6.4 V12.6 C20 17.4 16.6 20.8 12 22.4 C7.4 20.8 4 17.4 4 12.6 V6.4 Z', fill: '#14233C', opacity: 0.18 }),
      sEl('path', { d: 'M12 2.5 L20 5.6 V11.8 C20 16.6 16.6 20 12 21.6 C7.4 20 4 16.6 4 11.8 V5.6 Z', fill: '#1D3C52' }),
      sEl('path', { d: 'M12 4.3 L18 6.6 V11.6 C18 15.2 15.4 17.8 12 19.2 C8.6 17.8 6 15.2 6 11.6 V6.6 Z', fill: '#2A727E' }),
      sEl('polygon', { points: '12,6.5 13.4,10 17,10.2 14.2,12.5 15.1,16 12,14 8.9,16 9.8,12.5 7,10.2 10.6,10', fill: '#F2C14E' })
    );
  },
  press: (g) => {
    g.append(
      sEl('rect', { x: 4.5, y: 5.5, width: 17, height: 15, rx: 2.2, fill: '#14233C', opacity: 0.18 }),
      sEl('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 2.2, fill: '#F6EBD4' }),
      sEl('rect', { x: 3.5, y: 4.5, width: 17, height: 13.2, rx: 2, fill: '#FFFDF7' }),
      sEl('rect', { x: 5.8, y: 6.8, width: 6.2, height: 4.6, rx: 0.9, fill: '#D95C66' }),
      sEl('rect', { x: 13.4, y: 7.2, width: 4.8, height: 1.4, rx: 0.7, fill: '#2A727E' }),
      sEl('rect', { x: 13.4, y: 9.8, width: 4.8, height: 1.4, rx: 0.7, fill: '#2A727E' }),
      sEl('rect', { x: 5.8, y: 13.4, width: 12.4, height: 1.4, rx: 0.7, fill: '#1D3C52' }),
      sEl('rect', { x: 5.8, y: 16, width: 8.8, height: 1.4, rx: 0.7, fill: '#6DA8B0' })
    );
  },
  chat: (g) => {
    g.append(
      sEl('path', { d: 'M4 5.5 C4 4.4 4.9 3.5 6 3.5 H18 C19.1 3.5 20 4.4 20 5.5 V14.5 C20 15.6 19.1 16.5 18 16.5 H10 L5.5 20.5 V16.5 H6 C4.9 16.5 4 15.6 4 14.5 Z', fill: 'currentColor' }),
      sEl('circle', { cx: 9, cy: 10, r: 1.2, fill: '#FFFDF7' }),
      sEl('circle', { cx: 12, cy: 10, r: 1.2, fill: '#FFFDF7' }),
      sEl('circle', { cx: 15, cy: 10, r: 1.2, fill: '#FFFDF7' })
    );
  },
  sparkle: (g) => {
    g.append(
      sEl('path', { d: 'M12 2.5 L14.4 9.6 L21.5 12 L14.4 14.4 L12 21.5 L9.6 14.4 L2.5 12 L9.6 9.6 Z', fill: '#E2A93B' }),
      sEl('circle', { cx: 12, cy: 12, r: 2, fill: '#FFF8DF' })
    );
  },
  candle: (g) => {
    g.append(
      sEl('path', { d: 'M12 3 C14 5.5 14.4 7.6 12 9.4 C9.6 7.6 10 5.5 12 3 Z', fill: '#D95C66' }),
      sEl('rect', { x: 8.5, y: 10, width: 7, height: 10.5, rx: 1.4, fill: '#F2E6CF', stroke: '#9C222D', 'stroke-width': 1.5 }),
      sEl('path', { d: 'M8.5 13 H15.5', stroke: '#D95C66', 'stroke-width': 1.4 })
    );
  },
  check: (g) => {
    g.appendChild(sEl('path', { d: 'M5 12.5 L10 17.5 L19 7.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  },
  star: (g) => {
    g.appendChild(sEl('polygon', {
      points: '12,2.8 14.8,8.7 21.2,9.5 16.5,14 17.7,20.4 12,17.3 6.3,20.4 7.5,14 2.8,9.5 9.2,8.7',
      fill: '#E2A93B',
      stroke: '#9B6E14',
      'stroke-width': 1.2,
    }));
  },
  star_empty: (g) => {
    g.appendChild(sEl('polygon', {
      points: '12,2.8 14.8,8.7 21.2,9.5 16.5,14 17.7,20.4 12,17.3 6.3,20.4 7.5,14 2.8,9.5 9.2,8.7',
      fill: '#E8DFCE',
      stroke: '#B4A78F',
      'stroke-width': 1.2,
    }));
  },
  pokdeng: (g) => {
    // Upright fanned pair of playing cards (26x26 balanced with mama_cup, paper-cut crisp)
    const backCard = sEl('g', { transform: 'rotate(-14 10 14)' });
    backCard.append(
      sEl('rect', { x: 4.5, y: 4.5, width: 10.5, height: 15, rx: 2, fill: '#14233C', opacity: 0.22 }),
      sEl('rect', { x: 3.5, y: 3.5, width: 10.5, height: 15, rx: 2, fill: '#F7EFE0', stroke: '#14233C', 'stroke-width': 1.6 }),
      sEl('polygon', { points: '8.8,8.2 11,11 8.8,13.8 6.6,11', fill: '#D95C66' })
    );
    const frontCard = sEl('g', { transform: 'rotate(11 15 13)' });
    frontCard.append(
      sEl('rect', { x: 10.5, y: 5.5, width: 10.5, height: 15, rx: 2, fill: '#14233C', opacity: 0.22 }),
      sEl('rect', { x: 9.5, y: 4.5, width: 10.5, height: 15, rx: 2, fill: '#FFFDF7', stroke: '#14233C', 'stroke-width': 1.6 }),
      sEl('path', { d: 'M14.7 8.4 C16.3 10.2 17.5 11.4 17.5 12.7 C17.5 13.8 16.6 14.5 15.6 14.5 C15.2 14.5 14.9 14.3 14.7 14 C14.5 14.3 14.2 14.5 13.8 14.5 C12.8 14.5 11.9 13.8 11.9 12.7 C11.9 11.4 13.1 10.2 14.7 8.4 Z', fill: '#14233C' }),
      sEl('path', { d: 'M14.7 13.8 L13.4 16.3 H16 Z', fill: '#14233C' }),
      sEl('circle', { cx: 12.2, cy: 7.4, r: 1, fill: '#D95C66' })
    );
    g.append(backCard, frontCard);
  },
  trophy: (g) => {
    g.append(
      sEl('path', { d: 'M7 4.5 H17 V10.5 C17 13.5 14.8 15.8 12 15.8 C9.2 15.8 7 13.5 7 10.5 Z', fill: '#F2C14E', stroke: '#9B6E14', 'stroke-width': 1.4 }),
      sEl('path', { d: 'M7 6.5 H4.2 C4.2 9.5 5.4 11.4 7.2 11.8 M17 6.5 H19.8 C19.8 9.5 18.6 11.4 16.8 11.8', fill: 'none', stroke: '#9B6E14', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      sEl('rect', { x: 10.5, y: 15.8, width: 3, height: 3, fill: '#B6841A' }),
      sEl('rect', { x: 7.5, y: 18.5, width: 9, height: 2.5, rx: 1, fill: '#9B6E14' })
    );
  },
  flame: (g) => {
    g.append(
      sEl('path', { d: 'M12 2.5 C16.5 6.8 19 10.6 19 14.2 C19 18 15.9 21 12 21 C8.1 21 5 18 5 14.2 C5 11.2 6.8 8.3 9.2 6.2 C9.1 8.2 10 9.6 11 10.2 C10.8 7.5 11.2 5 12 2.5 Z', fill: '#D95C66' }),
      sEl('path', { d: 'M12 11 C14.2 13 15 15 15 16.6 C15 18.3 13.6 19.6 12 19.6 C10.4 19.6 9 18.3 9 16.6 C9 14.8 10.2 12.8 12 11 Z', fill: '#F2C14E' })
    );
  },
  scooter: (g) => {
    g.append(
      sEl('path', { d: 'M5 14 H13.5 L15.5 9.5 H18.2', fill: 'none', stroke: '#2A727E', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      sEl('rect', { x: 6, y: 11.2, width: 6.5, height: 2.8, rx: 1.2, fill: '#D95C66' }),
      sEl('circle', { cx: 6.8, cy: 17.2, r: 2.7, fill: '#14233C' }),
      sEl('circle', { cx: 17.2, cy: 17.2, r: 2.7, fill: '#14233C' }),
      sEl('circle', { cx: 6.8, cy: 17.2, r: 1, fill: '#FFFDF7' }),
      sEl('circle', { cx: 17.2, cy: 17.2, r: 1, fill: '#FFFDF7' })
    );
  },
  sedan: (g) => {
    g.append(
      sEl('path', { d: 'M4 12.2 L6.5 8 H16.5 L19.5 12.2 H21 V16.5 H3 V12.2 Z', fill: '#2A727E' }),
      sEl('rect', { x: 7.4, y: 9.2, width: 8.2, height: 2.8, rx: 0.8, fill: '#BCE6F2' }),
      sEl('circle', { cx: 7.2, cy: 17, r: 2.4, fill: '#14233C' }),
      sEl('circle', { cx: 16.8, cy: 17, r: 2.4, fill: '#14233C' }),
      sEl('circle', { cx: 7.2, cy: 17, r: 0.9, fill: '#FFFDF7' }),
      sEl('circle', { cx: 16.8, cy: 17, r: 0.9, fill: '#FFFDF7' })
    );
  },
  pickup: (g) => {
    g.append(
      sEl('path', { d: 'M3 12 H11.5 V8 H17.5 L20.5 12 H21.5 V16.5 H3 Z', fill: '#D95C66' }),
      sEl('rect', { x: 12.5, y: 9.2, width: 5, height: 2.8, rx: 0.6, fill: '#BCE6F2' }),
      sEl('circle', { cx: 7.2, cy: 17, r: 2.5, fill: '#14233C' }),
      sEl('circle', { cx: 17.2, cy: 17, r: 2.5, fill: '#14233C' }),
      sEl('circle', { cx: 7.2, cy: 17, r: 0.9, fill: '#FFFDF7' }),
      sEl('circle', { cx: 17.2, cy: 17, r: 0.9, fill: '#FFFDF7' })
    );
  },
  shield: (g) => {
    g.append(
      sEl('path', { d: 'M12 2.8 L19.5 5.8 V12 C19.5 16.6 16.3 19.8 12 21.4 C7.7 19.8 4.5 16.6 4.5 12 V5.8 Z', fill: '#2A727E', stroke: '#1B4D56', 'stroke-width': 1.4 }),
      sEl('path', { d: 'M8.5 12.2 L11 14.8 L15.8 9.6', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    );
  },
  shades: (g) => {
    g.append(
      sEl('rect', { x: 3.5, y: 9, width: 7.5, height: 5.5, rx: 1.8, fill: '#3C234B' }),
      sEl('rect', { x: 13, y: 9, width: 7.5, height: 5.5, rx: 1.8, fill: '#3C234B' }),
      sEl('path', { d: 'M11 11 H13 M2.5 10.2 H3.8 M20.2 10.2 H21.5', stroke: '#3C234B', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  },
  amulet: (g) => {
    g.append(
      sEl('polygon', { points: '12,3 19,12 12,21 5,12', fill: '#F2C14E', stroke: '#9B343E', 'stroke-width': 1.5 }),
      sEl('circle', { cx: 12, cy: 12, r: 3, fill: '#D95C66' })
    );
  },
  house: (g) => {
    g.append(
      sEl('polygon', { points: '12,3.5 21,11 19,11 19,20 5,20 5,11 3,11', fill: '#2A727E', stroke: '#1B4D56', 'stroke-width': 1.3 }),
      sEl('rect', { x: 10, y: 13.5, width: 4, height: 6.5, rx: 0.6, fill: '#FBF5E6' })
    );
  },
  building: (g) => {
    g.append(
      sEl('rect', { x: 5.5, y: 5, width: 15, height: 17, rx: 1.8, fill: '#14233C', opacity: 0.18 }),
      sEl('rect', { x: 4.5, y: 4, width: 15, height: 17, rx: 1.8, fill: '#1D3C52' }),
      sEl('rect', { x: 4.5, y: 4, width: 15, height: 2.2, fill: '#2A727E' }),
      sEl('rect', { x: 3.5, y: 2.8, width: 17, height: 2.8, rx: 1.1, fill: '#D95C66' }),
      sEl('rect', { x: 7, y: 7.5, width: 3.4, height: 3, rx: 0.6, fill: '#F2C14E' }),
      sEl('rect', { x: 13.6, y: 7.5, width: 3.4, height: 3, rx: 0.6, fill: '#F2C14E' }),
      sEl('rect', { x: 7, y: 12.2, width: 3.4, height: 3, rx: 0.6, fill: '#FFF5DC' }),
      sEl('rect', { x: 13.6, y: 12.2, width: 3.4, height: 3, rx: 0.6, fill: '#FFF5DC' }),
      sEl('rect', { x: 10.2, y: 16.5, width: 3.6, height: 4.5, rx: 0.7, fill: '#D95C66' })
    );
  },
  quest: (g) => {
    g.append(
      sEl('rect', { x: 6.3, y: 4.8, width: 13, height: 16.5, rx: 2, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 5.5, y: 4, width: 13, height: 16.5, rx: 2, fill: '#F3E5C8' }),
      sEl('rect', { x: 6.5, y: 5, width: 11, height: 14.5, rx: 1.3, fill: '#FFFDF7' }),
      sEl('rect', { x: 9, y: 2.5, width: 6, height: 3.2, rx: 1, fill: '#D99B38' }),
      sEl('rect', { x: 8.3, y: 8.8, width: 7.4, height: 1.5, rx: 0.75, fill: '#2A727E' }),
      sEl('rect', { x: 8.3, y: 12.2, width: 7.4, height: 1.5, rx: 0.75, fill: '#2A727E' }),
      sEl('rect', { x: 8.3, y: 15.6, width: 5.2, height: 1.5, rx: 0.75, fill: '#D95C66' })
    );
  },
  warn: (g) => {
    g.append(
      sEl('polygon', { points: '12,3.2 21,19.5 3,19.5', fill: '#D95C66', stroke: '#9B343E', 'stroke-width': 1.4 }),
      sEl('path', { d: 'M12 9 V14', stroke: '#FFFDF7', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      sEl('circle', { cx: 12, cy: 16.8, r: 1.2, fill: '#FFFDF7' })
    );
  },
  gossip: (g) => {
    g.append(
      sEl('path', { d: 'M3 12 C5.5 7.5 8.5 6 12 6 C15.5 6 18.5 7.5 21 12 C18.5 16.5 15.5 18 12 18 C8.5 18 5.5 16.5 3 12 Z', fill: '#EEE3F4', stroke: '#5C3B6F', 'stroke-width': 1.6 }),
      sEl('circle', { cx: 12, cy: 12, r: 3, fill: '#5C3B6F' })
    );
  },
  alumni: (g) => {
    g.append(
      sEl('polygon', { points: '12,4 21,8.5 12,13 3,8.5', fill: '#2A727E', stroke: '#1B4D56', 'stroke-width': 1.3 }),
      sEl('path', { d: 'M7 11.2 V16 C7 17.8 9.2 19 12 19 C14.8 19 17 17.8 17 16 V11.2', fill: 'none', stroke: '#1B4D56', 'stroke-width': 1.7 })
    );
  },
  sound: (g) => {
    g.append(
      sEl('polygon', { points: '4,9.5 8.5,9.5 13.5,5.5 13.5,18.5 8.5,14.5 4,14.5', fill: 'currentColor' }),
      sEl('path', { d: 'M16.5 8.5 C18.2 10.2 18.2 13.8 16.5 15.5 M19 6.5 C21.6 9.4 21.6 14.6 19 17.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  },
  music: (g) => {
    g.append(
      sEl('path', { d: 'M9 17.5 V6.2 L19 4.5 V15.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      sEl('circle', { cx: 7, cy: 17.5, r: 2.6, fill: 'currentColor' }),
      sEl('circle', { cx: 17, cy: 15.5, r: 2.6, fill: 'currentColor' })
    );
  },
  breeze: (g) => {
    g.append(
      sEl('path', { d: 'M3.5 9.5 H14.5 C16.2 9.5 17.2 8.5 17.2 7 C17.2 5.6 16.1 4.6 14.8 4.6 C13.7 4.6 12.8 5.3 12.6 6.2', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M3.5 14 H18 C19.6 14 20.6 15 20.6 16.4 C20.6 17.8 19.5 18.8 18.2 18.8 C17.2 18.8 16.3 18.1 16.1 17.2', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M5.5 18.2 H11.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round' })
    );
  },
  elevator: (g) => {
    g.append(
      sEl('rect', { x: 5, y: 4.5, width: 16, height: 17, rx: 2.2, fill: '#14233C', opacity: 0.18 }),
      sEl('rect', { x: 4, y: 3.5, width: 16, height: 17, rx: 2.2, fill: '#1D3C52' }),
      sEl('rect', { x: 6.5, y: 7, width: 5, height: 11.5, rx: 0.8, fill: '#CFE0E8' }),
      sEl('rect', { x: 12.5, y: 7, width: 5, height: 11.5, rx: 0.8, fill: '#A2B8C6' }),
      sEl('circle', { cx: 12, cy: 5.2, r: 1.2, fill: '#3EF08B' })
    );
  },
  tree: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 5.5, r: 2.5, fill: '#2A727E' }),
      sEl('circle', { cx: 6.5, cy: 17.5, r: 2.5, fill: '#D95C66' }),
      sEl('circle', { cx: 17.5, cy: 17.5, r: 2.5, fill: '#E2A93B' }),
      sEl('path', { d: 'M12 8 V12.5 M6.5 15 V12.5 H17.5 V15', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    );
  },
  coin: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 12, r: 8.5, fill: '#F2C14E', stroke: '#9B6E14', 'stroke-width': 1.5 }),
      sEl('circle', { cx: 12, cy: 12, r: 5.5, fill: 'none', stroke: '#FFF8DF', 'stroke-width': 1.2 }),
      sEl('path', { d: 'M12 7.5 V16.5 M9.5 10 H14.2 M9.5 14 H14.2', stroke: '#9B6E14', 'stroke-width': 1.5, 'stroke-linecap': 'round' })
    );
  },
  lock: (g) => {
    g.append(
      sEl('path', { d: 'M8 10.5 V7.8 C8 5.4 9.8 3.6 12 3.6 C14.2 3.6 16 5.4 16 7.8 V10.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      sEl('rect', { x: 5.5, y: 10.5, width: 13, height: 10, rx: 2.2, fill: 'currentColor' }),
      sEl('circle', { cx: 12, cy: 15.2, r: 1.5, fill: '#FFFDF7' })
    );
  },
  phone: (g) => {
    g.append(
      sEl('rect', { x: 6.5, y: 2.8, width: 11, height: 18.4, rx: 2.2, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
      sEl('path', { d: 'M12 7.5 V13.5 M9.3 11.2 L12 13.8 L14.7 11.2', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      sEl('circle', { cx: 12, cy: 18, r: 1.1, fill: 'currentColor' })
    );
  },
  share: (g) => {
    g.append(
      sEl('path', { d: 'M12 14.5 V4.2 M8.5 7.5 L12 4 L15.5 7.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M6 11.5 V18.2 C6 19.2 6.8 20 7.8 20 H16.2 C17.2 20 18 19.2 18 18.2 V11.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.1, 'stroke-linecap': 'round' })
    );
  },
  refresh: (g) => {
    g.append(
      sEl('path', { d: 'M19.2 12 A7.2 7.2 0 1 1 17.1 6.9', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M17.2 3.8 V7.5 H13.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    );
  },
  book: (g) => {
    g.append(
      // Crisp outer dark navy cover silhouette with center spine notch
      sEl('path', { d: 'M3 5.2 C3 4 3.9 3.2 5.1 3.2 H10.4 C11.1 3.2 11.7 3.6 12 4.2 C12.3 3.6 12.9 3.2 13.6 3.2 H18.9 C20.1 3.2 21 4 21 5.2 V18.2 C21 19.3 20.1 20.1 19 20.1 H13.6 C12.9 20.1 12.3 20.4 12 21 C11.7 20.4 11.1 20.1 10.4 20.1 H5 C3.9 20.1 3 19.3 3 18.2 Z', fill: '#14233C' }),
      // Left & right cream open pages
      sEl('path', { d: 'M4.8 5.2 H10.2 C10.8 5.2 11.3 5.6 11.4 6.2 V18.4 C10.8 18 10 17.8 9.2 17.8 H4.8 Z', fill: '#FFFDF7' }),
      sEl('path', { d: 'M19.2 5.2 H13.8 C13.2 5.2 12.7 5.6 12.6 6.2 V18.4 C13.2 18 14 17.8 14.8 17.8 H19.2 Z', fill: '#F3E7CC' }),
      // Center spine crease & crimson bookmark tab
      sEl('path', { d: 'M12 5.4 V19.6', stroke: '#14233C', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M14.8 5.2 H17.2 V10.2 L16 9 L14.8 10.2 Z', fill: '#D95C66' }),
      // Crisp navy page text lines
      sEl('path', { d: 'M6.4 8.2 H9.8 M6.4 11.2 H9.8 M6.4 14.2 H9.2 M14.2 12.8 H17.6 M14.2 15.4 H17', stroke: '#14233C', 'stroke-width': 1.45, 'stroke-linecap': 'round' })
    );
  },
  cloud: (g) => {
    g.append(
      sEl('path', { d: 'M7.6 19 H18.4 C20.6 19 22.3 17.3 22.3 15.2 C22.3 13.3 20.8 11.7 18.9 11.5 C18.2 8.6 15.7 6.6 12.7 6.6 C9.8 6.6 7.4 8.5 6.7 11.2 C4.7 11.6 3.3 13.3 3.3 15.3 C3.3 17.4 5.2 19 7.6 19 Z', fill: '#14233C', opacity: 0.16 }),
      sEl('path', { d: 'M6.8 18.2 H17.6 C19.8 18.2 21.5 16.5 21.5 14.4 C21.5 12.5 20 10.9 18.1 10.7 C17.4 7.8 14.9 5.8 11.9 5.8 C9 5.8 6.6 7.7 5.9 10.4 C3.9 10.8 2.5 12.5 2.5 14.5 C2.5 16.6 4.4 18.2 6.8 18.2 Z', fill: '#2A727E' }),
      sEl('path', { d: 'M12 15.6 V10.4 M9.6 12.6 L12 10.2 L14.4 12.6', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 2.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    );
  },
  applicants: (g) => {
    g.append(
      sEl('rect', { x: 5.4, y: 4.9, width: 15, height: 17, rx: 2.3, fill: '#14233C', opacity: 0.17 }),
      sEl('rect', { x: 4.5, y: 4, width: 15, height: 17, rx: 2.3, fill: '#E8D8BA' }),
      sEl('rect', { x: 5.5, y: 5, width: 13, height: 15, rx: 1.5, fill: '#FFFDF7' }),
      sEl('rect', { x: 8.5, y: 2.3, width: 7, height: 3.4, rx: 1.1, fill: '#D95C66' }),
      sEl('circle', { cx: 12, cy: 10.5, r: 2.7, fill: '#2A727E' }),
      sEl('path', { d: 'M7.5 17.6 C8.2 14.5 15.8 14.5 16.5 17.6 Z', fill: '#2A727E' })
    );
  },
  tenants: (g) => {
    g.append(
      sEl('circle', { cx: 9.8, cy: 9.3, r: 3.1, fill: '#14233C', opacity: 0.15 }),
      sEl('path', { d: 'M4.8 19.3 C5.3 14.8 14.3 14.8 14.8 19.3 Z', fill: '#14233C', opacity: 0.15 }),
      sEl('circle', { cx: 16.2, cy: 9.5, r: 2.6, fill: '#F2C14E' }),
      sEl('path', { d: 'M12.5 18.6 C13 15 19.6 15 20.1 18.6 Z', fill: '#D95C66' }),
      sEl('circle', { cx: 9, cy: 8.5, r: 3.1, fill: '#2A727E' }),
      sEl('path', { d: 'M4 18.6 C4.5 14 13.5 14 14 18.6 Z', fill: '#2A727E' })
    );
  },
  ticket: (g) => {
    g.append(
      sEl('path', { d: 'M4.4 7.4 H21.4 V10.9 A2 2 0 0 0 21.4 14.9 V18.4 H4.4 V14.9 A2 2 0 0 0 4.4 10.9 Z', fill: '#14233C', opacity: 0.18 }),
      sEl('path', { d: 'M3.5 6.5 H20.5 V10 A2 2 0 0 0 20.5 14 V17.5 H3.5 V14 A2 2 0 0 0 3.5 10 Z', fill: '#F2C14E' }),
      sEl('rect', { x: 3.5, y: 15.6, width: 17, height: 1.9, fill: '#D49E2A' }),
      sEl('path', { d: 'M9 7.5 V16.5', stroke: '#9C3540', 'stroke-width': 1.3, 'stroke-dasharray': '2 1.8' }),
      sEl('polygon', { points: '14.8,9.2 15.7,11.1 17.8,11.4 16.3,12.8 16.7,14.8 14.8,13.8 12.9,14.8 13.3,12.8 11.8,11.4 13.9,11.1', fill: '#D95C66' })
    );
  },
  share_ledger: (g) => {
    g.append(
      sEl('rect', { x: 5, y: 4.5, width: 15, height: 17, rx: 2.5, fill: '#14233C', opacity: 0.17 }),
      sEl('rect', { x: 4, y: 3.5, width: 15, height: 17, rx: 2.5, fill: '#E8D8BA' }),
      sEl('rect', { x: 5.1, y: 4.6, width: 12.8, height: 14.8, rx: 1.8, fill: '#FBF5E6' }),
      sEl('rect', { x: 7.4, y: 7.8, width: 8.2, height: 1.5, rx: 0.75, fill: '#2A727E' }),
      sEl('rect', { x: 7.4, y: 11.4, width: 8.2, height: 1.5, rx: 0.75, fill: '#2A727E' }),
      sEl('rect', { x: 7.4, y: 15, width: 5.2, height: 1.5, rx: 0.75, fill: '#6DA8B0' }),
      sEl('circle', { cx: 18.2, cy: 18.2, r: 4.1, fill: '#14233C', opacity: 0.18 }),
      sEl('circle', { cx: 17.5, cy: 17.5, r: 4.1, fill: '#F2C14E' }),
      sEl('circle', { cx: 17.5, cy: 17.5, r: 2.4, fill: '#FFF5DC' })
    );
  },
  suit_spade: (g) => {
    g.append(
      sEl('path', { d: 'M12 3 C8 8 4 11 4 14.5 C4 17 6 18.5 8.2 18.5 C9.8 18.5 11 17.6 11.5 16.6 L10.2 21 H13.8 L12.5 16.6 C13 17.6 14.2 18.5 15.8 18.5 C18 18.5 20 17 20 14.5 C20 11 16 8 12 3 Z', fill: '#14233C' })
    );
  },
  suit_heart: (g) => {
    g.append(
      sEl('path', { d: 'M12 20.5 C12 20.5 3.5 14.8 3.5 9.2 C3.5 6.2 5.9 4 8.6 4 C10.4 4 11.4 4.9 12 6 C12.6 4.9 13.6 4 15.4 4 C18.1 4 20.5 6.2 20.5 9.2 C20.5 14.8 12 20.5 12 20.5 Z', fill: '#D95C66' })
    );
  },
  suit_diamond: (g) => {
    g.append(
      sEl('polygon', { points: '12,3 20,12 12,21 4,12', fill: '#D95C66' })
    );
  },
  suit_club: (g) => {
    g.append(
      sEl('circle', { cx: 12, cy: 8.5, r: 3.6, fill: '#14233C' }),
      sEl('circle', { cx: 8, cy: 13.5, r: 3.6, fill: '#14233C' }),
      sEl('circle', { cx: 16, cy: 13.5, r: 3.6, fill: '#14233C' }),
      sEl('path', { d: 'M12 14 L10 21 H14 Z', fill: '#14233C' })
    );
  },
  card_back: (g) => {
    g.append(
      sEl('rect', { x: 4, y: 2.5, width: 16, height: 19, rx: 2.5, fill: '#14233C', stroke: '#FFFDF8', 'stroke-width': 1.4 }),
      sEl('rect', { x: 6.2, y: 4.7, width: 11.6, height: 14.6, rx: 1.5, fill: '#1D3C52', stroke: '#F2C14E', 'stroke-width': 1.1, 'stroke-dasharray': '2 1.5' }),
      sEl('polygon', { points: '12,8 15.5,12 12,16 8.5,12', fill: '#D95C66' }),
      sEl('circle', { cx: 12, cy: 12, r: 1.3, fill: '#F2C14E' })
    );
  },
  // White Edition Trilogy (เซตขาวซอย 9) — 2-3 layer lineless paper-cut icons (zero blur/filter)
  pha_pa: (g) => {
    g.append(
      sEl('ellipse', { cx: 12.6, cy: 20.8, rx: 6.2, ry: 1.8, fill: '#14233C', opacity: 0.18 }),
      // Terracotta offering bowl/pot
      sEl('polygon', { points: '8.2,14.5 15.8,14.5 14.4,20.5 9.6,20.5', fill: '#D95C66' }),
      sEl('rect', { x: 7.4, y: 13.6, width: 9.2, height: 2.2, rx: 1, fill: '#F2C14E' }),
      // Bamboo stem & branches
      sEl('path', { d: 'M12 14 V4.5 M12 10.5 L7.5 7.5 M12 10.5 L16.5 7.5 M12 7.5 L8.8 5 M12 7.5 L15.2 5', fill: 'none', stroke: '#8B5A2B', 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
      // Banknote flags (mint 20B, coral 100B, cream gold top)
      sEl('rect', { x: 4.4, y: 6.2, width: 4.2, height: 3.2, rx: 0.7, fill: '#4E9A7A', transform: 'rotate(-16 6.5 7.8)' }),
      sEl('rect', { x: 15.4, y: 6.2, width: 4.2, height: 3.2, rx: 0.7, fill: '#D95C66', transform: 'rotate(16 17.5 7.8)' }),
      sEl('rect', { x: 6.2, y: 3.4, width: 3.8, height: 2.8, rx: 0.6, fill: '#6DA8B0', transform: 'rotate(-10 8.1 4.8)' }),
      sEl('rect', { x: 14, y: 3.4, width: 3.8, height: 2.8, rx: 0.6, fill: '#F2C14E', transform: 'rotate(10 15.9 4.8)' }),
      // Golden Bodhi / marigold crown at top
      sEl('polygon', { points: '12,1.8 14.2,4.4 12,6.6 9.8,4.4', fill: '#F2C14E' }),
      sEl('circle', { cx: 12, cy: 4.3, r: 1, fill: '#FFFDF7' })
    );
  },
  merit_envelope: (g) => {
    g.append(
      sEl('rect', { x: 4.2, y: 6.4, width: 17, height: 12.6, rx: 2.2, fill: '#14233C', opacity: 0.17 }),
      sEl('rect', { x: 3.2, y: 5.4, width: 17, height: 12.6, rx: 2.2, fill: '#E8D8BA' }),
      sEl('rect', { x: 3.2, y: 5.4, width: 17, height: 11.4, rx: 2, fill: '#FFFDF7' }),
      sEl('polygon', { points: '3.6,6 11.7,12.4 19.8,6', fill: '#F6E6C2' }),
      sEl('circle', { cx: 11.7, cy: 11.8, r: 2.8, fill: '#F2C14E' }),
      sEl('circle', { cx: 11.7, cy: 11.8, r: 1.3, fill: '#FFFDF7' })
    );
  },
  alley_market: (g) => {
    g.append(
      sEl('rect', { x: 4.2, y: 12.6, width: 17, height: 8.6, rx: 1.5, fill: '#14233C', opacity: 0.17 }),
      // Market booth counter & wood posts
      sEl('rect', { x: 4.8, y: 11, width: 1.8, height: 9.5, fill: '#8B5A2B' }),
      sEl('rect', { x: 17.4, y: 11, width: 1.8, height: 9.5, fill: '#8B5A2B' }),
      sEl('rect', { x: 3.6, y: 14.4, width: 16.8, height: 6.2, rx: 1.4, fill: '#B86E4B' }),
      sEl('rect', { x: 3.6, y: 14.4, width: 16.8, height: 2.1, rx: 0.8, fill: '#FBF5E6' }),
      // Striped mint & cream canopy awning
      sEl('polygon', { points: '2.5,11.6 4.8,4.6 19.2,4.6 21.5,11.6', fill: '#2A727E' }),
      sEl('polygon', { points: '6.8,11.6 8.2,4.6 11.2,4.6 10.6,11.6', fill: '#FFFDF7' }),
      sEl('polygon', { points: '13.4,11.6 12.8,4.6 15.8,4.6 17.2,11.6', fill: '#FFFDF7' }),
      // Warm marigold string lights under awning
      sEl('circle', { cx: 7.4, cy: 12.5, r: 1.15, fill: '#F2C14E' }),
      sEl('circle', { cx: 12, cy: 12.9, r: 1.15, fill: '#F2C14E' }),
      sEl('circle', { cx: 16.6, cy: 12.5, r: 1.15, fill: '#F2C14E' })
    );
  },
  mama_cup: (g) => {
    g.append(
      sEl('ellipse', { cx: 12.6, cy: 19.8, rx: 7.6, ry: 2, fill: '#14233C', opacity: 0.18 }),
      // Paper-cut steam wisps
      sEl('path', { d: 'M8.5 7.8 C7.6 6.2 9.4 5 8.5 3.4 M12 7.2 C11.1 5.6 12.9 4.4 12 2.8 M15.5 7.8 C14.6 6.2 16.4 5 15.5 3.4', fill: 'none', stroke: '#F2C14E', 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
      // Enamel noodle pot body & side handles
      sEl('rect', { x: 2.4, y: 11.2, width: 3, height: 2.2, rx: 1, fill: '#8B5A2B' }),
      sEl('rect', { x: 18.6, y: 11.2, width: 3, height: 2.2, rx: 1, fill: '#8B5A2B' }),
      sEl('path', { d: 'M4.8 10.4 H19.2 V15.4 C19.2 18 16.8 19.8 12 19.8 C7.2 19.8 4.8 18 4.8 15.4 Z', fill: '#2A727E' }),
      sEl('rect', { x: 4.2, y: 9.4, width: 15.6, height: 2.2, rx: 1.1, fill: '#FFFDF7' }),
      // Wavy golden noodles peeking over rim
      sEl('path', { d: 'M6.8 9.6 Q9 7.6 11.4 9.5 T16.8 9.5', fill: 'none', stroke: '#F2C14E', 'stroke-width': 2.1, 'stroke-linecap': 'round' }),
      sEl('circle', { cx: 12, cy: 14.8, r: 2.2, fill: '#FBF5E6' }),
      sEl('circle', { cx: 12, cy: 14.8, r: 1.1, fill: '#D95C66' })
    );
  },
  recipe_egg: (g) => {
    g.append(
      sEl('path', { d: 'M12.6 5.2 C16.6 5.2 20 8.2 19.6 12.4 C19.2 16.4 16.2 19.4 12 19.4 C7.4 19.4 4.6 16.8 4.8 12.6 C5 8.4 8.6 5.2 12.6 5.2 Z', fill: '#14233C', opacity: 0.16, transform: 'translate(0.8 1)' }),
      sEl('path', { d: 'M12.2 4.8 C16.2 4.8 19.6 7.8 19.2 12 C18.8 16 15.8 19 11.6 19 C7 19 4.2 16.4 4.4 12.2 C4.6 8 8.2 4.8 12.2 4.8 Z', fill: '#FFFDF7' }),
      sEl('circle', { cx: 12, cy: 12.2, r: 4.1, fill: '#F2A93B' }),
      sEl('circle', { cx: 11.6, cy: 11.7, r: 3.1, fill: '#F2C14E' }),
      sEl('circle', { cx: 10.6, cy: 10.6, r: 1.1, fill: '#FFF8DF' })
    );
  },
  recipe_cheese: (g) => {
    g.append(
      sEl('polygon', { points: '4.6,17.8 19.8,17.8 19.8,10.2 13.8,5.8 4.6,10.2', fill: '#14233C', opacity: 0.16, transform: 'translate(0.8 1)' }),
      sEl('polygon', { points: '4,17.2 19.4,17.2 19.4,9.8 4,9.8', fill: '#E8A838' }),
      sEl('polygon', { points: '4,9.8 13.4,5.4 19.4,9.8', fill: '#F6D063' }),
      sEl('circle', { cx: 8.6, cy: 13.2, r: 1.6, fill: '#C77D20' }),
      sEl('circle', { cx: 14.8, cy: 14.2, r: 1.3, fill: '#C77D20' }),
      sEl('circle', { cx: 12.2, cy: 11.5, r: 0.9, fill: '#FFF5DC' })
    );
  },
  recipe_tomyum: (g) => {
    g.append(
      sEl('circle', { cx: 15.2, cy: 14.2, r: 5.2, fill: '#14233C', opacity: 0.16 }),
      // Lime slice
      sEl('circle', { cx: 14.6, cy: 13.6, r: 5.1, fill: '#3E8E7E' }),
      sEl('circle', { cx: 14.6, cy: 13.6, r: 3.7, fill: '#CBE8C8' }),
      // Red Thai chili paper cut
      sEl('path', { d: 'M5 17.8 C4.8 12.2 8.2 7.2 13.6 5.6 C12.4 9.8 10.6 14.2 6.8 18.2 C6 18.8 5 18.5 5 17.8 Z', fill: '#D95C66' }),
      sEl('path', { d: 'M13.2 5.8 C14.4 4.2 16 3.8 17.2 4.6', fill: 'none', stroke: '#2A727E', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  },
  photo: (g) => {
    g.append(
      sEl('rect', { x: 3.5, y: 5, width: 17, height: 14, rx: 2.2, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
      sEl('circle', { cx: 8.5, cy: 9.5, r: 1.6, fill: 'currentColor' }),
      sEl('path', { d: 'M4.5 17 L9.5 12.5 L13 15.5 L16 12 L19.5 17', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    );
  },
  coffee: (g) => {
    g.append(
      sEl('path', { d: 'M4.5 9.5 H16 V15.5 C16 18 14 20 11.5 20 H9 C6.5 20 4.5 18 4.5 15.5 Z', fill: 'currentColor' }),
      sEl('path', { d: 'M16 11 H18.2 C19.5 11 20.5 12 20.5 13.3 C20.5 14.6 19.5 15.6 18.2 15.6 H16', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M7.5 6.8 C7.5 5.4 8.7 5.2 8.7 3.8 M11.5 6.8 C11.5 5.4 12.7 5.2 12.7 3.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  },
  download: (g) => {
    g.append(
      sEl('path', { d: 'M12 4.5 V14.5 M8 11 L12 15 L16 11', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M5 17.5 V19 C5 19.6 5.4 20 6 20 H18 C18.6 20 19 19.6 19 19 V17.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' })
    );
  },
  eye: (g) => {
    g.append(
      sEl('path', { d: 'M2.5 12 C4.8 7.8 8.2 6 12 6 C15.8 6 19.2 7.8 21.5 12 C19.2 16.2 15.8 18 12 18 C8.2 18 4.8 16.2 2.5 12 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      sEl('circle', { cx: 12, cy: 12, r: 3, fill: 'currentColor' })
    );
  },
  eye_off: (g) => {
    g.append(
      sEl('path', { d: 'M3 12 C5.2 8 8.4 6.2 12 6.2 C15.6 6.2 18.8 8 21 12 C18.8 16 15.6 17.8 12 17.8 C8.4 17.8 5.2 16 3 12 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linejoin': 'round', opacity: 0.72 }),
      sEl('path', { d: 'M4.5 19.5 L19.5 4.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' })
    );
  },
};

export function createUiIcon(name, size = 16, extraClass = '') {
  const svg = sEl('svg', {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    class: extraClass ? `ui-svg-icon ${extraClass}` : 'ui-svg-icon',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const g = sEl('g');
  const draw = ICON_SHAPES[name] || ICON_SHAPES.star;
  draw(g);
  svg.appendChild(g);
  return svg;
}

/**
 * Benchmark v3 Die-Cut Papercraft Furniture & Upgrade Icons (64x52 viewBox, zero blur/filter)
 * Ready for Visual-First 2-column shop/room grids.
 */
const FURNITURE_ART = {
  bed_basic: (g) => {
    g.append(
      sEl('rect', { x: 11, y: 24, width: 44, height: 18, rx: 4, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 8, y: 14, width: 8, height: 28, rx: 3, fill: '#8B5A2B', stroke: '#FFFDF8', 'stroke-width': 1.8 }),
      sEl('rect', { x: 12, y: 22, width: 42, height: 18, rx: 4, fill: '#D95C66', stroke: '#FFFDF8', 'stroke-width': 1.8 }),
      sEl('rect', { x: 16, y: 17, width: 14, height: 9, rx: 3, fill: '#FFFDF8', stroke: '#CBB796', 'stroke-width': 1.2 }),
      sEl('rect', { x: 12, y: 34, width: 42, height: 6, rx: 2, fill: '#9C3540' })
    );
  },
  bed_bunk: (g) => {
    g.append(
      sEl('rect', { x: 13, y: 11, width: 40, height: 34, rx: 4, fill: '#14233C', opacity: 0.15 }),
      sEl('rect', { x: 10, y: 8, width: 5, height: 38, rx: 2, fill: '#8B5A2B' }),
      sEl('rect', { x: 49, y: 8, width: 5, height: 38, rx: 2, fill: '#8B5A2B' }),
      sEl('rect', { x: 12, y: 14, width: 40, height: 10, rx: 3, fill: '#2A727E', stroke: '#FFFDF8', 'stroke-width': 1.5 }),
      sEl('rect', { x: 15, y: 11, width: 11, height: 6, rx: 2, fill: '#FFFDF8' }),
      sEl('rect', { x: 12, y: 30, width: 40, height: 11, rx: 3, fill: '#D95C66', stroke: '#FFFDF8', 'stroke-width': 1.5 }),
      sEl('rect', { x: 15, y: 27, width: 11, height: 6, rx: 2, fill: '#FFFDF8' }),
      sEl('path', { d: 'M42 12 V44 M46 12 V44 M42 18 H46 M42 25 H46 M42 32 H46 M42 39 H46', stroke: '#F2C14E', 'stroke-width': 1.8 })
    );
  },
  cool_fan: (g) => {
    g.append(
      sEl('ellipse', { cx: 34, cy: 44, rx: 14, ry: 4, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 29, y: 29, width: 6, height: 13, rx: 2, fill: '#2A727E' }),
      sEl('rect', { x: 20, y: 40, width: 24, height: 5, rx: 2.5, fill: '#1D3C52', stroke: '#FFFDF8', 'stroke-width': 1.4 }),
      sEl('circle', { cx: 34, cy: 22, r: 14.5, fill: '#14233C', opacity: 0.15 }),
      sEl('circle', { cx: 32, cy: 20, r: 14.5, fill: '#2A727E' }),
      sEl('circle', { cx: 32, cy: 20, r: 12.2, fill: '#D9EEF0' }),
      sEl('circle', { cx: 32, cy: 20, r: 4, fill: '#D95C66' }),
      sEl('path', { d: 'M32 10 C36 10 38 14 34 17 M42 20 C42 24 38 26 35 22 M32 30 C28 30 26 26 30 23 M22 20 C22 16 26 14 29 18', fill: 'none', stroke: '#2A727E', 'stroke-width': 2.5, 'stroke-linecap': 'round' })
    );
  },
  cool_ac: (g) => {
    g.append(
      sEl('rect', { x: 10, y: 15, width: 48, height: 22, rx: 6, fill: '#14233C', opacity: 0.18 }),
      sEl('rect', { x: 7, y: 13.5, width: 48, height: 21.5, rx: 6, fill: '#C8D8DC' }),
      sEl('rect', { x: 7, y: 11.5, width: 48, height: 21, rx: 6, fill: '#FFFDF8' }),
      sEl('rect', { x: 13, y: 24.5, width: 36, height: 4.2, rx: 2, fill: '#2A727E' }),
      sEl('circle', { cx: 47, cy: 18.5, r: 2.3, fill: '#22704C' }),
      sEl('path', { d: 'M18 39 Q22 44 26 39 M28 39 Q32 44 36 39 M38 39 Q42 44 46 39', stroke: '#5C93A1', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' })
    );
  },
  cool_blinds: (g) => {
    g.append(
      sEl('rect', { x: 13, y: 11, width: 42, height: 34, rx: 4, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 10, y: 8, width: 42, height: 34, rx: 4, fill: '#85B6C1', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('rect', { x: 8, y: 6, width: 46, height: 5, rx: 2, fill: '#9C6B3B' }),
      sEl('rect', { x: 10, y: 14, width: 42, height: 4, rx: 1, fill: '#D9A86C' }),
      sEl('rect', { x: 10, y: 21, width: 42, height: 4, rx: 1, fill: '#E7BE84' }),
      sEl('rect', { x: 10, y: 28, width: 42, height: 4, rx: 1, fill: '#D9A86C' }),
      sEl('circle', { cx: 47, cy: 38, r: 2.5, fill: '#9C6B3B' })
    );
  },
  decor_plant: (g) => {
    g.append(
      sEl('ellipse', { cx: 34, cy: 44, rx: 12, ry: 3.5, fill: '#14233C', opacity: 0.16 }),
      sEl('polygon', { points: '23,28 41,28 38,44 26,44', fill: '#D95C66', stroke: '#FFFDF8', 'stroke-width': 1.6 }),
      sEl('path', { d: 'M32 28 C22 24 18 14 26 10 C30 14 31 20 32 28 Z', fill: '#2A727E', stroke: '#FFFDF8', 'stroke-width': 1.2 }),
      sEl('path', { d: 'M32 28 C42 24 46 14 38 10 C34 14 33 20 32 28 Z', fill: '#3E8E7E', stroke: '#FFFDF8', 'stroke-width': 1.2 }),
      sEl('path', { d: 'M32 28 C28 18 30 8 32 6 C34 8 36 18 32 28 Z', fill: '#72B59A' })
    );
  },
  decor_amulet: (g) => {
    g.append(
      sEl('rect', { x: 21, y: 10, width: 24, height: 34, rx: 6, fill: '#14233C', opacity: 0.18 }),
      sEl('rect', { x: 18, y: 7, width: 24, height: 34, rx: 6, fill: '#F2C14E', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('polygon', { points: '30,13 37,24 30,35 23,24', fill: '#D95C66', stroke: '#9B343E', 'stroke-width': 1.4 }),
      sEl('circle', { cx: 30, cy: 24, r: 3.5, fill: '#FCEEC3' })
    );
  },
  decor_aquarium: (g) => {
    g.append(
      sEl('rect', { x: 12, y: 15, width: 44, height: 28, rx: 4, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 9, y: 12, width: 44, height: 28, rx: 4, fill: '#1D3C52' }),
      sEl('rect', { x: 11.5, y: 14.5, width: 39, height: 23, rx: 2.4, fill: '#64C4D4' }),
      sEl('rect', { x: 11.5, y: 33, width: 39, height: 4.5, rx: 1.5, fill: '#E8C091' }),
      sEl('ellipse', { cx: 28, cy: 24, rx: 6, ry: 3.8, fill: '#D95C66' }),
      sEl('polygon', { points: '22,24 17,20 17,28', fill: '#D95C66' }),
      sEl('circle', { cx: 38, cy: 19, r: 2, fill: '#FFFDF8' }),
      sEl('circle', { cx: 42, cy: 23, r: 1.5, fill: '#FFFDF8' })
    );
  },
  sec_deadbolt: (g) => {
    g.append(
      sEl('rect', { x: 20, y: 21, width: 28, height: 22, rx: 5, fill: '#14233C', opacity: 0.18 }),
      sEl('path', { d: 'M24 21 V14 C24 9 38 9 38 14 V21', fill: 'none', stroke: '#2A727E', 'stroke-width': 4, 'stroke-linecap': 'round' }),
      sEl('rect', { x: 17, y: 19, width: 28, height: 22, rx: 5, fill: '#F2C14E', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('circle', { cx: 31, cy: 28, r: 3.2, fill: '#1D3C52' }),
      sEl('rect', { x: 29.6, y: 29, width: 2.8, height: 6, rx: 1, fill: '#1D3C52' })
    );
  },
  sec_cctv: (g) => {
    g.append(
      sEl('rect', { x: 12, y: 12, width: 6, height: 20, rx: 2, fill: '#1D3C52' }),
      sEl('path', { d: 'M20 20 L46 14 L50 27 L24 32 Z', fill: '#14233C', opacity: 0.16 }),
      sEl('path', { d: 'M18 18 L44 12 L48 25 L22 30 Z', fill: '#FFFDF8' }),
      sEl('path', { d: 'M21 27 L47 22 L48 25 L22 30 Z', fill: '#C8D8DC' }),
      sEl('circle', { cx: 45, cy: 19, r: 4.8, fill: '#1D3C52' }),
      sEl('circle', { cx: 45, cy: 19, r: 3, fill: '#64C4D4' }),
      sEl('circle', { cx: 36, cy: 17, r: 2, fill: '#D95C66' })
    );
  },
  sec_peephole: (g) => {
    g.append(
      // Offset cast shadow
      sEl('circle', { cx: 26, cy: 27, r: 14, fill: '#14233C', opacity: 0.16 }),
      // Brass door peephole ring + glass lens
      sEl('circle', { cx: 24, cy: 25, r: 13.5, fill: '#F2C14E', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('circle', { cx: 24, cy: 25, r: 8.4, fill: '#1D3C52' }),
      sEl('circle', { cx: 24, cy: 25, r: 4.8, fill: '#64C4D4' }),
      sEl('circle', { cx: 21.8, cy: 22.8, r: 1.8, fill: '#FFFDF8' }),
      // Spare key silhouette with crimson paper tag
      sEl('rect', { x: 43.5, y: 15.5, width: 12, height: 15, rx: 3, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 42, y: 14, width: 12, height: 15, rx: 3, fill: '#D95C66', stroke: '#FFFDF8', 'stroke-width': 1.6 }),
      sEl('circle', { cx: 48, cy: 19, r: 2, fill: '#FFFDF8' }),
      sEl('rect', { x: 46, y: 28, width: 4.2, height: 15, rx: 1.4, fill: '#E2A93B' }),
      sEl('rect', { x: 50, y: 34, width: 4, height: 2.5, rx: 0.8, fill: '#E2A93B' }),
      sEl('rect', { x: 50, y: 39, width: 3.5, height: 2.5, rx: 0.8, fill: '#E2A93B' })
    );
  },
  work_desk: (g) => {
    g.append(
      sEl('rect', { x: 11, y: 24, width: 46, height: 18, rx: 3, fill: '#14233C', opacity: 0.14 }),
      sEl('rect', { x: 12, y: 26, width: 5, height: 18, rx: 1.5, fill: '#82472C' }),
      sEl('rect', { x: 47, y: 26, width: 5, height: 18, rx: 1.5, fill: '#82472C' }),
      sEl('rect', { x: 8, y: 22, width: 48, height: 7, rx: 2.5, fill: '#B86E4B', stroke: '#FFFDF8', 'stroke-width': 1.5 }),
      sEl('rect', { x: 22, y: 10, width: 20, height: 12, rx: 2, fill: '#14233C', stroke: '#FFFDF8', 'stroke-width': 1.4 }),
      sEl('rect', { x: 24, y: 12, width: 16, height: 8, rx: 1, fill: '#85B6C1' })
    );
  },
  work_bookshelf: (g) => {
    g.append(
      sEl('rect', { x: 16, y: 9, width: 34, height: 38, rx: 3, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 13, y: 6, width: 34, height: 38, rx: 3, fill: '#B86E4B', stroke: '#FFFDF8', 'stroke-width': 1.8 }),
      sEl('rect', { x: 17, y: 11, width: 6, height: 11, rx: 1, fill: '#D95C66' }),
      sEl('rect', { x: 24, y: 13, width: 5, height: 9, rx: 1, fill: '#F2C14E' }),
      sEl('rect', { x: 30, y: 10, width: 6, height: 12, rx: 1, fill: '#2A727E' }),
      sEl('rect', { x: 16, y: 22, width: 28, height: 3, fill: '#82472C' }),
      sEl('rect', { x: 18, y: 28, width: 7, height: 11, rx: 1, fill: '#2A727E' }),
      sEl('rect', { x: 27, y: 30, width: 6, height: 9, rx: 1, fill: '#FFFDF8' }),
      sEl('rect', { x: 34, y: 27, width: 6, height: 12, rx: 1, fill: '#D95C66' })
    );
  },
  work_minifridge: (g) => {
    g.append(
      sEl('rect', { x: 19, y: 11, width: 28, height: 35, rx: 5, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 16, y: 8, width: 28, height: 35, rx: 5, fill: '#CFE5E8', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('rect', { x: 17, y: 20.5, width: 26, height: 1.8, fill: '#7BA9B2' }),
      sEl('rect', { x: 37, y: 13, width: 3, height: 5, rx: 1.5, fill: '#2A727E' }),
      sEl('rect', { x: 37, y: 25, width: 3, height: 8, rx: 1.5, fill: '#2A727E' })
    );
  },
  comf_rug: (g) => {
    g.append(
      sEl('ellipse', { cx: 34, cy: 30, rx: 24, ry: 12, fill: '#14233C', opacity: 0.15 }),
      sEl('ellipse', { cx: 32, cy: 27, rx: 24, ry: 12, fill: '#D95C66', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('ellipse', { cx: 32, cy: 27, rx: 16, ry: 7.5, fill: '#F2C14E' }),
      sEl('ellipse', { cx: 32, cy: 27, rx: 8, ry: 3.5, fill: '#FBF4E4' })
    );
  },
  comf_lamp: (g) => {
    g.append(
      sEl('ellipse', { cx: 34, cy: 44, rx: 11, ry: 3.5, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 30, y: 22, width: 4, height: 20, rx: 1.5, fill: '#82472C' }),
      sEl('rect', { x: 22, y: 40, width: 20, height: 5, rx: 2.5, fill: '#14233C' }),
      sEl('polygon', { points: '22,10 42,10 47,25 17,25', fill: '#F2C14E', stroke: '#FFFDF8', 'stroke-width': 1.8 })
    );
  },
  comf_sofa: (g) => {
    g.append(
      sEl('rect', { x: 10, y: 21, width: 48, height: 22, rx: 6, fill: '#14233C', opacity: 0.16 }),
      sEl('rect', { x: 10, y: 14, width: 44, height: 18, rx: 6, fill: '#2A727E', stroke: '#FFFDF8', 'stroke-width': 1.8 }),
      sEl('rect', { x: 7, y: 22, width: 50, height: 18, rx: 6, fill: '#3B8A96', stroke: '#FFFDF8', 'stroke-width': 1.8 }),
      sEl('rect', { x: 14, y: 24, width: 16, height: 10, rx: 3, fill: '#F2C14E' }),
      sEl('rect', { x: 34, y: 24, width: 16, height: 10, rx: 3, fill: '#D95C66' })
    );
  },
  comf_tv_soundbar: (g) => {
    g.append(
      sEl('rect', { x: 11, y: 11, width: 46, height: 26, rx: 4, fill: '#14233C', opacity: 0.18 }),
      sEl('rect', { x: 8, y: 8, width: 46, height: 26, rx: 4, fill: '#14233C', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('rect', { x: 12, y: 12, width: 38, height: 18, rx: 2, fill: '#5C93A1' }),
      sEl('rect', { x: 14, y: 38, width: 34, height: 6, rx: 3, fill: '#2A727E', stroke: '#FFFDF8', 'stroke-width': 1.4 })
    );
  },
  pet_condo: (g) => {
    g.append(
      sEl('rect', { x: 14, y: 38, width: 36, height: 7, rx: 3, fill: '#B86E4B', stroke: '#FFFDF8', 'stroke-width': 1.5 }),
      sEl('rect', { x: 20, y: 18, width: 6, height: 22, rx: 2, fill: '#D9A86C' }),
      sEl('rect', { x: 36, y: 24, width: 6, height: 16, rx: 2, fill: '#D9A86C' }),
      sEl('rect', { x: 13, y: 12, width: 22, height: 10, rx: 4, fill: '#F2C14E', stroke: '#FFFDF8', 'stroke-width': 1.6 }),
      sEl('rect', { x: 30, y: 22, width: 18, height: 14, rx: 4, fill: '#D95C66', stroke: '#FFFDF8', 'stroke-width': 1.6 }),
      sEl('circle', { cx: 39, cy: 29, r: 4, fill: '#14233C' })
    );
  },
  thick_wall: (g) => {
    g.append(
      sEl('rect', { x: 12, y: 12, width: 40, height: 30, rx: 3, fill: '#D95C66', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('path', { d: 'M12 22 H52 M12 32 H52 M25 12 V22 M39 22 V32 M25 32 V42', stroke: '#FFFDF8', 'stroke-width': 1.8 })
    );
  },
  seal_door: (g) => {
    g.append(
      sEl('rect', { x: 18, y: 8, width: 28, height: 38, rx: 4, fill: '#2A727E', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('rect', { x: 22, y: 12, width: 20, height: 14, rx: 2, fill: '#CFE5E8' }),
      sEl('circle', { cx: 40, cy: 30, r: 2.5, fill: '#F2C14E' })
    );
  },
  sound_floor: (g) => {
    g.append(
      sEl('polygon', { points: '8,30 32,18 56,30 32,42', fill: '#B86E4B', stroke: '#FFFDF8', 'stroke-width': 2 }),
      sEl('polygon', { points: '16,30 32,22 48,30 32,38', fill: '#F2C14E' })
    );
  },
};

export function createFurnitureIcon(itemId, size = 48, extraClass = '') {
  const svg = sEl('svg', {
    viewBox: '0 0 64 52',
    width: size,
    height: Math.round(size * 0.8125),
    class: extraClass ? `ui-furn-icon ${extraClass}` : 'ui-furn-icon',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const g = sEl('g');
  const draw = FURNITURE_ART[itemId] || FURNITURE_ART.decor_plant;
  draw(g);
  svg.appendChild(g);
  return svg;
}

/**
 * Full-Bleed Layered Paper-Cut Shadow Box Scene for the Title Screen (9:16 Portrait Panorama)
 * - Pure SVG DOM (zero <filter>, zero blur, zero gradients, zero .innerHTML)
 * - Designed for full-bleed mobile (390x844 / 390x660) and desktop 16:9 slice framing:
 *   Upper sky (y 0..250) frames floating game logo;
 *   Center hero 3-story dorm (y 250..590) sits unobstructed in middle;
 *   Deep-navy underground strata (y 625..844) forms a clean dark anchor for the bottom Play CTA.
 */
export function createTitleDioramaSvg() {
  const svg = sEl('svg', {
    viewBox: '0 0 390 844',
    preserveAspectRatio: 'xMidYMid slice',
    class: 'title-diorama-svg',
    role: 'img',
    'aria-label': 'ฉากหอพักซอย 9 เต็มจอสไตล์กระดาษตัดซ้อนชั้น',
  });

  // ── LAYER 1: Deep-to-Pastel Layered Paper-Cut Sky Waves & 3-Layer Golden Sun ──
  svg.append(
    sEl('rect', { x: 0, y: 0, width: 390, height: 844, fill: '#1E5B66' }),
    // Sky wave 1 (mid teal)
    sEl('path', { d: 'M-10 105 Q95 72 198 98 T400 84 L400 660 L-10 660 Z', fill: '#0E1A2B', opacity: 0.16, transform: 'translate(0 5)' }),
    sEl('path', { d: 'M-10 105 Q95 72 198 98 T400 84 L400 660 L-10 660 Z', fill: '#3A8692' }),
    sEl('path', { d: 'M-10 105 Q95 72 198 98 T400 84', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 1.4, opacity: 0.3 }),
    // Sky wave 2 (soft aqua-mint)
    sEl('path', { d: 'M-10 198 Q110 164 214 190 T400 172 L400 660 L-10 660 Z', fill: '#0E1A2B', opacity: 0.14, transform: 'translate(0 5)' }),
    sEl('path', { d: 'M-10 198 Q110 164 214 190 T400 172 L400 660 L-10 660 Z', fill: '#79B6BD' }),
    sEl('path', { d: 'M-10 198 Q110 164 214 190 T400 172', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 1.4, opacity: 0.4 }),
    // Concentric 3-layer cut-paper sun (upper-right sky)
    sEl('circle', { cx: 322, cy: 130, r: 44, fill: '#0E1A2B', opacity: 0.14 }),
    sEl('circle', { cx: 318, cy: 126, r: 43, fill: '#FBF1D4' }),
    sEl('circle', { cx: 320.5, cy: 128.5, r: 31.5, fill: '#0E1A2B', opacity: 0.12 }),
    sEl('circle', { cx: 318, cy: 126, r: 31, fill: '#FCE49E' }),
    sEl('circle', { cx: 320, cy: 128, r: 20.5, fill: '#0E1A2B', opacity: 0.12 }),
    sEl('circle', { cx: 318, cy: 126, r: 20, fill: '#F2C14E' }),
    // Sky wave 3 (warm cream horizon behind buildings)
    sEl('path', { d: 'M-10 296 Q104 268 206 290 T400 274 L400 660 L-10 660 Z', fill: '#0E1A2B', opacity: 0.12, transform: 'translate(0 5)' }),
    sEl('path', { d: 'M-10 296 Q104 268 206 290 T400 274 L400 660 L-10 660 Z', fill: '#CFE5E3' }),
    sEl('path', { d: 'M-10 296 Q104 268 206 290 T400 274', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 1.4, opacity: 0.55 }),
    // Puffy 2-layer cut-paper clouds
    sEl('path', { d: 'M18 112 q7-18 24-13 10-19 31-6 19-2 17 19 z', fill: '#0E1A2B', opacity: 0.15, transform: 'translate(3 4)' }),
    sEl('path', { d: 'M18 112 q7-18 24-13 10-19 31-6 19-2 17 19 z', fill: '#F3ECE0' }),
    sEl('path', { d: 'M25 110 q5-12 19-9 8-13 24-4 14-1 12 13 z', fill: '#FFFDF7' }),
    sEl('path', { d: 'M292 222 q6-15 20-11 8-15 25-5 15-1 13 16 z', fill: '#0E1A2B', opacity: 0.13, transform: 'translate(3 3)' }),
    sEl('path', { d: 'M292 222 q6-15 20-11 8-15 25-5 15-1 13 16 z', fill: '#FFFDF7', opacity: 0.94 }),
    sEl('path', { d: 'M26 244 q5-11 16-8 6-12 20-4 12-1 11 12 z', fill: '#FFFDF7', opacity: 0.88 })
  );

  // ── LAYER 2: Distant Soi 9 Thai Neighborhood Skyline & Teal Hills ──
  svg.append(
    // Left & right distant Thai shophouses
    sEl('path', {
      d: 'M-4 585 V365 H34 V345 H62 V585 Z M326 585 V358 L350 338 L374 358 V585 Z M368 585 V378 H396 V585 Z',
      fill: '#5D9CA4',
      opacity: 0.78,
    }),
    // Soft lit distant windows
    sEl('path', {
      d: 'M8 380 h8 v10 h-8 z M22 380 h8 v10 h-8 z M8 400 h8 v10 h-8 z M22 400 h8 v10 h-8 z M342 374 h8 v10 h-8 z M356 374 h8 v10 h-8 z M342 396 h8 v10 h-8 z M356 396 h8 v10 h-8 z',
      fill: '#FFF5DC',
      opacity: 0.58,
    }),
    // Midground layered cut-paper hills
    sEl('path', { d: 'M-10 472 Q98 442 198 468 T400 452 L400 660 L-10 660 Z', fill: '#0E1A2B', opacity: 0.16, transform: 'translate(0 -4)' }),
    sEl('path', { d: 'M-10 472 Q98 442 198 468 T400 452 L400 660 L-10 660 Z', fill: '#357A82' }),
    sEl('path', { d: 'M-10 472 Q98 442 198 468 T400 452', fill: 'none', stroke: '#8CC4C8', 'stroke-width': 1.3, opacity: 0.55 })
  );

  // ── LAYER 3: Centerpiece 3-Story Cut-Paper Dormitory "หอพักซอย 9" (x: 72..318, y: 274..582) ──
  const dorm = sEl('g', { class: 'title-diorama-dorm' });
  // Deep offset cast shadow behind building
  dorm.appendChild(sEl('rect', { x: 79, y: 282, width: 246, height: 300, rx: 6, fill: '#09111F', opacity: 0.34 }));

  // Rooftop props: Water tank (left), Clothesline (center), Potted bushes + Orange Tabby Cat (right)
  dorm.append(
    // Water tank & steel legs
    sEl('path', { d: 'M98 276 v-12 M124 276 v-12 M98 271 L124 265', stroke: '#1D3C52', 'stroke-width': 2.2 }),
    sEl('rect', { x: 94, y: 244, width: 34, height: 24, rx: 4, fill: '#2A727E' }),
    sEl('rect', { x: 98, y: 247, width: 7, height: 18, rx: 1.5, fill: '#6DA8B0', opacity: 0.55 }),
    sEl('rect', { x: 105, y: 240, width: 12, height: 5, rx: 1.5, fill: '#1D3C52' }),
    // Rooftop clothesline with swaying laundry
    sEl('path', { d: 'M154 276 v-20 M216 276 v-20 M154 259 Q185 264 216 259', fill: 'none', stroke: '#1D3C52', 'stroke-width': 1.8 }),
    sEl('rect', { x: 164, y: 261, width: 12, height: 12, rx: 1.5, fill: '#F2C14E' }),
    sEl('rect', { x: 180, y: 262, width: 11, height: 11, rx: 1.5, fill: '#FFFDF7' }),
    sEl('rect', { x: 195, y: 261, width: 11, height: 12, rx: 1.5, fill: '#F0A58E' }),
    // Cute rooftop bush & orange tabby cat
    sEl('circle', { cx: 246, cy: 270, r: 9, fill: '#3E8E7E' }),
    sEl('circle', { cx: 256, cy: 272, r: 7, fill: '#57A48E' }),
    sEl('ellipse', { cx: 280, cy: 269, rx: 10.5, ry: 8, fill: '#E38B47' }),
    sEl('circle', { cx: 278, cy: 258.5, r: 7.8, fill: '#E38B47' }),
    sEl('path', { d: 'M271.5 254 L270 246.5 L276.5 251 Z M284.5 254 L286 246.5 L279.5 251 Z', fill: '#E38B47' }),
    sEl('circle', { cx: 275.2, cy: 258, r: 1.4, fill: '#14233C' }),
    sEl('circle', { cx: 280.8, cy: 258, r: 1.4, fill: '#14233C' }),
    sEl('path', { d: 'M289 270 q9-2 9-11', fill: 'none', stroke: '#C96D2E', 'stroke-width': 3, 'stroke-linecap': 'round' })
  );

  // Coral-red roof overhang cornice
  dorm.append(
    sEl('rect', { x: 64, y: 278, width: 262, height: 13, rx: 3.5, fill: '#A83F49', transform: 'translate(0 3)' }),
    sEl('rect', { x: 64, y: 275, width: 262, height: 13, rx: 3.5, fill: '#D95C66' }),
    sEl('rect', { x: 68, y: 277, width: 254, height: 2.4, rx: 1.2, fill: '#FFF8EB', opacity: 0.5 })
  );

  // Main Deep Navy Shadow Box Building Shell
  dorm.append(
    sEl('rect', { x: 72, y: 288, width: 246, height: 294, fill: '#14233C' }),
    // Floor divider trim lines
    sEl('rect', { x: 72, y: 382, width: 246, height: 3, fill: '#3A647A', opacity: 0.78 }),
    sEl('rect', { x: 72, y: 478, width: 246, height: 3, fill: '#3A647A', opacity: 0.78 })
  );

  // ── F3 LEFT ROOM (x: 82..191, y: 297..376) — Warm Cream + Smiling Bun-Hair Tenant ──
  dorm.append(
    sEl('rect', { x: 82, y: 297, width: 109, height: 79, rx: 3, fill: '#FFF5DC' }),
    sEl('rect', { x: 82, y: 297, width: 109, height: 7, fill: '#14233C', opacity: 0.14 }),
    // Soft coral curtains
    sEl('path', { d: 'M82 297 h17 q-2 28-9 36 l5 43 h-13 z', fill: '#F0A58E', opacity: 0.85 }),
    sEl('path', { d: 'M174 297 h17 v79 h-13 l5-43 q-7-8-9-36 z', fill: '#F0A58E', opacity: 0.85 }),
    // Pendant lamp
    sEl('path', { d: 'M136 297 v11', stroke: '#14233C', 'stroke-width': 1.6 }),
    sEl('path', { d: 'M126 311 q10-9 20 0 z', fill: '#F2C14E' }),
    // Framed art on wall
    sEl('rect', { x: 104, y: 316, width: 16, height: 14, rx: 1.5, fill: '#FFFDF7', stroke: '#C7B494', 'stroke-width': 1.2 }),
    sEl('path', { d: 'M106 328 l4-6 3 4 3-3 2 5 z', fill: '#57A48E' }),
    // Cute tenant 1 (coral sweater, top bun, cheerful eyes)
    sEl('path', { d: 'M121 376 q15-22 30 0 z', fill: '#D95C66' }),
    sEl('circle', { cx: 136, cy: 342, r: 7, fill: '#2C221E' }),
    sEl('circle', { cx: 136, cy: 354, r: 11, fill: '#F7D9C4' }),
    sEl('path', { d: 'M125 354 q0-13 11-13 t11 13 q-6-6-22 0 z', fill: '#2C221E' }),
    sEl('path', { d: 'M130.5 354.5 q2.2-3 4.5 0 M137 354.5 q2.2-3 4.5 0', fill: 'none', stroke: '#14233C', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
    sEl('circle', { cx: 129.5, cy: 358, r: 2.2, fill: '#F08A8A', opacity: 0.65 }),
    sEl('circle', { cx: 142.5, cy: 358, r: 2.2, fill: '#F08A8A', opacity: 0.65 })
  );

  // ── F3 RIGHT ROOM (x: 199..308, y: 297..376) — Warm Honey + Glasses Tenant + Plant ──
  dorm.append(
    sEl('rect', { x: 199, y: 297, width: 109, height: 79, rx: 3, fill: '#FFECC2' }),
    sEl('rect', { x: 199, y: 297, width: 109, height: 7, fill: '#14233C', opacity: 0.14 }),
    sEl('path', { d: 'M199 297 h15 q-1 28-8 36 l4 43 h-11 z', fill: '#6DA8B0', opacity: 0.8 }),
    sEl('path', { d: 'M293 297 h15 v79 h-11 l4-43 q-7-8-8-36 z', fill: '#6DA8B0', opacity: 0.8 }),
    sEl('path', { d: 'M254 297 v11', stroke: '#14233C', 'stroke-width': 1.6 }),
    sEl('path', { d: 'M244 311 q10-9 20 0 z', fill: '#F2C14E' }),
    // Tenant 2 (teal shirt, glasses, warm smile)
    sEl('path', { d: 'M236 376 q15-22 30 0 z', fill: '#2A727E' }),
    sEl('circle', { cx: 251, cy: 354, r: 11, fill: '#EAC09E' }),
    sEl('path', { d: 'M240 353 q1-13 11-13 t11 13 q-8-5-22 0 z', fill: '#4A3428' }),
    sEl('circle', { cx: 247, cy: 354, r: 3.3, fill: 'none', stroke: '#1D3C52', 'stroke-width': 1.4 }),
    sEl('circle', { cx: 255, cy: 354, r: 3.3, fill: 'none', stroke: '#1D3C52', 'stroke-width': 1.4 }),
    sEl('path', { d: 'M248 360.5 q3 2.5 6 0', fill: 'none', stroke: '#A84B4B', 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
    // Potted plant on sill
    sEl('path', { d: 'M278 364 h12 l-2 12 h-8 z', fill: '#D95C66' }),
    sEl('circle', { cx: 284, cy: 359, r: 6.5, fill: '#3E8E7E' })
  );

  // ── F2 LEFT ROOM (x: 82..191, y: 391..472) — Mint Pastel + Cozy Bunk/Desk + Tenant 3 ──
  dorm.append(
    sEl('rect', { x: 82, y: 391, width: 109, height: 81, rx: 3, fill: '#E5F2EA' }),
    sEl('rect', { x: 82, y: 391, width: 109, height: 7, fill: '#14233C', opacity: 0.13 }),
    // Mini bunk / cozy bed on left
    sEl('rect', { x: 88, y: 446, width: 42, height: 26, rx: 2, fill: '#B86E4B' }),
    sEl('rect', { x: 91, y: 448, width: 36, height: 10, rx: 2, fill: '#F2C14E' }),
    sEl('rect', { x: 92, y: 443, width: 12, height: 6, rx: 2, fill: '#FFFDF7' }),
    // Wall clock
    sEl('circle', { cx: 112, cy: 416, r: 7, fill: '#FFFDF7', stroke: '#2A727E', 'stroke-width': 1.5 }),
    sEl('path', { d: 'M112 416 v-4 M112 416 l3 2', stroke: '#14233C', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
    // Tenant 3 (mustard hoodie, waving)
    sEl('path', { d: 'M140 472 q15-22 30 0 z', fill: '#E8A838' }),
    sEl('circle', { cx: 155, cy: 450, r: 10.5, fill: '#F5D0B5' }),
    sEl('path', { d: 'M144 449 q2-12 11-12 t11 12 q-8-4-22 0 z', fill: '#3A2A22' }),
    sEl('circle', { cx: 151.5, cy: 450.5, r: 1.6, fill: '#14233C' }),
    sEl('circle', { cx: 158.5, cy: 450.5, r: 1.6, fill: '#14233C' }),
    sEl('path', { d: 'M152.5 455 q2.5 2 5 0', fill: 'none', stroke: '#A84B4B', 'stroke-width': 1.4, 'stroke-linecap': 'round' })
  );

  // ── F2 RIGHT ROOM (x: 199..308, y: 391..472) — Warm Peach + Study Desk & Lamp + Cat Tree ──
  dorm.append(
    sEl('rect', { x: 199, y: 391, width: 109, height: 81, rx: 3, fill: '#FDECD6' }),
    sEl('rect', { x: 199, y: 391, width: 109, height: 7, fill: '#14233C', opacity: 0.13 }),
    // Study desk & glowing laptop
    sEl('rect', { x: 212, y: 448, width: 46, height: 24, rx: 2, fill: '#9E6240' }),
    sEl('rect', { x: 222, y: 438, width: 22, height: 11, rx: 1.5, fill: '#1D3C52' }),
    sEl('rect', { x: 224, y: 440, width: 18, height: 7, rx: 1, fill: '#A8E4EC' }),
    // Bookshelf
    sEl('rect', { x: 266, y: 422, width: 32, height: 50, rx: 2, fill: '#C98A5B' }),
    sEl('rect', { x: 270, y: 428, width: 6, height: 12, fill: '#D95C66' }),
    sEl('rect', { x: 277, y: 430, width: 6, height: 10, fill: '#2A727E' }),
    sEl('rect', { x: 285, y: 427, width: 6, height: 13, fill: '#F2C14E' }),
    sEl('rect', { x: 270, y: 448, width: 24, height: 4, fill: '#82472C' }),
    // Warm hanging bulb
    sEl('path', { d: 'M246 391 v14', stroke: '#14233C', 'stroke-width': 1.4 }),
    sEl('circle', { cx: 246, cy: 408, r: 5, fill: '#F2C14E' })
  );

  // ── F1 ENTRANCE 99/1 + SOCIAL HUB (x: 82..308, y: 488..576) ──
  dorm.append(
    // Entrance bay (x: 82..152, y: 488..576)
    sEl('rect', { x: 82, y: 488, width: 70, height: 88, rx: 2, fill: '#FFF5DC' }),
    // Plaque 99/1
    sEl('rect', { x: 99, y: 493, width: 36, height: 14, rx: 3, fill: '#FFFDF7', stroke: '#D95C66', 'stroke-width': 1.5 }),
    sEl('path', { d: 'M105 500 h24', stroke: '#A83F49', 'stroke-width': 2.2, 'stroke-dasharray': '6 3 6' }),
    // Striped coral & cream awning
    sEl('rect', { x: 86, y: 513, width: 62, height: 11, rx: 2.5, fill: '#D95C66' }),
    sEl('rect', { x: 96, y: 513, width: 9, height: 11, fill: '#FFF5DC' }),
    sEl('rect', { x: 114, y: 513, width: 9, height: 11, fill: '#FFF5DC' }),
    sEl('rect', { x: 132, y: 513, width: 9, height: 11, fill: '#FFF5DC' }),
    // Warm double glass doors
    sEl('rect', { x: 94, y: 524, width: 46, height: 52, rx: 1.5, fill: '#82472C' }),
    sEl('rect', { x: 98, y: 528, width: 17, height: 34, fill: '#FFE4A0' }),
    sEl('rect', { x: 119, y: 528, width: 17, height: 34, fill: '#FFE4A0' }),
    // F1 Right Social Hub (Laundry & Noodle bar, x: 160..308, y: 488..576)
    sEl('rect', { x: 160, y: 488, width: 148, height: 88, rx: 2, fill: '#DCEEE5' }),
    sEl('rect', { x: 160, y: 488, width: 148, height: 7, fill: '#14233C', opacity: 0.12 }),
    // Coin laundry machines
    sEl('rect', { x: 172, y: 526, width: 30, height: 48, rx: 3, fill: '#FFFDF7' }),
    sEl('circle', { cx: 187, cy: 550, r: 10, fill: '#64C4D4', stroke: '#2A727E', 'stroke-width': 2 }),
    sEl('rect', { x: 208, y: 526, width: 30, height: 48, rx: 3, fill: '#FFFDF7' }),
    sEl('circle', { cx: 223, cy: 550, r: 10, fill: '#64C4D4', stroke: '#2A727E', 'stroke-width': 2 }),
    // Noodle & vending corner
    sEl('rect', { x: 248, y: 504, width: 50, height: 10, rx: 2.5, fill: '#F2C14E' }),
    sEl('rect', { x: 250, y: 538, width: 46, height: 36, rx: 2, fill: '#B86E4B' }),
    sEl('rect', { x: 256, y: 524, width: 16, height: 14, rx: 3, fill: '#FFFDF7' }),
    sEl('circle', { cx: 283, cy: 529, r: 6, fill: '#D95C66' })
  );
  svg.appendChild(dorm);

  // ── LAYER 4: Sidewalk, Soi 9 Street, Postbox, Scooter & Street Trees (y: 580..650) ──
  svg.append(
    // Curb & sidewalk
    sEl('rect', { x: 0, y: 580, width: 390, height: 22, fill: '#E3DAC6' }),
    sEl('rect', { x: 0, y: 598, width: 390, height: 4, fill: '#C4B69B' }),
    // Asphalt road & dashed mustard line
    sEl('rect', { x: 0, y: 602, width: 390, height: 36, fill: '#2B3A4D' }),
    sEl('path', { d: 'M14 620 H376', stroke: '#F2C14E', 'stroke-width': 3.5, 'stroke-dasharray': '24 18' }),
    // Thai red postbox on right sidewalk
    sEl('rect', { x: 330, y: 554, width: 14, height: 28, rx: 3, fill: '#D95C66' }),
    sEl('rect', { x: 328, y: 551, width: 18, height: 5, rx: 1.5, fill: '#A83F49' }),
    sEl('rect', { x: 333, y: 560, width: 8, height: 2.2, fill: '#14233C' }),
    // Parked mint scooter on left sidewalk
    sEl('circle', { cx: 34, cy: 586, r: 6, fill: '#14233C' }),
    sEl('circle', { cx: 60, cy: 586, r: 6, fill: '#14233C' }),
    sEl('path', { d: 'M29 583 h28 l5-14 h-6 l-3 8 h-17 z', fill: '#57A48E' }),
    sEl('rect', { x: 34, y: 575, width: 14, height: 4, rx: 1.5, fill: '#82472C' }),
    // Cozy street trees flanking the dorm
    sEl('rect', { x: 24, y: 526, width: 6, height: 54, fill: '#6E4934' }),
    sEl('circle', { cx: 27, cy: 516, r: 22, fill: '#2A727E' }),
    sEl('circle', { cx: 34, cy: 506, r: 16, fill: '#3E8E7E' }),
    sEl('rect', { x: 358, y: 530, width: 6, height: 50, fill: '#6E4934' }),
    sEl('circle', { cx: 361, cy: 518, r: 21, fill: '#2A727E' }),
    sEl('circle', { cx: 353, cy: 508, r: 15, fill: '#3E8E7E' })
  );

  // ── LAYER 5: Deep Navy Layered Underground Earth Strata (y: 636..844) — High-Contrast Anchor for Bottom Play Dock ──
  svg.append(
    sEl('rect', { x: 0, y: 636, width: 390, height: 208, fill: '#14233C' }),
    sEl('path', { d: 'M-10 644 Q98 630 198 644 T400 638 L400 850 L-10 850 Z', fill: '#101D33' }),
    sEl('path', { d: 'M-10 698 Q114 684 218 700 T400 690 L400 850 L-10 850 Z', fill: '#0C1729' }),
    sEl('path', { d: 'M-10 762 Q96 748 208 764 T400 756 L400 850 L-10 850 Z', fill: '#09111F' }),
    // Foreground shadow-box botanical cutout leaves framing left & right edges
    sEl('path', { d: 'M-6 656 Q28 608 66 632 Q36 654 -6 656 Z', fill: '#09111F', opacity: 0.3, transform: 'translate(4 4)' }),
    sEl('path', { d: 'M-6 656 Q28 608 66 632 Q36 654 -6 656 Z', fill: '#1D3C52' }),
    sEl('path', { d: 'M-6 632 Q24 594 46 614 Q22 632 -6 632 Z', fill: '#3E8E7E' }),
    sEl('path', { d: 'M396 656 Q362 608 324 632 Q354 654 396 656 Z', fill: '#09111F', opacity: 0.3, transform: 'translate(-4 4)' }),
    sEl('path', { d: 'M396 656 Q362 608 324 632 Q354 654 396 656 Z', fill: '#1D3C52' }),
    sEl('path', { d: 'M396 632 Q366 594 344 614 Q368 632 396 632 Z', fill: '#3E8E7E' })
  );

  return svg;
}

/**
 * Layered Paper-Cut Shadow Box Noodle Pot SVG for `mama_cup` (ศึกต้มมาม่าชิงค่าน้ำฟรี).
 * Pure SVG DOM, zero <filter>, zero blur, zero gradients; steam puffs animate via CSS transform.
 * @param {'egg'|'cheese'|'tomyum'|string} recipeId
 * @param {'idle'|'cooking'|'win_chef'|'draw_cozy'|'funny_fail'|string} stage
 */
export function createMamaPotSvg(recipeId = 'egg', stage = 'idle') {
  const rawRecipe = String(recipeId || 'egg');
  const recipe = rawRecipe === 'cheese_bomb' ? 'cheese'
    : (rawRecipe === 'secret_broth' ? 'tomyum' : (rawRecipe === 'egg_lava' ? 'egg' : rawRecipe));
  const isBoiling = stage === 'cooking' || stage === 'win_chef';
  const isOvercooked = stage === 'funny_fail';

  const svg = sEl('svg', {
    viewBox: '0 0 180 140',
    class: `mama-pot-svg is-stage-${stage} is-recipe-${recipe}`,
    role: 'img',
    'aria-label': 'หม้อต้มมาม่าสไตล์กระดาษตัดซ้อนชั้น',
  });

  // Tabletop shadow & warm coaster mat
  svg.append(
    sEl('ellipse', { cx: 92, cy: 122, rx: 66, ry: 12, fill: '#14233C', opacity: 0.2 }),
    sEl('ellipse', { cx: 90, cy: 118, rx: 62, ry: 10, fill: '#E8D8BA' }),
    sEl('ellipse', { cx: 90, cy: 117, rx: 56, ry: 8, fill: '#FBF5E6' })
  );

  // 3-Layer Stacked / Layered Billboard Cut-Paper Steam Puffs (staggered scale + rise, zero blur/filter)
  const steamG = sEl('g', { class: isBoiling ? 'mama-steam-group is-fast' : 'mama-steam-group' });
  const puffs = [
    { x: 64, y: 34, r: 8.5, delay: 0 },
    { x: 90, y: 26, r: 10.5, delay: -0.55 },
    { x: 116, y: 35, r: 8, delay: -1.1 },
  ];
  const steamLayers = [
    { cls: 'is-back', scale: 1.24, dy: 2.5, fill: '#B7D5D9', op: isBoiling ? 0.68 : 0.48, dt: 0 },
    { cls: 'is-mid', scale: 0.96, dy: 0, fill: '#EEF4F2', op: isBoiling ? 0.86 : 0.68, dt: -0.28 },
    { cls: 'is-front', scale: 0.66, dy: -2, fill: '#FFFDF7', op: isBoiling ? 0.96 : 0.82, dt: -0.56 },
  ];
  for (const p of puffs) {
    for (const ly of steamLayers) {
      const rx = p.r * ly.scale;
      const ry = p.r * ly.scale * 0.72;
      const cy = p.y + ly.dy;
      steamG.appendChild(sEl('path', {
        class: `mama-steam-puff ${ly.cls}`,
        d: `M${p.x - rx} ${cy} Q${p.x - rx * 0.45} ${cy - ry * 1.45} ${p.x + rx * 0.15} ${cy - ry * 0.85} T${p.x + rx} ${cy} Q${p.x} ${cy + ry * 0.62} ${p.x - rx} ${cy} Z`,
        fill: ly.fill,
        opacity: ly.op,
        style: `--steam-d:${(p.delay + ly.dt).toFixed(2)}s`,
      }));
    }
  }
  svg.appendChild(steamG);

  // Wooden pot handles (left & right)
  svg.append(
    sEl('rect', { x: 20, y: 68, width: 22, height: 11, rx: 5, fill: '#8B5A2B' }),
    sEl('rect', { x: 22, y: 69.5, width: 18, height: 4, rx: 2, fill: '#B86E4B' }),
    sEl('rect', { x: 138, y: 68, width: 22, height: 11, rx: 5, fill: '#8B5A2B' }),
    sEl('rect', { x: 140, y: 69.5, width: 18, height: 4, rx: 2, fill: '#B86E4B' })
  );

  // Enamel pot body (stacked 3-layer paper cut)
  svg.append(
    sEl('path', { d: 'M38 64 H146 V92 C146 111 124 121 92 121 C60 121 38 111 38 92 Z', fill: '#14233C', opacity: 0.2 }),
    sEl('path', { d: 'M36 62 H144 V90 C144 109 122 119 90 119 C58 119 36 109 36 90 Z', fill: '#1D525C' }),
    sEl('path', { d: 'M36 62 H144 V86 C144 103 122 113 90 113 C58 113 36 103 36 86 Z', fill: '#2A727E' }),
    // Cream decorative stripe band on pot
    sEl('rect', { x: 42, y: 84, width: 96, height: 8, rx: 4, fill: '#FBF5E6' }),
    sEl('circle', { cx: 90, cy: 88, r: 5.5, fill: '#F2C14E' }),
    sEl('circle', { cx: 90, cy: 88, r: 2.5, fill: '#D95C66' }),
    // Pot rim
    sEl('ellipse', { cx: 90, cy: 62, rx: 56, ry: 14, fill: '#FFFDF7' }),
    sEl('ellipse', { cx: 90, cy: 62, rx: 50, ry: 10.5, fill: recipe === 'tomyum' ? '#D95C66' : '#E39D43' })
  );

  // Wavy cut-paper noodles inside broth (extra puffy if funny_fail!)
  const noodleStroke = isOvercooked ? 5.2 : 3.4;
  svg.append(
    sEl('path', {
      d: 'M48 63 Q58 54 68 63 T88 62 T108 63 T130 61',
      fill: 'none',
      stroke: '#F6D063',
      'stroke-width': noodleStroke,
      'stroke-linecap': 'round',
    }),
    sEl('path', {
      d: 'M54 67 Q66 58 78 66 T102 65 T124 66',
      fill: 'none',
      stroke: '#FCE49E',
      'stroke-width': noodleStroke - 0.6,
      'stroke-linecap': 'round',
    })
  );

  // Recipe-specific cut-paper toppings
  const topG = sEl('g', { class: 'mama-topping-layer' });
  if (recipe === 'cheese') {
    topG.append(
      sEl('path', { d: 'M62 56 L114 54 L120 67 Q108 72 96 66 Q84 73 72 67 Q62 71 58 64 Z', fill: '#F2C14E' }),
      sEl('path', { d: 'M68 57 L108 56 L112 63 Q96 67 66 62 Z', fill: '#FFF0B8' }),
      sEl('circle', { cx: 78, cy: 61, r: 2.2, fill: '#D98B2B' }),
      sEl('circle', { cx: 102, cy: 62, r: 1.8, fill: '#D98B2B' })
    );
  } else if (recipe === 'tomyum') {
    topG.append(
      // Lime slice & shrimp curl + Thai chilies
      sEl('circle', { cx: 112, cy: 60, r: 9, fill: '#3E8E7E' }),
      sEl('circle', { cx: 112, cy: 60, r: 6.5, fill: '#CBE8C8' }),
      sEl('path', { d: 'M66 64 C62 54 74 49 84 54 C90 57 88 65 81 66 C76 67 74 62 77 60', fill: 'none', stroke: '#F07167', 'stroke-width': 5.2, 'stroke-linecap': 'round' }),
      sEl('ellipse', { cx: 94, cy: 64, rx: 6, ry: 2.4, fill: '#B8333E', transform: 'rotate(-18 94 64)' }),
      sEl('circle', { cx: 88, cy: 56, r: 2.4, fill: '#4E9A7A' }),
      sEl('circle', { cx: 98, cy: 55, r: 2, fill: '#4E9A7A' })
    );
  } else {
    // Default: ไข่ลาวาเยิ้ม (soft-boiled lava egg + spring onion rings)
    topG.append(
      sEl('ellipse', { cx: 90, cy: 60, rx: 19, ry: 10, fill: '#FFFDF7' }),
      sEl('circle', { cx: 90, cy: 59, r: 7.5, fill: '#F29F38' }),
      sEl('circle', { cx: 89, cy: 58, r: 5.5, fill: '#F2C14E' }),
      sEl('circle', { cx: 86.5, cy: 56, r: 1.8, fill: '#FFFDF7' }),
      sEl('circle', { cx: 64, cy: 62, r: 2.8, fill: '#4E9A7A' }),
      sEl('circle', { cx: 116, cy: 61, r: 2.8, fill: '#4E9A7A' }),
      sEl('circle', { cx: 108, cy: 66, r: 2.2, fill: '#72B59A' })
    );
  }
  svg.appendChild(topG);

  // Pair of bamboo chopsticks resting across the right rim
  svg.append(
    sEl('path', { d: 'M116 44 L164 56', stroke: '#8B5A2B', 'stroke-width': 3.2, 'stroke-linecap': 'round' }),
    sEl('path', { d: 'M114 49 L162 63', stroke: '#B86E4B', 'stroke-width': 3.2, 'stroke-linecap': 'round' })
  );

  return svg;
}

/**
 * Round 3: Crisp 26x26 playing-card suit SVGs (currentColor, zero emoji).
 */
const POKDENG_SUIT_PATHS = {
  spades: 'M13 3C13 3 5 10.2 5 15.2C5 18 7.1 20 9.6 20C11.1 20 12.2 19.3 13 18.2C13.8 19.3 14.9 20 16.4 20C18.9 20 21 18 21 15.2C21 10.2 13 3 13 3ZM11 20L9.5 23.5H16.5L15 20H11Z',
  hearts: 'M13 22.5L11.6 21.2C6.6 16.7 3.5 13.8 3.5 10.2C3.5 7.2 5.8 5 8.8 5C10.5 5 12.1 5.8 13 7.1C13.9 5.8 15.5 5 17.2 5C20.2 5 22.5 7.2 22.5 10.2C22.5 13.8 19.4 16.7 14.4 21.2L13 22.5Z',
  diamonds: 'M13 3L21 13L13 23L5 13L13 3Z',
  clubs: 'M13 4C10.8 4 9 5.8 9 8C9 9.1 9.5 10.1 10.2 10.8C9.6 10.5 8.9 10.3 8.2 10.3C6 10.3 4.2 12.1 4.2 14.3C4.2 16.5 6 18.3 8.2 18.3C9.8 18.3 11.2 17.4 11.8 16L10.3 22.5H15.7L14.2 16C14.8 17.4 16.2 18.3 17.8 18.3C20 18.3 21.8 16.5 21.8 14.3C21.8 12.1 20 10.3 17.8 10.3C17.1 10.3 16.4 10.5 15.8 10.8C16.5 10.1 17 9.1 17 8C17 5.8 15.2 4 13 4Z',
};

export function createSuitIcon(suitId, size = 26, extraClass = '') {
  const svg = sEl('svg', {
    viewBox: '0 0 26 26',
    width: size,
    height: size,
    fill: 'currentColor',
    class: extraClass ? `ui-svg-icon pd-suit-svg ${extraClass}` : 'ui-svg-icon pd-suit-svg',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  svg.appendChild(sEl('path', { d: POKDENG_SUIT_PATHS[suitId] || POKDENG_SUIT_PATHS.spades }));
  return svg;
}

/**
 * Round 3: Crisp 32x32 Mama Cup recipe SVGs (ink stroke, zero emoji).
 */
export function createMamaRecipeIcon(recipeId, size = 32, extraClass = '') {
  const svg = sEl('svg', {
    viewBox: '0 0 32 32',
    width: size,
    height: size,
    fill: 'none',
    class: extraClass ? `ui-svg-icon mama-recipe-svg ${extraClass}` : 'ui-svg-icon mama-recipe-svg',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  if (recipeId === 'cheese_bomb') {
    svg.append(
      sEl('path', { d: 'M5 12L25 7L27 22H5V12Z', fill: '#FCD34D', stroke: '#22303D', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      sEl('circle', { cx: 12, cy: 17, r: 2.2, fill: '#D99B38' }),
      sEl('circle', { cx: 20, cy: 14, r: 1.8, fill: '#D99B38' }),
      sEl('circle', { cx: 22, cy: 19, r: 1.5, fill: '#D99B38' })
    );
  } else if (recipeId === 'secret_broth') {
    svg.append(
      sEl('path', { d: 'M9 22C13 24.5 21 21.5 24 13C24.5 11.5 23.5 10 22 10C19.5 10 17.5 15 10.5 18.5C8.5 19.5 7.5 21 9 22Z', fill: '#D95C66', stroke: '#22303D', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M22.5 10.5C23.5 8 25 7 26.5 7', stroke: '#237A57', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      sEl('circle', { cx: 11, cy: 11, r: 4, fill: '#A3DE83', stroke: '#22303D', 'stroke-width': 1.8 })
    );
  } else {
    svg.append(
      sEl('path', { d: 'M7 18C6 12.5 10.5 7 16.5 7.5C22.5 8 26.5 13 25 18.5C23.5 24 18 25.5 12.5 24C9 23 7.5 21 7 18Z', fill: '#FFFDF7', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('circle', { cx: 16.5, cy: 16, r: 5.5, fill: '#F59E0B', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('circle', { cx: 15, cy: 14.5, r: 1.5, fill: '#FEF3C7' })
    );
  }
  return svg;
}

/**
 * Round 3 (#18): Paper-cut line-art family tree SVG for empty state.
 */
export function createFamilyTreeEmptySvg() {
  const svg = sEl('svg', {
    viewBox: '0 0 120 72',
    width: 120,
    height: 72,
    fill: 'none',
    class: 'tree-empty-svg',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  svg.append(
    // Orthogonal dashed family connectors
    sEl('path', { d: 'M44 20 H76 M60 20 V38 M32 38 H88 M32 38 V52 M60 38 V52 M88 38 V52', stroke: '#8E8371', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-dasharray': '4 3' }),
    // Parent nodes (top)
    sEl('circle', { cx: 36, cy: 20, r: 10, fill: '#FFFDF7', stroke: '#2A727E', 'stroke-width': 2 }),
    sEl('circle', { cx: 36, cy: 17.5, r: 3.2, fill: '#2A727E' }),
    sEl('path', { d: 'M30.5 25.5 C31.5 22.5 40.5 22.5 41.5 25.5', stroke: '#2A727E', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    sEl('circle', { cx: 84, cy: 20, r: 10, fill: '#FFFDF7', stroke: '#D95C66', 'stroke-width': 2 }),
    sEl('circle', { cx: 84, cy: 17.5, r: 3.2, fill: '#D95C66' }),
    sEl('path', { d: 'M78.5 25.5 C79.5 22.5 88.5 22.5 89.5 25.5', stroke: '#D95C66', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    // Heart union dot
    sEl('circle', { cx: 60, cy: 20, r: 4.5, fill: '#D99B38', stroke: '#FFFDF7', 'stroke-width': 1.5 }),
    // Child placeholder slots (bottom)
    sEl('circle', { cx: 32, cy: 56, r: 7.5, fill: '#F4EFE4', stroke: '#B5A992', 'stroke-width': 1.8, 'stroke-dasharray': '3 2' }),
    sEl('circle', { cx: 60, cy: 56, r: 7.5, fill: '#F4EFE4', stroke: '#B5A992', 'stroke-width': 1.8, 'stroke-dasharray': '3 2' }),
    sEl('circle', { cx: 88, cy: 56, r: 7.5, fill: '#F4EFE4', stroke: '#B5A992', 'stroke-width': 1.8, 'stroke-dasharray': '3 2' })
  );
  return svg;
}

/**
 * Round 3 (#19): 58x58 paper-cut event stage illustration (zero blur, zero emoji).
 */
export function createEventStageSvg(evType = 'building_event', ev = null) {
  const svg = sEl('svg', {
    viewBox: '0 0 52 52',
    width: 58,
    height: 58,
    fill: 'none',
    class: 'event-stage-svg',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const titleText = String(ev?.title || ev?.arcTitle || '');
  const isWater = titleText.includes('น้ำ') || titleText.includes('ท่อ') || titleText.includes('รั่ว') || titleText.includes('ฝน');
  if (evType === 'police_raid') {
    svg.append(
      sEl('path', { d: 'M26 6 L44 12.5 V26 C44 36.5 36.5 43.5 26 47 C15.5 43.5 8 36.5 8 26 V12.5 Z', fill: '#1D3C52', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('path', { d: 'M26 11 L39 15.8 V25.6 C39 33.2 33.4 38.5 26 41.4 C18.6 38.5 13 33.2 13 25.6 V15.8 Z', fill: '#2A727E' }),
      sEl('polygon', { points: '26,16 28.8,22.8 36,23.4 30.5,28.2 32.2,35.4 26,31.5 19.8,35.4 21.5,28.2 16,23.4 23.2,22.8', fill: '#F2C14E' })
    );
  } else if (evType === 'page_expose') {
    svg.append(
      sEl('rect', { x: 8, y: 10, width: 36, height: 32, rx: 4, fill: '#FFFDF7', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('rect', { x: 13, y: 15, width: 13, height: 10, rx: 1.5, fill: '#D95C66' }),
      sEl('rect', { x: 29, y: 16, width: 10, height: 3, rx: 1.5, fill: '#2A727E' }),
      sEl('rect', { x: 29, y: 21, width: 10, height: 3, rx: 1.5, fill: '#2A727E' }),
      sEl('rect', { x: 13, y: 29, width: 26, height: 3, rx: 1.5, fill: '#1D3C52' }),
      sEl('rect', { x: 13, y: 35, width: 18, height: 3, rx: 1.5, fill: '#6DA8B0' })
    );
  } else if (evType === 'annual_award') {
    svg.append(
      sEl('path', { d: 'M15 10 H37 V23 C37 29.5 32 34.5 26 34.5 C20 34.5 15 29.5 15 23 Z', fill: '#F2C14E', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('path', { d: 'M15 14 H9 C9 20.5 11.5 24.5 15.5 25.5 M37 14 H43 C43 20.5 40.5 24.5 36.5 25.5', stroke: '#22303D', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sEl('rect', { x: 22.5, y: 34.5, width: 7, height: 6, fill: '#D99B38', stroke: '#22303D', 'stroke-width': 1.8 }),
      sEl('rect', { x: 16, y: 40, width: 20, height: 5, rx: 2, fill: '#8B5A2B', stroke: '#22303D', 'stroke-width': 1.8 })
    );
  } else if (evType === 'deposit_drama') {
    svg.append(
      sEl('rect', { x: 10, y: 8, width: 32, height: 36, rx: 4, fill: '#FFFDF7', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('circle', { cx: 26, cy: 20, r: 7, fill: '#F2C14E', stroke: '#22303D', 'stroke-width': 1.8 }),
      sEl('path', { d: 'M26 16 V24 M23.5 18.5 H28.5 M23.5 21.5 H28.5', stroke: '#22303D', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      sEl('rect', { x: 16, y: 31, width: 20, height: 3, rx: 1.5, fill: '#2A727E' }),
      sEl('rect', { x: 16, y: 37, width: 14, height: 3, rx: 1.5, fill: '#D95C66' })
    );
  } else if (evType === 'arc') {
    svg.append(
      sEl('rect', { x: 8, y: 10, width: 36, height: 32, rx: 4, fill: '#FFFDF7', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('path', { d: 'M26 10 V42', stroke: '#22303D', 'stroke-width': 1.8 }),
      sEl('rect', { x: 12, y: 16, width: 10, height: 3, rx: 1.5, fill: '#2A727E' }),
      sEl('rect', { x: 12, y: 22, width: 10, height: 3, rx: 1.5, fill: '#6DA8B0' }),
      sEl('rect', { x: 12, y: 28, width: 8, height: 3, rx: 1.5, fill: '#6DA8B0' }),
      sEl('polygon', { points: '35,16 37,21 42,21.5 38,24.8 39.2,30 35,27.2 30.8,30 32,24.8 28,21.5 33,21', fill: '#F2C14E', stroke: '#22303D', 'stroke-width': 1.4 })
    );
  } else if (isWater) {
    // Leaking pipe + bold collars + layered water drops
    svg.append(
      sEl('rect', { x: 5, y: 15, width: 42, height: 10, rx: 2, fill: '#5F9DA6', stroke: '#22303D', 'stroke-width': 2.2 }),
      sEl('rect', { x: 8, y: 17, width: 36, height: 3, rx: 1, fill: '#94C8CF' }),
      sEl('rect', { x: 18, y: 12, width: 16, height: 16, rx: 3, fill: '#2A727E', stroke: '#22303D', 'stroke-width': 2.2 }),
      sEl('path', { d: 'M23 16 H29', stroke: '#87BCC4', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M26 30 C26 30 19.5 37.5 19.5 41.2 C19.5 44.8 22.4 47.5 26 47.5 C29.6 47.5 32.5 44.8 32.5 41.2 C32.5 37.5 26 30 26 30 Z', fill: '#5BC0E6', stroke: '#22303D', 'stroke-width': 2 }),
      sEl('path', { d: 'M24.2 38.5 C23.2 40 23.2 42 24.4 43.2', stroke: '#FFFDF7', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
      sEl('path', { d: 'M14 32 C14 32 10.5 36.2 10.5 38.5 C10.5 40.5 12 42 14 42 C16 42 17.5 40.5 17.5 38.5 C17.5 36.2 14 32 14 32 Z', fill: '#A8E0F4', stroke: '#22303D', 'stroke-width': 1.8 })
    );
  } else {
    // General dorm incident / alert megaphone & house
    svg.append(
      sEl('polygon', { points: '26,8 44,41 8,41', fill: '#F2C14E', stroke: '#22303D', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M26 19 V30', stroke: '#22303D', 'stroke-width': 3, 'stroke-linecap': 'round' }),
      sEl('circle', { cx: 26, cy: 35.5, r: 2.2, fill: '#D95C66' })
    );
  }
  return svg;
}

/**
 * Round 4 (#30): Vintage paper-cut editorial seal for 60-year Ending Newspaper front page.
 */
export function createNewspaperSealSvg(isBad = false) {
  const svg = sEl('svg', {
    viewBox: '0 0 64 64',
    width: 60,
    height: 60,
    fill: 'none',
    class: 'newspaper-seal-svg',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const ringFill = isBad ? '#FDE8EA' : '#FDF3D7';
  const ringStroke = isBad ? '#B83640' : '#B57B1E';
  const mainFill = isBad ? '#D95C66' : '#E5A93B';
  svg.append(
    sEl('circle', { cx: 32, cy: 32, r: 28, fill: ringFill, stroke: ringStroke, 'stroke-width': 2.5 }),
    sEl('circle', { cx: 32, cy: 32, r: 23, fill: 'none', stroke: ringStroke, 'stroke-width': 1.5, 'stroke-dasharray': '3 2.5' })
  );
  if (isBad) {
    svg.append(
      sEl('polygon', { points: '32,16 46,43 18,43', fill: mainFill, stroke: '#22303D', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M32 25 V34', stroke: '#FFFDF7', 'stroke-width': 2.8, 'stroke-linecap': 'round' }),
      sEl('circle', { cx: 32, cy: 38.5, r: 1.9, fill: '#FFFDF7' })
    );
  } else {
    svg.append(
      sEl('path', { d: 'M22 18 H42 V29 C42 35 37.6 39.2 32 39.2 C26.4 39.2 22 35 22 29 Z', fill: mainFill, stroke: '#22303D', 'stroke-width': 2 }),
      sEl('path', { d: 'M22 22 H17 C17 27.5 19.2 30.8 22.5 31.6 M42 22 H47 C47 27.5 44.8 30.8 41.5 31.6', stroke: '#22303D', 'stroke-width': 2, 'stroke-linecap': 'round' }),
      sEl('rect', { x: 28.8, y: 39.2, width: 6.4, height: 5.2, fill: '#C88B24', stroke: '#22303D', 'stroke-width': 1.8 }),
      sEl('rect', { x: 23, y: 44, width: 18, height: 4.5, rx: 1.8, fill: '#1D3C52', stroke: '#22303D', 'stroke-width': 1.8 }),
      sEl('polygon', { points: '32,22 33.8,26 38,26.4 34.8,29.2 35.8,33.4 32,31.2 28.2,33.4 29.2,29.2 26,26.4 30.2,26', fill: '#FFFDF7' })
    );
  }
  return svg;
}
