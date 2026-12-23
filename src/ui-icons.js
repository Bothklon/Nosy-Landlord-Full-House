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
      sEl('path', { d: 'M12 2.5 L20 5.6 V11.8 C20 16.6 16.6 20 12 21.6 C7.4 20 4 16.6 4 11.8 V5.6 Z', fill: '#1D3C52', stroke: '#14233C', 'stroke-width': 1.4 }),
      sEl('polygon', { points: '12,6.5 13.4,10 17,10.2 14.2,12.5 15.1,16 12,14 8.9,16 9.8,12.5 7,10.2 10.6,10', fill: '#F2C14E' })
    );
  },
  press: (g) => {
    g.append(
      sEl('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 2, fill: '#FFFDF7', stroke: '#14233C', 'stroke-width': 1.6 }),
      sEl('rect', { x: 6, y: 7, width: 6, height: 4.5, rx: 0.8, fill: '#D95C66' }),
      sEl('path', { d: 'M13.5 8 H18 M13.5 11 H18 M6 14.5 H18 M6 17 H14', stroke: '#14233C', 'stroke-width': 1.6, 'stroke-linecap': 'round' })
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
      sEl('rect', { x: 4.5, y: 4, width: 15, height: 17, rx: 1.6, fill: '#1D3C52', stroke: '#14233C', 'stroke-width': 1.4 }),
      sEl('rect', { x: 3.5, y: 3, width: 17, height: 2.5, rx: 1, fill: '#D95C66' }),
      sEl('rect', { x: 7, y: 7.5, width: 3.2, height: 3, rx: 0.5, fill: '#F2C14E' }),
      sEl('rect', { x: 13.8, y: 7.5, width: 3.2, height: 3, rx: 0.5, fill: '#F2C14E' }),
      sEl('rect', { x: 7, y: 12.2, width: 3.2, height: 3, rx: 0.5, fill: '#FFF5DC' }),
      sEl('rect', { x: 13.8, y: 12.2, width: 3.2, height: 3, rx: 0.5, fill: '#FFF5DC' }),
      sEl('rect', { x: 10.2, y: 16.5, width: 3.6, height: 4.5, rx: 0.6, fill: '#D95C66' })
    );
  },
  quest: (g) => {
    g.append(
      sEl('rect', { x: 5.5, y: 4, width: 13, height: 16.5, rx: 1.8, fill: '#FFFDF7', stroke: '#B6841A', 'stroke-width': 1.6 }),
      sEl('rect', { x: 9, y: 2.5, width: 6, height: 3, rx: 1, fill: '#B6841A' }),
      sEl('path', { d: 'M8.5 9.5 H15.5 M8.5 13 H15.5 M8.5 16.5 H13', stroke: '#14233C', 'stroke-width': 1.5, 'stroke-linecap': 'round' })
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
      sEl('rect', { x: 4, y: 3.5, width: 16, height: 17, rx: 2, fill: '#1D3C52', stroke: '#14233C', 'stroke-width': 1.4 }),
      sEl('rect', { x: 6.5, y: 7, width: 5, height: 11.5, rx: 0.8, fill: '#B8CAD6' }),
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
      sEl('path', { d: 'M6.8 18.2 H17.6 C19.8 18.2 21.5 16.5 21.5 14.4 C21.5 12.5 20 10.9 18.1 10.7 C17.4 7.8 14.9 5.8 11.9 5.8 C9 5.8 6.6 7.7 5.9 10.4 C3.9 10.8 2.5 12.5 2.5 14.5 C2.5 16.6 4.4 18.2 6.8 18.2 Z', fill: '#2A727E', stroke: '#14233C', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      sEl('path', { d: 'M12 15.6 V10.4 M9.6 12.6 L12 10.2 L14.4 12.6', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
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
