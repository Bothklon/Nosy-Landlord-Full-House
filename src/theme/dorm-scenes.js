/**
 * Thai Shophouse Dormitory Shadowbox 5-Layer Scenes
 * - Pure SVG DOM (createElementNS + textContent only; zero <filter>, zero blur, zero .innerHTML)
 * - Uses src/core/shadowbox-kit.js lineless paperShape() + Multi-Step Cast Shadows
 * - Cleanly splits geometry into L1 (Sky/Far/Street), L2-L3 (Cavities + Back Furniture),
 *   L5 (Deep Navy Perforated Facade, Handrails, F1 Counters, Tables, Roof, Edge Props),
 *   and Live FX (Sidewalk actors, Steam, Lamp Cones).
 */

import {
  el, f, l, at, circle,
  R, C, smoke, thaiLabel,
  SHADOWBOX_PALETTE, RR, paperShape, appendCavityShading, cutoutFrame, paperSign,
} from '../core/scene-kit.js';

const P = SHADOWBOX_PALETTE;

export const BUILDING_THEME_PALETTES = Object.freeze({
  classic: {
    facade: P.navyDeep,
    facadeNight: P.navyNight,
    parapet: '#1D3C52',
    roofLip: P.coral,
    roofLipDark: P.coralDark,
    rim: P.rimFrame,
    signFrame: P.navyDeep,
    signBg: P.creamCore,
    signBorder: P.mustard,
    signText: P.navyDeep,
    badgeBg: P.tealMid,
    badgeRim: P.tealSoft,
    accentStroke: null,
    accentSecondary: null,
  },
  minimal: {
    facade: '#5C4D3E',
    facadeNight: '#3B3127',
    parapet: '#7A6855',
    roofLip: '#C8A986',
    roofLipDark: '#9A7C5B',
    rim: '#E7DAC6',
    signFrame: '#5C4D3E',
    signBg: '#FAF6EE',
    signBorder: '#C8A986',
    signText: '#3F3327',
    badgeBg: '#8A7967',
    badgeRim: '#D8CBB8',
    accentStroke: null,
    accentSecondary: null,
  },
  retro90: {
    facade: '#284757',
    facadeNight: '#192E3A',
    parapet: '#396274',
    roofLip: '#E07A5F',
    roofLipDark: '#B85339',
    rim: '#F2CC8F',
    signFrame: '#284757',
    signBg: '#FFF4D6',
    signBorder: '#E07A5F',
    signText: '#284757',
    badgeBg: '#D16D4F',
    badgeRim: '#F2CC8F',
    accentStroke: null,
    accentSecondary: null,
  },
  loft: {
    facade: '#3B4249',
    facadeNight: '#23282E',
    parapet: '#4D555E',
    roofLip: '#B55B3C',
    roofLipDark: '#873E24',
    rim: '#A3AEB8',
    signFrame: '#2A3036',
    signBg: '#E6E2DA',
    signBorder: '#B55B3C',
    signText: '#23282E',
    badgeBg: '#6B4232',
    badgeRim: '#D48A6A',
    accentStroke: null,
    accentSecondary: null,
  },
  mu_gold: {
    facade: '#571D26',
    facadeNight: '#381117',
    parapet: '#732631',
    roofLip: '#D4A017',
    roofLipDark: '#9B7108',
    rim: '#F4CE65',
    signFrame: '#4A161E',
    signBg: '#FFF5D6',
    signBorder: '#D4A017',
    signText: '#4A161E',
    badgeBg: '#B8860B',
    badgeRim: '#FCE29B',
    accentStroke: '#F4CE65',
    accentSecondary: null,
  },
  cyber_soi9: {
    facade: '#10192D',
    facadeNight: '#0A1020',
    parapet: '#17233E',
    roofLip: '#1E2D4D',
    roofLipDark: '#0D172B',
    rim: '#00D9F5',
    signFrame: '#0C1426',
    signBg: '#16233D',
    signBorder: '#00D9F5',
    signText: '#7CF3FF',
    badgeBg: '#C7247E',
    badgeRim: '#FF6EC7',
    accentStroke: '#00D9F5',
    accentSecondary: '#FF3EA5',
  },
  tycoon_mansion: {
    facade: '#1C3026',
    facadeNight: '#111F18',
    parapet: '#274235',
    roofLip: '#C99A2E',
    roofLipDark: '#8E6914',
    rim: '#EED07A',
    signFrame: '#16261E',
    signBg: '#FFFDF5',
    signBorder: '#C99A2E',
    signText: '#16261E',
    badgeBg: '#9E761B',
    badgeRim: '#F5DF9A',
    accentStroke: '#EED07A',
    accentSecondary: null,
  },
});

export function getThemePalette(themeId) {
  return BUILDING_THEME_PALETTES[themeId] || BUILDING_THEME_PALETTES.classic;
}

/**
 * Applies inline fill/opacity for morning / evening / night onto [data-sb-tod] elements.
 * Ensures Baked Canvas rasterization (which serializes detached SVG without external CSS)
 * matches Live SVG lighting 100%, without ever rebuilding <g id="world">.
 */
export function applyShadowboxTod(rootEl, timeOfDay = 'morning') {
  if (!rootEl || typeof rootEl.querySelectorAll !== 'function') return;
  const tod = timeOfDay === 'night' ? 'night' : (timeOfDay === 'evening' ? 'evening' : 'morning');
  const suffix = tod === 'night' ? 'night' : (tod === 'evening' ? 'evening' : 'day');
  const isNight = tod === 'night';
  const isEvening = tod === 'evening';

  const nodes = rootEl.querySelectorAll('[data-sb-tod]');
  for (const node of nodes) {
    const kind = node.getAttribute('data-sb-tod');
    if (kind === 'cavity-warm') {
      node.setAttribute('fill', `url(#grad-cavity-glow-${suffix})`);
    } else if (kind === 'cavity-peach') {
      node.setAttribute('fill', `url(#grad-cavity-peach-${suffix})`);
    } else if (kind === 'cavity-mint') {
      node.setAttribute('fill', `url(#grad-cavity-mint-${suffix})`);
    } else if (kind === 'cavity-teal') {
      node.setAttribute('fill', `url(#grad-cavity-teal-${suffix})`);
    } else if (kind === 'cavity-vacant') {
      node.setAttribute('fill', isNight ? 'url(#grad-cavity-dim-night)' : (isEvening ? '#E5C6B0' : 'url(#grad-cavity-peach-day)'));
    } else if (kind === 'cavity-unbuilt') {
      node.setAttribute('fill', isNight ? P.unbuiltNight : (isEvening ? '#DECBB8' : '#EFE7D6'));
    } else if (kind === 'shutter-body') {
      node.setAttribute('fill', isNight ? '#26344A' : (isEvening ? '#C2B7AE' : '#C8D4D2'));
    } else if (kind === 'vacant-card') {
      node.setAttribute('fill', isNight ? '#1F2D42' : P.creamCore);
    } else if (kind === 'vacant-card-border') {
      node.setAttribute('stroke', isNight ? '#4A6382' : P.coral);
    } else if (kind === 'vacant-card-text') {
      node.setAttribute('fill', isNight ? '#C8D6E6' : P.coralDark);
    } else if (kind === 'vacant-tab') {
      node.setAttribute('fill', isNight ? '#26344A' : P.paperWhite);
    } else if (kind === 'vacant-tab-text') {
      node.setAttribute('fill', isNight ? '#B8C9DC' : P.navyDeep);
    } else if (kind === 'unbuilt-text') {
      node.setAttribute('fill', isNight ? '#A8BCD4' : (node.getAttribute('data-day-fill') || P.tealDark));
    } else if (kind === 'unbuilt-stroke') {
      node.setAttribute('stroke', isNight ? '#4A6382' : (node.getAttribute('data-day-stroke') || P.tealMid));
    } else if (kind === 'win-pane') {
      node.setAttribute('fill', isNight ? '#162742' : (isEvening ? '#F2B88C' : '#D4EEF2'));
    } else if (kind === 'sun-beam') {
      node.setAttribute('opacity', isNight ? '0' : (isEvening ? '0.18' : '0.26'));
    } else if (kind === 'lamp-cone') {
      node.setAttribute('opacity', isNight ? '0.78' : (isEvening ? '0.28' : '0.12'));
    } else if (kind === 'facade-main') {
      const dayCol = node.getAttribute('data-day-fill') || P.navyDeep;
      const nightCol = node.getAttribute('data-night-fill') || P.navyNight;
      node.setAttribute('fill', isNight ? nightCol : dayCol);
    } else if (kind === 'washer-water') {
      node.setAttribute('fill', isNight ? '#8AE8F5' : P.waterCyan);
    }
  }
}

/**
 * L1: Far skyline (.far) + drifting paper clouds (day/evening) + crescent moon & stars (night).
 * Colors shift via CSS #world[data-tod="..."] (zero DOM rebuild, lightweight ~25 nodes).
 */
export function buildBackdropLayer(bounds, streetY, visRng) {
  const bg = el('g', { class: 'layer-bg', 'pointer-events': 'none' });

  // Benchmark v3 Shadow-Box Layered Paper Sky Waves & Concentric Paper Sun (zero blur/filter)
  const sbSky = el('g', { class: 'sb-backdrop-waves' });
  const waveYFar = streetY - 470;
  const waveYMid = streetY - 340;
  const hillY = streetY - 72;

  // Concentric Layered Cut-Paper Sun with crisp paper-cut halo rays (day/evening only)
  const sunX = Math.max(260, Math.min(bounds.width - 60, Math.round(bounds.width * 0.78)));
  const sunY = streetY - 560;
  const daySun = el('g', { class: 'sky-day sb-paper-sun' });
  daySun.appendChild(el('circle', { cx: sunX + 7, cy: sunY + 7, r: 54, fill: P.navyDeep, opacity: 0.11 }));
  daySun.appendChild(circle(sunX, sunY, 52, '#FBF1D4', P.paperWhite, 1.4));
  daySun.appendChild(el('circle', { cx: sunX + 5, cy: sunY + 5, r: 41, fill: P.navyDeep, opacity: 0.13 }));
  daySun.appendChild(circle(sunX, sunY, 40, '#FCE8B2', P.paperWhite, 1.6));
  daySun.appendChild(el('circle', { cx: sunX + 3, cy: sunY + 3, r: 28, fill: P.navyDeep, opacity: 0.12 }));
  daySun.appendChild(circle(sunX, sunY, 27, P.mustard, null, 0));
  daySun.appendChild(el('path', {
    d: `M${sunX - 15} ${sunY - 12}A18 18 0 0 1 ${sunX + 10} ${sunY - 16}`,
    fill: 'none',
    stroke: P.paperWhite,
    'stroke-width': 2.2,
    'stroke-linecap': 'round',
    opacity: 0.55,
  }));
  sbSky.appendChild(daySun);

  // Layer 3: Far cut-paper cloud wave with diagonal cast shadow + sunlit cardstock rim
  const waveFarD = `M-900,${waveYFar} Q-540,${waveYFar - 46} -180,${waveYFar - 8} T540,${waveYFar - 28} T1260,${waveYFar - 6} T1980,${waveYFar - 22} L1980,${streetY + 40} L-900,${streetY + 40} Z`;
  const waveFarTopD = `M-900,${waveYFar} Q-540,${waveYFar - 46} -180,${waveYFar - 8} T540,${waveYFar - 28} T1260,${waveYFar - 6} T1980,${waveYFar - 22}`;
  sbSky.appendChild(el('path', { d: waveFarD, fill: P.navyDeep, opacity: 0.14, transform: 'translate(0 7)' }));
  sbSky.appendChild(el('path', { class: 'sb-wave-far', d: waveFarD }));
  sbSky.appendChild(el('path', { d: waveFarTopD, fill: 'none', stroke: P.paperWhite, 'stroke-width': 1.4, opacity: 0.32 }));

  // Layer 2: Mid cut-paper cloud wave with diagonal cast shadow + sunlit cardstock rim
  const waveMidD = `M-900,${waveYMid} Q-480,${waveYMid - 38} -80,${waveYMid - 6} T720,${waveYMid - 30} T1520,${waveYMid - 10} T1980,${waveYMid - 18} L1980,${streetY + 40} L-900,${streetY + 40} Z`;
  const waveMidTopD = `M-900,${waveYMid} Q-480,${waveYMid - 38} -80,${waveYMid - 6} T720,${waveYMid - 30} T1520,${waveYMid - 10} T1980,${waveYMid - 18}`;
  sbSky.appendChild(el('path', { d: waveMidD, fill: P.navyDeep, opacity: 0.15, transform: 'translate(0 7)' }));
  sbSky.appendChild(el('path', { class: 'sb-wave-mid', d: waveMidD }));
  sbSky.appendChild(el('path', { d: waveMidTopD, fill: 'none', stroke: P.paperWhite, 'stroke-width': 1.4, opacity: 0.28 }));

  bg.appendChild(sbSky);

  // .far skyline spanning left, behind, and right of the building
  const far = el('g', { class: 'far' });
  const xs = [-620, -480, -350, -230, -110, 20, 150, 290, 420, 560, 700, 840, 980, 1120, 1260];
  let farWinD = '';
  xs.forEach((x, i) => {
    const h = 290 + ((i * 97) % 185);
    const w = 88 + (i % 3) * 20;
    const topY = streetY - h;
    far.appendChild(el('rect', {
      class: i % 2 === 0 ? 'far-a' : 'far-b',
      x,
      y: topY,
      width: w,
      height: h + 160,
    }));
    // Subtle Thai neighborhood rooftop silhouette accents (water tower / gable / parapet rim)
    if (i % 3 === 0) {
      far.appendChild(el('rect', { class: i % 2 === 0 ? 'far-a' : 'far-b', x: x + 14, y: topY - 14, width: 18, height: 14, rx: 2 }));
      far.appendChild(el('rect', { class: i % 2 === 0 ? 'far-a' : 'far-b', x: x + w - 26, y: topY - 9, width: 12, height: 9, rx: 1 }));
    } else if (i % 3 === 1) {
      far.appendChild(el('path', {
        class: i % 2 === 0 ? 'far-a' : 'far-b',
        d: `M${x - 4} ${topY + 2}L${x + w / 2} ${topY - 18}L${x + w + 4} ${topY + 2}Z`,
      }));
    } else {
      far.appendChild(el('rect', { class: i % 2 === 0 ? 'far-a' : 'far-b', x: x + w / 2 - 2, y: topY - 22, width: 3, height: 22 }));
      far.appendChild(el('rect', { class: i % 2 === 0 ? 'far-a' : 'far-b', x: x + 10, y: topY - 7, width: w - 20, height: 7 }));
    }
    const cols = Math.max(2, Math.floor((w - 20) / 22));
    const rows = Math.min(7, Math.floor((h - 40) / 28));
    for (let r = 0; r < rows; r += 1) {
      const wy = topY + 18 + r * 26;
      for (let c = 0; c < cols; c += 1) {
        if (((i + r + c) % 3) === 0) continue;
        const wx = x + 12 + c * 22;
        farWinD += `M${wx} ${wy}h11v12h-11z`;
      }
    }
  });
  if (farWinD) {
    far.appendChild(el('path', { class: 'far-win', d: farWinD }));
  }
  bg.appendChild(far);

  // Midground layered cut-paper hills right behind the building & street
  const hillsD = `M-900,${hillY} Q-500,${hillY - 36} -100,${hillY - 12} T700,${hillY - 26} T1500,${hillY - 10} T1980,${hillY - 20} L1980,${streetY + 24} L-900,${streetY + 24} Z`;
  const hillsTopD = `M-900,${hillY} Q-500,${hillY - 36} -100,${hillY - 12} T700,${hillY - 26} T1500,${hillY - 10} T1980,${hillY - 20}`;
  bg.appendChild(el('path', { d: hillsD, fill: P.navyDeep, opacity: 0.22, transform: 'translate(0 6)' }));
  bg.appendChild(el('path', { class: 'sb-hills', d: hillsD }));
  bg.appendChild(el('path', { d: hillsTopD, fill: 'none', stroke: P.tealSoft, 'stroke-width': 1.3, opacity: 0.36 }));

  // Day/evening drifting cut-paper clouds (lineless with crisp diagonal cast shadow)
  const daySky = el('g', { class: 'sky-day' });
  const cloudSpecs = [
    { offsetY: 260, dur: 48, delay: -10, op: 0.96, s: 1.0 },
    { offsetY: 360, dur: 58, delay: -22, op: 0.94, s: 1.15 },
    { offsetY: 210, dur: 52, delay: -34, op: 0.94, s: 0.95 },
    { offsetY: 465, dur: 54, delay: -12, op: 0.92, s: 1.25 },
    { offsetY: 545, dur: 66, delay: -28, op: 0.86, s: 1.1 },
    { offsetY: 610, dur: 74, delay: -16, op: 0.82, s: 1.0 },
  ];
  const span = bounds.width + 520;
  cloudSpecs.forEach((cs) => {
    const cy = streetY - cs.offsetY;
    const wrap = el('g', { transform: `translate(-220 ${cy})` });
    const drift = el('g', {
      class: 'fx-cloud',
      style: `--go:${span}px;--t:${cs.dur}s;--d:${cs.delay}s`,
    });
    const puff = el('g', { transform: `scale(${cs.s})` });
    puff.appendChild(f('M4 5q5-18 24-14 11-20 32-7 20-2 18 21z', P.shadowSoft, { opacity: 0.17 }));
    puff.appendChild(f('M0 0q5-18 24-14 11-20 32-7 20-2 18 21z', '#F4EFE4', { opacity: cs.op }));
    puff.appendChild(f('M7 -1q5-13 20-10 9-15 26-5 15-1 14 15z', P.paperWhite, { opacity: cs.op }));
    drift.appendChild(puff);
    wrap.appendChild(drift);
    daySky.appendChild(wrap);
  });
  bg.appendChild(daySky);

  // Night crescent moon + layered paper stars (4-point diamonds + crisp dots)
  const nightSky = el('g', { class: 'sky-night' });
  const moonX = Math.max(88, Math.min(bounds.width - 96, 220));
  const moonY = streetY - 540;
  nightSky.appendChild(el('circle', { cx: moonX + 3, cy: moonY + 1, r: 24, fill: '#2B4B6B', opacity: 0.35 }));
  nightSky.appendChild(f(`M${moonX} ${moonY - 14}a14 14 0 1 0 13 19a11 11 0 1 1-13-19z`, '#FFF3B8', { opacity: 0.96 }));
  for (let i = 0; i < 24; i += 1) {
    const sx = visRng.int(-140, bounds.width + 140);
    const sy = visRng.int(streetY - 680, Math.max(80, streetY - 220));
    if (i % 5 === 0) {
      const r = 4.2;
      nightSky.appendChild(f(`M${sx} ${sy - r}L${sx + 1.4} ${sy - 1.4}L${sx + r} ${sy}L${sx + 1.4} ${sy + 1.4}L${sx} ${sy + r}L${sx - 1.4} ${sy + 1.4}L${sx - r} ${sy}L${sx - 1.4} ${sy - 1.4}Z`, '#FFF6C8', { opacity: 0.92 }));
    } else {
      nightSky.appendChild(circle(sx, sy, visRng.chance(0.45) ? 2.2 : 1.4, '#FFF6C8', null, 0));
    }
  }
  bg.appendChild(nightSky);

  return bg;
}

/**
 * L1: Full-bleed Shadowbox street & ground (x="-3000" width="6000", stays Live SVG, never baked)
 * + dynamic flanking trees & street lamps anchored to bX and bX + buildingW.
 */
export function buildStreetLayer(bounds, streetY, streetH, bX = 30) {
  const street = el('g', { class: 'layer-street', 'pointer-events': 'none' });
  const bRight = bX + bounds.buildingW;

  // Deep Shadowbox navy ground below road
  street.appendChild(el('rect', {
    class: 'street-earth',
    x: -3000,
    y: streetY,
    width: 6000,
    height: 4000,
    fill: P.navyDeep,
  }));

  // Cut-paper sidewalk 0..40 with paving joints, curb bevel & cast shadow onto road
  street.appendChild(el('rect', {
    class: 'street-sidewalk',
    x: -3000,
    y: streetY,
    width: 6000,
    height: 40,
    fill: '#DCD2BE',
  }));
  // Subtle sidewalk top-strip tile band
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY + 4,
    width: 6000,
    height: 11,
    fill: '#E5DCC8',
    opacity: 0.6,
  }));
  let jointD = '';
  let jointHiD = '';
  for (let x = -240; x <= bounds.width + 260; x += 64) {
    jointD += `M${x} ${streetY}v35`;
    jointHiD += `M${x + 1.2} ${streetY + 2}v32`;
  }
  street.appendChild(l(jointD, '#B9AD96', 1.1));
  street.appendChild(l(jointHiD, '#EFE7D6', 0.9, { opacity: 0.65 }));
  // Layered curbstone + highlight rim
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY + 34,
    width: 6000,
    height: 6,
    fill: '#AFA088',
  }));
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY + 34,
    width: 6000,
    height: 1.4,
    fill: '#EFE8D8',
    opacity: 0.72,
  }));
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY,
    width: 6000,
    height: 2.5,
    fill: P.shadowSoft,
    opacity: 0.26,
  }));

  // Shadowbox dark slate asphalt road 40..92
  street.appendChild(el('rect', {
    class: 'street-asphalt',
    x: -3000,
    y: streetY + 40,
    width: 6000,
    height: 52,
    fill: '#2E3C4F',
  }));
  // Crisp curb cast shadow on top edge of road
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY + 40,
    width: 6000,
    height: 4.5,
    fill: P.shadowDeep,
    opacity: 0.34,
  }));
  // Subtle road lane edge lines
  street.appendChild(el('rect', { x: -3000, y: streetY + 45, width: 6000, height: 1.2, fill: '#4B5E75', opacity: 0.45 }));
  street.appendChild(el('rect', { x: -3000, y: streetY + 87, width: 6000, height: 1.2, fill: '#4B5E75', opacity: 0.4 }));
  // Zebra crosswalk stripes near Soi 9 entrance (left of F1 doorway)
  const crossX = bX + 6;
  for (let i = 0; i < 4; i += 1) {
    street.appendChild(el('rect', {
      x: crossX,
      y: streetY + 46 + i * 11,
      width: 28,
      height: 6,
      rx: 1,
      fill: '#E5DFD0',
      opacity: 0.38,
    }));
  }
  // Miniature paper-cut manhole cover & storm drain grate
  const mhX = bX + Math.round(bounds.buildingW * 0.46);
  street.appendChild(el('ellipse', { cx: mhX + 1.5, cy: streetY + 55.5, rx: 11, ry: 4.4, fill: P.shadowDeep, opacity: 0.3 }));
  street.appendChild(el('ellipse', { cx: mhX, cy: streetY + 54.5, rx: 10.5, ry: 4.2, fill: '#3E4F66' }));
  street.appendChild(el('ellipse', { cx: mhX, cy: streetY + 54.5, rx: 7.2, ry: 2.7, fill: 'none', stroke: '#556B85', 'stroke-width': 1 }));
  const grateX = bX + Math.round(bounds.buildingW * 0.72);
  street.appendChild(el('rect', { x: grateX, y: streetY + 41.5, width: 22, height: 5.5, rx: 1, fill: '#1D2938' }));
  street.appendChild(l(`M${grateX + 4} ${streetY + 42}v4.5M${grateX + 9} ${streetY + 42}v4.5M${grateX + 14} ${streetY + 42}v4.5M${grateX + 18} ${streetY + 42}v4.5`, '#4B5E75', 1.2));

  // Yellow dashed centerline at y = streetY + 66
  street.appendChild(el('path', {
    class: 'street-dash',
    d: `M-3000 ${streetY + 66}h6000`,
    fill: 'none',
    stroke: P.mustard,
    'stroke-width': 3,
    'stroke-dasharray': '28 20',
  }));

  // Lower verge 92..streetH
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY + 92,
    width: 6000,
    height: Math.max(12, streetH - 92),
    fill: '#1B2A40',
  }));
  street.appendChild(el('rect', { x: -3000, y: streetY + 92, width: 6000, height: 2, fill: '#3A5370', opacity: 0.45 }));

  // Shadow Box stacked cardstock underground earth strata (behind B1-B3, zero blur/filter)
  const earthStrata = [
    { y: streetY + 128, amp: 14, fill: '#192C44', rim: '#3E6C84', rimOp: 0.42, shOp: 0.28 },
    { y: streetY + 206, amp: 18, fill: '#14243A', rim: '#325B72', rimOp: 0.38, shOp: 0.30 },
    { y: streetY + 294, amp: 16, fill: '#101D30', rim: '#284A60', rimOp: 0.34, shOp: 0.32 },
    { y: streetY + 392, amp: 20, fill: '#0C1626', rim: '#1F3A4D', rimOp: 0.30, shOp: 0.34 },
  ];
  for (const st of earthStrata) {
    const topD = `M-3000,${st.y} Q-2200,${st.y - st.amp} -1400,${st.y + 4} T200,${st.y - st.amp + 4} T1800,${st.y + 6} T3000,${st.y - 6}`;
    const fillD = `${topD} L3000,${streetY + 3600} L-3000,${streetY + 3600} Z`;
    street.appendChild(el('path', { d: fillD, fill: P.shadowDeep, opacity: st.shOp, transform: 'translate(0 -6)' }));
    street.appendChild(el('path', { class: 'sb-earth-strata', d: fillD, fill: st.fill }));
    street.appendChild(el('path', { d: topD, fill: 'none', stroke: st.rim, 'stroke-width': 1.3, opacity: st.rimOp }));
  }

  // Subtle subterranean papercut diorama details (pipes, stones, tree roots — low-contrast behind B1-B3)
  const subG = el('g', { class: 'sb-earth-details', opacity: 0.55 });
  // Municipal water main pipe running horizontally in upper stratum
  const pipeY = streetY + 158;
  subG.appendChild(el('rect', { x: -400, y: pipeY + 3, width: bounds.width + 800, height: 11, fill: P.shadowDeep, opacity: 0.45 }));
  subG.appendChild(el('rect', { x: -400, y: pipeY, width: bounds.width + 800, height: 10, fill: '#223B54' }));
  subG.appendChild(el('rect', { x: -400, y: pipeY + 1.5, width: bounds.width + 800, height: 2.2, fill: '#3B627E', opacity: 0.65 }));
  for (let px = -120; px <= bounds.width + 220; px += 140) {
    subG.appendChild(el('rect', { x: px, y: pipeY - 2, width: 8, height: 14, rx: 1.5, fill: '#2B4A66' }));
    subG.appendChild(el('rect', { x: px + 1.5, y: pipeY - 1, width: 2, height: 12, fill: '#4A7694', opacity: 0.5 }));
  }
  // Layered papercut subterranean pebble/rock pockets across strata
  const rockSpecs = [
    [bX + 46, streetY + 236, 22, 9],
    [bX + 188, streetY + 260, 16, 7],
    [bX + 340, streetY + 228, 26, 10],
    [bX + 510, streetY + 252, 18, 7.5],
    [bX + 112, streetY + 334, 28, 11],
    [bX + 295, streetY + 354, 20, 8],
    [bX + 448, streetY + 326, 24, 9.5],
    [bX + 620, streetY + 342, 18, 7],
  ];
  for (const [rx, ry, rw, rh] of rockSpecs) {
    subG.appendChild(el('ellipse', { cx: rx + 2, cy: ry + 2.5, rx: rw / 2, ry: rh / 2, fill: P.shadowDeep, opacity: 0.5 }));
    subG.appendChild(el('ellipse', { cx: rx, cy: ry, rx: rw / 2, ry: rh / 2, fill: '#1F3750' }));
    subG.appendChild(el('path', {
      d: `M${rx - rw * 0.34} ${ry - rh * 0.2}Q${rx} ${ry - rh * 0.48} ${rx + rw * 0.32} ${ry - rh * 0.18}`,
      fill: 'none',
      stroke: '#3B637D',
      'stroke-width': 1.1,
      opacity: 0.6,
    }));
  }
  // Subtle curved tree roots under flanking trees
  const drawRoots = (tx) => {
    subG.appendChild(el('path', {
      d: `M${tx} ${streetY + 94}q-10 18-26 30M${tx} ${streetY + 94}q4 22-8 42M${tx + 2} ${streetY + 94}q14 16 24 28`,
      fill: 'none',
      stroke: '#29445E',
      'stroke-width': 2.4,
      'stroke-linecap': 'round',
    }));
  };
  drawRoots(bX - 72);
  drawRoots(bRight + 52);
  street.appendChild(subG);

  // Layered lineless Shadowbox trees flanking the building (anchored dynamically to bX and bRight)
  const drawTree = (tx) => {
    const tg = at(tx, streetY + 14, 1, [
      el('ellipse', { cx: 2, cy: 2, rx: 16, ry: 4, fill: P.shadowSoft, opacity: 0.24 }),
      paperShape(R(-3.2, -25, 6.4, 26), P.woodDark, { shadow: 1, rim: false }),
      paperShape(R(-1.2, -24, 2.2, 23), P.woodWarm, { shadow: 0, rim: false }),
      paperShape(C(0, -35, 18), '#2E6F64', { shadow: 2, rim: true, rimColor: P.leafLight, rimOpacity: 0.5 }),
      paperShape(C(-6, -40, 11), P.leafDark, { shadow: 1, rim: false }),
      paperShape(C(6, -32, 9.5), P.leafDark, { shadow: 0, rim: false }),
      paperShape(C(-7, -43, 6.5), P.leafLight, { shadow: 0, rim: false }),
    ]);
    street.appendChild(tg);
  };
  drawTree(bX - 72);
  drawTree(bRight + 52);

  // Classic Thai red postbox (ตู้ไปรษณีย์แดง) tucked on right sidewalk
  const pbX = bRight + 32;
  const pbG = el('g', { class: 'street-postbox', transform: `translate(${pbX} ${streetY + 18})` });
  pbG.appendChild(el('ellipse', { cx: 1.5, cy: 1.5, rx: 7, ry: 2.2, fill: P.shadowSoft, opacity: 0.24 }));
  pbG.appendChild(paperShape(RR(-5, -24, 10, 24, 3), P.coral, { shadow: 2, rim: true, rimColor: '#F5A9B0', rimOpacity: 0.6 }));
  pbG.appendChild(paperShape(RR(-6.5, -26, 13, 4.5, 2), P.coralDark, { shadow: 1 }));
  pbG.appendChild(el('rect', { x: -3.2, y: -19, width: 6.4, height: 2, rx: 0.6, fill: P.navyDeep }));
  pbG.appendChild(el('rect', { x: -3.2, y: -14, width: 6.4, height: 4.5, rx: 0.8, fill: P.creamCore, opacity: 0.9 }));
  street.appendChild(pbG);

  // Street lamp poles (left & right; night cones rendered in #layer-live-fx)
  const drawLampPole = (lx, dir = 1) => {
    const lg = el('g', { class: 'street-lamp', transform: `translate(${lx} ${streetY + 18})` });
    lg.appendChild(paperShape(RR(-5, -5, 10, 5.5, 1.5), P.tealDark, { shadow: 1, rim: false }));
    lg.appendChild(paperShape(R(-2.5, -82, 5, 80), P.navyDeep, { shadow: 2, rim: true, rimColor: P.rimFrame }));
    lg.appendChild(paperShape(R(dir > 0 ? 0 : -16, -80, 16, 4.8), P.navyDeep, { shadow: 1, rim: false }));
    lg.appendChild(paperShape(`M${dir * 12 - 7} -76h14l-2-4h-10z`, P.tealDark, { shadow: 1, rim: false }));
    lg.appendChild(el('rect', { x: dir * 12 - 5, y: -76, width: 10, height: 5.5, rx: 2, fill: '#FFF3B8' }));
    street.appendChild(lg);
  };
  drawLampPole(bX - 102, 1);
  drawLampPole(bRight + 22, -1);

  return street;
}

/**
 * Live FX Layer (#layer-live-fx, pointer-events: none):
 * - Sidewalk foreground actor container (#street-actors-layer)
 * - Street lamp night cones (.lamp-cone)
 * - Animated steam wisps (.waft) for F1 laundry & noodle shops
 * - Seasonal lightweight FX: slanted rain streaks (#fx-rain) & rooftop festival bunting (#fx-bunting)
 */
export function buildLiveFxLayer(bounds, streetY, bX, state, slotLeftX, floorTopY) {
  const fx = el('g', { id: 'layer-live-fx', 'pointer-events': 'none' });
  const bRight = bX + bounds.buildingW;
  const bTop = 96; // DIM.roofH (86) + 10

  // 0. Sidewalk foreground actor container (in front of L5 facade so street walkers are never occluded)
  fx.appendChild(el('g', { id: 'street-actors-layer', 'pointer-events': 'none' }));

  // 1. Night street lamp cones
  const addCone = (lx, dir) => {
    fx.appendChild(el('path', {
      class: 'lamp-cone',
      d: `M${lx + dir * 12 - 5} ${streetY - 56}h10l26 76h-62z`,
      fill: 'url(#grad-lamp-cone)',
    }));
  };
  addCone(bX - 102, 1);
  addCone(bRight + 22, -1);

  // 2. Animated steam wisps (.waft) for F1 coin_laundry, vending_noodle, and cafe
  const f1 = (state?.floors || []).find((fl) => fl.floor === 1);
  const f1Y = floorTopY(state, 1);
  if (f1 && Array.isArray(f1.amenities)) {
    f1.amenities.forEach((aId, slotIdx) => {
      if (!aId) return;
      const ax = slotLeftX(slotIdx);
      if (aId === 'coin_laundry') {
        fx.appendChild(smoke(ax + 36, f1Y + 44, 2, '#FFFDF7'));
      } else if (aId === 'vending_noodle') {
        fx.appendChild(smoke(ax + 82, f1Y + 52, 2, '#FFF6E6'));
      } else if (aId === 'cafe') {
        // Steaming coffee cup on counter + crisp high-contrast steam wisps (.waft.fx-cafe-waft) clear of signboard
        const cafeFx = el('g', { class: 'fx-cafe-steam', 'pointer-events': 'none' });
        // Flat papercraft hot coffee cup resting on front wooden counter (y = f1Y + 66)
        cafeFx.appendChild(paperShape(RR(ax + 93, f1Y + 56, 16, 11, 2.5), P.paperWhite, { shadow: 1 }));
        cafeFx.appendChild(el('path', {
          d: `M${ax + 109} ${f1Y + 58.5}q5 0 5 3t-5 3`,
          fill: 'none',
          stroke: P.paperWhite,
          'stroke-width': 2,
          'stroke-linecap': 'round',
        }));
        cafeFx.appendChild(el('rect', {
          x: ax + 95,
          y: f1Y + 60,
          width: 12,
          height: 3.5,
          rx: 1,
          fill: P.coralDark,
        }));
        const steamOffsets = [
          { dx: 95, dy: 53, delay: -0.2 },
          { dx: 102, dy: 51, delay: -1.05 },
          { dx: 109, dy: 53, delay: -1.85 },
        ];
        for (const s of steamOffsets) {
          const wispWrap = el('g', { transform: `translate(${ax + s.dx} ${f1Y + s.dy})` });
          wispWrap.appendChild(el('path', {
            class: 'waft fx-cafe-waft',
            style: `--delay:${s.delay.toFixed(2)}s`,
            d: 'M0 0q-4.5-4.5 0-9.5t0-9.5q4.5 4.5 1.5 9.5T3 0z',
            fill: '#FFFDF7',
            stroke: P.navyDeep,
            'stroke-opacity': 0.55,
            'stroke-width': 1.05,
          }));
          cafeFx.appendChild(wispWrap);
        }
        fx.appendChild(cafeFx);
      }
    });
  }

  // 2b. Living rooftop props in #layer-live-fx (zero rebake delta):
  // - Hanging clothes on rooftop drying_deck (sways gently; faster in rainy season)
  const rItems = Array.isArray(state?.communal?.R) ? state.communal.R : [];
  const deckY = bTop - 16;
  for (const item of rItems) {
    if (!item || item.id !== 'drying_deck') continue;
    const slots = Math.max(1, item.slots || 2);
    const ix = slotLeftX(item.startSlot || 0) + 4;
    const iw = slots * 148 - 8;
    const laundryG = el('g', {
      class: 'fx-laundry-group',
      transform: `translate(${ix} ${deckY - 56})`,
      'pointer-events': 'none',
    });
    const clothColors = [P.mustard, P.paperWhite, P.coral, P.tealSoft, P.peach, P.leafLight];
    for (let cx = 24, idx = 0; cx < iw - 28; cx += 24, idx += 1) {
      const piece = el('g', {
        class: 'fx-laundry-piece',
        style: `--laundry-d:${(-0.35 * (idx % 5)).toFixed(2)}s`,
      });
      piece.appendChild(paperShape(RR(cx, 17, 15, 16, 2), clothColors[idx % clothColors.length], { shadow: 1 }));
      laundryG.appendChild(piece);
    }
    fx.appendChild(laundryG);
  }

  // - v0.3.16: Live FX for mookata_deck (BBQ .waft smoke + warm papercut string lights) & koi_stargaze (water glint)
  for (const item of rItems) {
    if (!item) continue;
    const slots = Math.max(1, item.slots || 2);
    const ix = slotLeftX(item.startSlot || 0) + 4;
    const iw = slots * 148 - 8;
    if (item.id === 'mookata_deck') {
      const mkFx = el('g', {
        class: 'fx-mookata-deck',
        transform: `translate(${ix} ${deckY - 56})`,
        'pointer-events': 'none',
      });
      // Warm papercut string-light bulbs along top wire (opacity-only, zero blur)
      for (let lx = 26, bi = 0; lx < iw - 22; lx += 30, bi += 1) {
        mkFx.appendChild(el('circle', {
          class: 'fx-neon-bulb',
          cx: lx,
          cy: 18 + (bi % 2) * 2,
          r: 2.6,
          fill: '#FFE594',
          style: `--bulb-d:${(-0.3 * (bi % 4)).toFixed(2)}s`,
        }));
      }
      // Subtle BBQ steam wisps rising from tabletop pans
      const panXs = [Math.round(iw * 0.3), Math.round(iw * 0.68)];
      panXs.forEach((px, idx) => {
        const wispWrap = el('g', { transform: `translate(${px} 36)` });
        wispWrap.appendChild(el('path', {
          class: 'waft fx-cafe-waft',
          style: `--delay:${(-0.6 - idx * 0.85).toFixed(2)}s`,
          d: 'M0 0q-4-4 0-8.5t0-8.5q4 4 1.5 8.5T3 0z',
          fill: '#FFFDF7',
          stroke: P.navyDeep,
          'stroke-opacity': 0.45,
          'stroke-width': 1,
        }));
        mkFx.appendChild(wispWrap);
      });
      fx.appendChild(mkFx);
    } else if (item.id === 'koi_stargaze') {
      const koiFx = el('g', {
        class: 'fx-koi-pond',
        transform: `translate(${ix} ${deckY - 56})`,
        'pointer-events': 'none',
      });
      for (let rx = 38, ri = 0; rx < iw - 44; rx += 46, ri += 1) {
        koiFx.appendChild(el('ellipse', {
          class: 'fx-neon-bulb',
          cx: rx,
          cy: 43,
          rx: 9,
          ry: 2.2,
          fill: 'none',
          stroke: '#FFFDF7',
          'stroke-width': 1.2,
          style: `--bulb-d:${(-0.4 * (ri % 3)).toFixed(2)}s`,
        }));
      }
      fx.appendChild(koiFx);
    }
  }

  // - Beckoning paw for Giant Lucky Cat (body stays razor-sharp in Baked L5)
  const pp = state?.prestigeProps || {};
  const baseRoofY = bTop - 16;
  const signWRef = Math.min(260, bounds.buildingW - 180);
  const signXRef = bX + (bounds.buildingW - signWRef) / 2;
  if (pp.luckyCat) {
    const catX = signXRef + signWRef + 24;
    const catY = baseRoofY;
    const pawG = el('g', {
      class: 'fx-lucky-cat-paw',
      'data-prop-fx': 'luckyCatPaw',
      'pointer-events': 'none',
    });
    pawG.appendChild(paperShape(RR(catX + 10, catY - 38, 8, 16, 4), '#FFFDF7', { shadow: 1 }));
    fx.appendChild(pawG);
  }

  // - Stepped opacity-only chase bulbs around customSign (120k neon signboard, zero blur/filter)
  if (pp.customSign) {
    const neonW = Math.min(296, bounds.buildingW - 180);
    const neonX = bX + (bounds.buildingW - neonW) / 2;
    const neonY = bTop - 102;
    const neonH = 38;
    const bulbsG = el('g', {
      class: 'fx-neon-bulbs',
      'data-prop-fx': 'customSignBulbs',
      'pointer-events': 'none',
    });
    const bulbCount = Math.max(6, Math.floor(neonW / 32));
    for (let i = 0; i < bulbCount; i += 1) {
      const bx = Math.round(neonX + 12 + (i * (neonW - 24)) / Math.max(1, bulbCount - 1));
      const dTop = (-0.25 * (i % 4)).toFixed(2);
      const dBot = (-0.25 * ((i + 2) % 4)).toFixed(2);
      bulbsG.appendChild(el('circle', {
        class: 'fx-neon-bulb',
        cx: bx,
        cy: neonY + 3,
        r: 2.3,
        fill: '#FFE594',
        style: `--bulb-d:${dTop}s`,
      }));
      bulbsG.appendChild(el('circle', {
        class: 'fx-neon-bulb',
        cx: bx,
        cy: neonY + neonH - 3,
        r: 2.3,
        fill: '#FFE594',
        style: `--bulb-d:${dBot}s`,
      }));
    }
    fx.appendChild(bulbsG);
  }

  // 3. Seasonal Rain Streaks (#fx-rain, toggled via display without rebuilding #world)
  const rainG = el('g', { id: 'fx-rain', class: 'fx-rain-layer', display: 'none', 'pointer-events': 'none' });
  const rainSpan = bounds.buildingW + 260;
  const rainStartX = bX - 120;
  const rainTopY = Math.max(0, bTop - 80);
  const rainHeight = Math.max(320, streetY - rainTopY + 70);
  for (let i = 0; i < 20; i += 1) {
    const rx = Math.round(rainStartX + ((i * 53) % rainSpan));
    const ry = Math.round(rainTopY + ((i * 71) % Math.max(120, rainHeight - 60)));
    const len = 18 + (i % 3) * 8;
    const delay = (-0.15 * (i % 10)).toFixed(2);
    const dur = (0.78 + (i % 4) * 0.14).toFixed(2);
    rainG.appendChild(el('line', {
      class: 'fx-rain-drop',
      x1: rx,
      y1: ry,
      x2: rx - 7,
      y2: ry + len,
      stroke: '#CFEBF7',
      'stroke-width': i % 3 === 0 ? 1.8 : 1.3,
      'stroke-linecap': 'round',
      opacity: i % 2 === 0 ? 0.65 : 0.45,
      style: `--rain-d:${delay}s;--rain-t:${dur}s`,
    }));
  }
  fx.appendChild(rainG);

  // 4. Rooftop Festival Paper-Cut Bunting (#fx-bunting, toggled via display during festivals)
  const buntG = el('g', { id: 'fx-bunting', class: 'fx-bunting-layer', display: 'none', 'pointer-events': 'none' });
  const ropeY = bTop - 2;
  const ropeSpan = bounds.buildingW;
  const ropePath = `M${bX - 4} ${ropeY}Q${bX + ropeSpan * 0.25} ${ropeY + 12} ${bX + ropeSpan * 0.5} ${ropeY + 4}Q${bX + ropeSpan * 0.75} ${ropeY + 12} ${bRight + 4} ${ropeY}`;
  buntG.appendChild(el('path', { d: ropePath, fill: 'none', stroke: P.creamCore, 'stroke-width': 1.4, opacity: 0.9 }));
  const flagCols = [P.coral, P.mustard, P.tealSoft, P.paperWhite, '#F4A261'];
  const flagCount = Math.max(10, Math.floor(ropeSpan / 34));
  for (let i = 0; i < flagCount; i += 1) {
    const t = (i + 0.5) / flagCount;
    const fxPos = Math.round(bX + t * ropeSpan);
    const sag = Math.sin(t * Math.PI * 2) > 0 ? Math.round(Math.sin(t * Math.PI * 2) * 5) : Math.round(Math.abs(Math.sin(t * Math.PI * 2)) * 5);
    const fyPos = ropeY + 3 + sag;
    const col = flagCols[i % flagCols.length];
    const flag = el('polygon', {
      class: 'fx-bunting-flag',
      points: `${fxPos - 7},${fyPos} ${fxPos + 7},${fyPos} ${fxPos},${fyPos + 13}`,
      fill: col,
      style: `--bunt-d:${(-0.2 * (i % 5)).toFixed(2)}s`,
    });
    buntG.appendChild(flag);
  }
  fx.appendChild(buntG);

  // 4b. Sidewalk Paper-Cut Lottery Stall (Zero Rebake — visible only during lottery_frenzy!)
  const isLotteryNow = state?.majorEvent?.id === 'lottery_frenzy';
  const stallX = bX - 78;
  const stallY = streetY + 18;
  const lotteryStall = el('g', {
    id: 'fx-lottery-stall',
    transform: `translate(${stallX} ${stallY})`,
    display: isLotteryNow ? 'inline' : 'none',
    'pointer-events': 'none',
  });
  // Shadow + folding wooden legs
  lotteryStall.appendChild(el('ellipse', { cx: 18, cy: 2, rx: 19, ry: 4, fill: P.shadowSoft, opacity: 0.24 }));
  lotteryStall.appendChild(l('M6 0L12 -22M30 0L24 -22', P.woodDark, 2.4));
  // Tilted display board + stacked pastel lottery tickets (yellow, coral-pink, mint-cyan)
  lotteryStall.appendChild(paperShape(RR(2, -38, 32, 22, 3), P.woodWarm, { shadow: 2, rim: true, rimColor: P.woodLight }));
  const ticketPalette = [P.mustard, '#F7B7C0', '#9ADCE6', '#F7B7C0', P.mustard, '#9ADCE6'];
  for (let ti = 0; ti < 6; ti += 1) {
    const col = ti % 3;
    const row = Math.floor(ti / 3);
    lotteryStall.appendChild(el('rect', {
      x: 5 + col * 9.5,
      y: -35 + row * 9,
      width: 7.5,
      height: 7,
      rx: 1,
      fill: ticketPalette[ti],
      stroke: P.paperWhite,
      'stroke-width': 0.9,
    }));
  }
  // Mini red-cream paper header tag
  lotteryStall.appendChild(paperShape(RR(4, -48, 28, 10, 2.5), P.coral, { shadow: 1, rim: true, rimColor: P.paperWhite }));
  lotteryStall.appendChild(thaiLabel(18, -40.5, 'สลาก', { size: 12, fill: P.paperWhite, weight: 900 }));
  fx.appendChild(lotteryStall);

  // Helper: 3-Layer Stacked / Layered Billboard Cut-Paper Cloud (Zero blur/filter, GPU transform only)
  const buildStackedBillboardPuff = (cx, cy, r, colors, phaseDelay = 0, extraClass = '') => {
    const g = el('g', {
      class: extraClass ? `fx-billboard-puff ${extraClass}` : 'fx-billboard-puff',
      transform: `translate(${cx} ${cy})`,
    });
    const layers = [
      { cls: 'is-back', rx: r * 1.18, ry: r * 0.82, dy: 2, fill: colors[0], op: 0.72, d: phaseDelay },
      { cls: 'is-mid', rx: r * 0.92, ry: r * 0.68, dy: 0, fill: colors[1], op: 0.88, d: phaseDelay - 0.35 },
      { cls: 'is-front', rx: r * 0.64, ry: r * 0.48, dy: -2, fill: colors[2], op: 0.96, d: phaseDelay - 0.7 },
    ];
    for (const ly of layers) {
      const puff = el('path', {
        class: `fx-bb-layer ${ly.cls}`,
        d: `M${-ly.rx} ${ly.dy} Q${-ly.rx * 0.55} ${ly.dy - ly.ry * 1.35} ${ly.rx * 0.08} ${ly.dy - ly.ry * 0.88} T${ly.rx} ${ly.dy} Q0 ${ly.dy + ly.ry * 0.62} ${-ly.rx} ${ly.dy} Z`,
        fill: ly.fill,
        opacity: ly.op,
        style: `--bb-d:${ly.d.toFixed(2)}s`,
      });
      g.appendChild(puff);
    }
    return g;
  };

  // 4c. White Edition FX #1: Paper-Cut Pha Pa Merit Tree + F1 Gold-Cream Garland (Zero Rebake!)
  const isPhaPaNow = state?.majorEvent?.id === 'pha_pa_unity';
  const phaPaTree = el('g', {
    id: 'fx-phapa-tree',
    display: isPhaPaNow ? 'inline' : 'none',
    'pointer-events': 'none',
  });
  // Gold & cream triangular bunting strung across F1 front overhang
  const phapaSpan = Math.min(bounds.buildingW, 280);
  const phapaRopeY = streetY - 78;
  phaPaTree.appendChild(el('path', {
    d: `M${bX + 4} ${phapaRopeY} Q${bX + phapaSpan * 0.5} ${phapaRopeY + 12} ${bX + phapaSpan - 4} ${phapaRopeY}`,
    fill: 'none',
    stroke: P.paperWhite,
    'stroke-width': 1.4,
  }));
  const phapaFlagCols = [P.mustard, P.paperWhite, '#F6D063', P.tealSoft];
  const phapaFlagCount = Math.max(7, Math.floor(phapaSpan / 30));
  for (let pi = 0; pi < phapaFlagCount; pi += 1) {
    const t = (pi + 0.5) / phapaFlagCount;
    const px = Math.round(bX + 6 + t * (phapaSpan - 12));
    const sag = Math.round(Math.sin(t * Math.PI) * 6);
    const py = phapaRopeY + 2 + sag;
    phaPaTree.appendChild(el('polygon', {
      class: 'fx-bunting-flag',
      points: `${px - 5.5},${py} ${px + 5.5},${py} ${px},${py + 10}`,
      fill: phapaFlagCols[pi % phapaFlagCols.length],
      style: `--bunt-d:${(-0.18 * (pi % 4)).toFixed(2)}s`,
    }));
  }
  // Merit tree pot & money branches centered on front sidewalk (in front of F1 slot 1, clear of 99/1 door & road!)
  const treeG = el('g', { transform: `translate(${bX + 76} ${streetY + 18})` });
  treeG.appendChild(el('ellipse', { cx: 18, cy: 2, rx: 16, ry: 3.8, fill: P.shadowSoft, opacity: 0.24 }));
  // Stacked terracotta merit pot + gold rim
  treeG.appendChild(paperShape('M8 -16 H28 L25 0 H11 Z', P.coral, { shadow: 1.5, rim: true, rimColor: P.paperWhite }));
  treeG.appendChild(paperShape(RR(6, -20, 24, 5, 2), P.mustard, { shadow: 1, rim: true, rimColor: P.paperWhite }));
  // Bamboo stem + branches + swaying banknotes
  const branchG = el('g', { class: 'fx-phapa-sway' });
  branchG.appendChild(l('M18 -19 V-50 M18 -30 L7 -39 M18 -30 L29 -39 M18 -40 L9 -47 M18 -40 L27 -47', P.woodDark, 2.2));
  const bills = [
    { x: 2, y: -44, rot: -16, fill: '#4E9A7A' },
    { x: 25, y: -44, rot: 16, fill: P.coral },
    { x: 4, y: -53, rot: -10, fill: '#6DA8B0' },
    { x: 23, y: -53, rot: 10, fill: P.mustard },
    { x: 13, y: -46, rot: -6, fill: '#4E9A7A' },
  ];
  for (const b of bills) {
    branchG.appendChild(el('rect', {
      x: b.x,
      y: b.y,
      width: 9,
      height: 6,
      rx: 1,
      fill: b.fill,
      stroke: P.paperWhite,
      'stroke-width': 0.9,
      transform: `rotate(${b.rot} ${b.x + 4.5} ${b.y + 3})`,
    }));
  }
  // Golden Bodhi/marigold top finial
  branchG.appendChild(el('polygon', { points: '18,-62 24,-54 18,-47 12,-54', fill: P.mustard }));
  branchG.appendChild(el('circle', { cx: 18, cy: -54, r: 2.2, fill: P.paperWhite }));
  treeG.appendChild(branchG);
  // 3-Layer Stacked Billboard festive marigold sparkle puffs drifting above the merit tree
  treeG.appendChild(buildStackedBillboardPuff(18, -68, 6.2, ['#F2C14E', '#FCE49E', '#FFFDF7'], 0, 'is-festive'));
  // Crisp paper tag on pot
  treeG.appendChild(paperShape(RR(2, -13, 32, 11, 2.5), P.paperWhite, { shadow: 1 }));
  treeG.appendChild(thaiLabel(18, -5.5, 'ผ้าป่า', { size: 12, fill: P.coral, weight: 900 }));
  phaPaTree.appendChild(treeG);
  fx.appendChild(phaPaTree);

  // 4d. White Edition FX #2: Soi 9 Sidewalk Market Booths, Fairy Lights & 3-Layer Grill Smoke (Zero Rebake!)
  const isMarketNow = state?.majorEvent?.id === 'alley_market' && state?.majorEvent?.outcome !== 'declined';
  const alleyMarket = el('g', {
    id: 'fx-alley-market',
    display: isMarketNow ? 'inline' : 'none',
    'pointer-events': 'none',
  });
  const drawMarketBooth = (mx, my, tagText, accentCol, withGrillSmoke = false) => {
    const booth = el('g', { transform: `translate(${mx} ${my})` });
    booth.appendChild(el('ellipse', { cx: 28, cy: 2, rx: 30, ry: 4.5, fill: P.shadowSoft, opacity: 0.24 }));
    // Wood poles + warm paper counter
    booth.appendChild(l('M6 0 V-38 M50 0 V-38', P.woodDark, 2.6));
    booth.appendChild(paperShape(RR(2, -20, 52, 20, 2.5), P.woodWarm, { shadow: 1.5, rim: true, rimColor: P.woodLight }));
    booth.appendChild(el('rect', { x: 2, y: -20, width: 52, height: 5, rx: 1.5, fill: P.paperWhite }));
    // Skewer tray & longan drink jar on counter
    booth.appendChild(el('rect', { x: 8, y: -28, width: 16, height: 8, rx: 2, fill: accentCol }));
    booth.appendChild(el('circle', { cx: 12, cy: -25, r: 2, fill: P.mustard }));
    booth.appendChild(el('circle', { cx: 16, cy: -25, r: 2, fill: P.mustard }));
    booth.appendChild(el('circle', { cx: 20, cy: -25, r: 2, fill: P.mustard }));
    booth.appendChild(el('rect', { x: 34, y: -30, width: 11, height: 10, rx: 2.5, fill: '#F6D063', stroke: P.paperWhite, 'stroke-width': 1 }));
    // 3-Layer Stacked Billboard meatball grill smoke puff (zero blur!)
    if (withGrillSmoke) {
      booth.appendChild(buildStackedBillboardPuff(16, -33, 6.8, ['#C8DCE0', '#E9F2F3', '#FFFDF7'], -0.2, 'is-smoke'));
    }
    // Mint & cream striped canopy awning
    booth.appendChild(paperShape('M-2 -34 L5 -48 H51 L58 -34 Z', '#2A727E', { shadow: 1.5, rim: true, rimColor: P.paperWhite }));
    booth.appendChild(el('polygon', { points: '10,-34 14,-48 23,-48 21,-34', fill: P.paperWhite }));
    booth.appendChild(el('polygon', { points: '35,-34 33,-48 42,-48 46,-34', fill: P.paperWhite }));
    // Warm fairy bulbs under awning
    for (let bi = 0; bi < 4; bi += 1) {
      booth.appendChild(el('circle', {
        class: 'fx-neon-bulb',
        cx: 10 + bi * 12,
        cy: -31.5,
        r: 2.2,
        fill: '#FFE594',
        style: `--bulb-d:${(-0.35 * bi).toFixed(2)}s`,
      }));
    }
    // Sign tag on counter front
    booth.appendChild(paperShape(RR(9, -14, 38, 11, 2.5), P.paperWhite, { shadow: 1 }));
    booth.appendChild(thaiLabel(28, -6.5, tagText, { size: 12, fill: '#1D3C52', weight: 900 }));
    return booth;
  };
  // Front-and-center on F1 sidewalk (slots 1-2, clear of 99/1 door & asphalt road at streetY + 40!)
  const mBooth1X = bX + 82;
  const mBooth2X = bX + 182;
  const mBoothY = streetY + 19;
  // Warm catenary fairy-light garland connecting the two striped booths
  alleyMarket.appendChild(el('path', {
    d: `M${mBooth1X + 52} ${mBoothY - 38} Q${mBooth1X + 76} ${mBoothY - 26} ${mBooth2X + 4} ${mBoothY - 38}`,
    fill: 'none',
    stroke: P.paperWhite,
    'stroke-width': 1.3,
  }));
  for (let li = 0; li < 4; li += 1) {
    const lt = (li + 1) / 5;
    const lx = Math.round(mBooth1X + 52 + lt * (mBooth2X + 4 - (mBooth1X + 52)));
    const ly = Math.round(mBoothY - 38 + Math.sin(lt * Math.PI) * 6.5);
    alleyMarket.appendChild(el('circle', {
      class: 'fx-neon-bulb',
      cx: lx,
      cy: ly + 2,
      r: 2.4,
      fill: li % 2 === 0 ? '#FFE594' : P.coral,
      style: `--bulb-d:${(-0.28 * li).toFixed(2)}s`,
    }));
  }
  alleyMarket.appendChild(drawMarketBooth(mBooth1X, mBoothY, 'ลูกชิ้น', P.coral, true));
  alleyMarket.appendChild(drawMarketBooth(mBooth2X, mBoothY, 'ตลาดนัด', '#3E8E7E', false));
  fx.appendChild(alleyMarket);

  // 4e. White Edition FX #3: Late-Night Mama Cup Mini Banner + 3-Layer Stacked Steam over F1 (Zero Rebake!)
  const isMamaNow = Boolean(state?.mamaCupActive);
  const mamaFx = el('g', {
    id: 'fx-mama-cup',
    transform: `translate(${bX + 94} ${streetY - 64})`,
    display: isMamaNow ? 'inline' : 'none',
    'pointer-events': 'none',
  });
  // 3-Layer Stacked Billboard steam puffs rising above the F1 noodle banner
  mamaFx.appendChild(buildStackedBillboardPuff(16, -12, 6.4, ['#D5E6E8', '#F2EFE6', '#FFFDF7'], 0, 'is-steam'));
  mamaFx.appendChild(buildStackedBillboardPuff(40, -14, 5.8, ['#D5E6E8', '#F2EFE6', '#FFFDF7'], -0.65, 'is-steam'));
  mamaFx.appendChild(paperShape(RR(0, -4, 56, 16, 4), P.mustard, { shadow: 1.5, rim: true, rimColor: P.paperWhite }));
  mamaFx.appendChild(thaiLabel(28, 7.5, 'ศึกมาม่า', { size: 12, fill: '#14233C', weight: 900 }));
  fx.appendChild(mamaFx);

  // 5. Live SVG Juice & Room Highlight container (never invalidates Baked Canvas @2x)
  fx.appendChild(el('g', { id: 'fx-juice-layer', 'pointer-events': 'none' }));

  return fx;
}

/**
 * Spawns a reusable Zero-Rebake 3-Layer Stacked / Layered Billboard paper-cut burst
 * inside `#fx-juice-layer` (for room build/expand dust, underground dig, emergency smoke, or Pha Pa confetti).
 * Pure SVG DOM, zero <filter>, zero blur, GPU transform/opacity only, auto-cleans after 850ms.
 * @param {Element} worldEl
 * @param {number} x
 * @param {number} y
 * @param {'dust'|'smoke'|'confetti'|'steam'} preset
 */
export function spawnStackedBillboardBurst(worldEl, x, y, preset = 'dust') {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return null;
  const juiceLayer = worldEl.querySelector('#fx-juice-layer');
  if (!juiceLayer) return null;

  const palettes = {
    dust: ['#C9B799', '#E8D8BA', '#FFFDF7'],
    smoke: ['#6A7D8E', '#A8BCC5', '#E8F0F2'],
    confetti: ['#D95C66', '#F2C14E', '#FFFDF7'],
    steam: ['#C8DCE0', '#EFEBE0', '#FFFDF7'],
  };
  const cols = palettes[preset] || palettes.dust;

  const burst = el('g', {
    class: `fx-billboard-burst is-${preset}`,
    transform: `translate(${Math.round(x)} ${Math.round(y)})`,
    'pointer-events': 'none',
  });

  const clouds = [
    { cls: 'is-back', dx: -14, dy: 4, r: 16, fill: cols[0], delay: '0s' },
    { cls: 'is-mid', dx: 12, dy: -2, r: 14, fill: cols[1], delay: '0.07s' },
    { cls: 'is-front', dx: 0, dy: -8, r: 11.5, fill: cols[2], delay: '0.14s' },
  ];
  for (const c of clouds) {
    burst.appendChild(el('path', {
      class: `fx-bb-burst-layer ${c.cls}`,
      d: `M${c.dx - c.r} ${c.dy} Q${c.dx - c.r * 0.55} ${c.dy - c.r * 1.25} ${c.dx + c.r * 0.1} ${c.dy - c.r * 0.8} T${c.dx + c.r} ${c.dy} Q${c.dx} ${c.dy + c.r * 0.65} ${c.dx - c.r} ${c.dy} Z`,
      fill: c.fill,
      style: `--burst-d:${c.delay}`,
    }));
  }

  juiceLayer.appendChild(burst);
  if (typeof setTimeout === 'function') {
    setTimeout(() => {
      if (burst.parentNode) burst.parentNode.removeChild(burst);
    }, 850);
  }
  return burst;
}

/** Toggles #fx-lottery-stall visibility on Live FX without rebuilding or rebaking #world */
export function syncLotteryStallFx(worldEl, isLotteryActive) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return;
  const stall = worldEl.querySelector('#fx-lottery-stall');
  if (stall) stall.setAttribute('display', isLotteryActive ? 'inline' : 'none');
}

/** Toggles #fx-phapa-tree visibility on Live FX without rebuilding or rebaking #world */
export function syncPhaPaTreeFx(worldEl, isActive) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return;
  const node = worldEl.querySelector('#fx-phapa-tree');
  if (node) node.setAttribute('display', isActive ? 'inline' : 'none');
}

/** Toggles #fx-alley-market visibility on Live FX without rebuilding or rebaking #world */
export function syncAlleyMarketFx(worldEl, isActive) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return;
  const node = worldEl.querySelector('#fx-alley-market');
  if (node) node.setAttribute('display', isActive ? 'inline' : 'none');
}

/** Toggles #fx-mama-cup visibility on Live FX without rebuilding or rebaking #world */
export function syncMamaCupFx(worldEl, isActive) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return;
  const node = worldEl.querySelector('#fx-mama-cup');
  if (node) node.setAttribute('display', isActive ? 'inline' : 'none');
}

/** Convenience helper to sync all White Edition Zero-Rebake props from game state */
export function syncWhiteEditionFx(worldEl, state) {
  const majorId = state?.majorEvent?.id || '';
  const declined = state?.majorEvent?.outcome === 'declined';
  const mamaActive = Boolean(
    state?.mamaCupActive
    || (state?.mamaCupWeek > 0 && state?.mamaCupWeek === state?.week && state?.mamaCupRoundsThisWeek > 0),
  );
  syncPhaPaTreeFx(worldEl, majorId === 'pha_pa_unity');
  syncAlleyMarketFx(worldEl, majorId === 'alley_market' && !declined);
  syncMamaCupFx(worldEl, mamaActive);
}

/**
 * L5: Shadowbox Roof Overhang, Center Signboard "หอนี้มีเรื่อง · FULL HOUSE",
 * and Rooftop Props distributed dynamically across buildingW (5+ slots).
 */
export function buildRoofLayer(bX, bTop, buildingW, themeOpts = {}) {
  const tp = getThemePalette(themeOpts.themeId);
  const prestigeProps = themeOpts.prestigeProps || {};

  const roof = el('g', { class: 'layer-roof', 'data-building-theme': themeOpts.themeId || 'classic' });
  const baseY = bTop - 16;

  // Parapet wall
  roof.appendChild(paperShape(R(bX, bTop - 22, buildingW, 10), tp.parapet, { shadow: 1, rim: true, rimColor: tp.rim }));

  // Left rooftop prop: Blue-teal water tank on steel legs with support cross-brace, ribs & side ladder
  const tankX = bX + 22;
  const tank = el('g', { class: 'roof-tank' });
  tank.appendChild(l(`M${tankX + 6} ${baseY}v-14M${tankX + 34} ${baseY}v-14M${tankX + 6} ${baseY - 12}L${tankX + 34} ${baseY - 2}M${tankX + 34} ${baseY - 12}L${tankX + 6} ${baseY - 2}`, P.tealDark, 2.0));
  tank.appendChild(paperShape(RR(tankX + 2, baseY - 46, 36, 33, 5), P.tealMid, { shadow: 2, rim: true, rimColor: P.tealSoft }));
  tank.appendChild(f(R(tankX + 6, baseY - 43, 8, 27), P.tealSoft, { opacity: 0.45 }));
  tank.appendChild(l(`M${tankX + 4} ${baseY - 35}h32M${tankX + 4} ${baseY - 24}h32`, P.tealDark, 1.1, { opacity: 0.45 }));
  tank.appendChild(paperShape(RR(tankX + 12, baseY - 51, 16, 5, 2), P.tealDark, { shadow: 1, rim: false }));
  tank.appendChild(l(`M${tankX + 39} ${baseY}v-43M${tankX + 42.5} ${baseY}v-43M${tankX + 39} ${baseY - 36}h3.5M${tankX + 39} ${baseY - 27}h3.5M${tankX + 39} ${baseY - 18}h3.5M${tankX + 39} ${baseY - 9}h3.5`, '#456070', 1.1));
  roof.appendChild(tank);

  // Center Signboard horizontal reference (actual signboard renders on top of communal R in buildRoofSignLayer)
  const signW = Math.min(254, buildingW - 220);
  const signX = bX + (buildingW - signW) / 2;

  // Left-center rooftop props (vent pipe, AC condenser, roof planters — scales with 5+ slots)
  if (signX > bX + 170) {
    const midLeft = el('g', { class: 'roof-props-left' });
    const vx = bX + 86;
    midLeft.appendChild(paperShape(RR(vx, baseY - 24, 10, 24, 1), '#9CB2BC', { shadow: 1 }));
    midLeft.appendChild(paperShape(RR(vx - 3, baseY - 29, 16, 6, 2), '#6B828E', { shadow: 1 }));

    const acx = bX + 120;
    midLeft.appendChild(paperShape(RR(acx, baseY - 22, 34, 22, 2), '#EAE0CE', { shadow: 2, thickness: 1.4 }));
    midLeft.appendChild(el('rect', { x: acx + 2, y: baseY - 20.5, width: 30, height: 2, rx: 0.8, fill: P.paperWhite, opacity: 0.55 }));
    midLeft.appendChild(circle(acx + 12, baseY - 11, 7.5, '#BCCAD0', '#7E95A0', 0.9));
    midLeft.appendChild(circle(acx + 12, baseY - 11, 4.5, 'none', '#7E95A0', 0.7));
    midLeft.appendChild(l(`M${acx + 7.5} ${baseY - 11}h9M${acx + 12} ${baseY - 15.5}v9`, '#5B707B', 1.1));
    midLeft.appendChild(circle(acx + 12, baseY - 11, 1.8, P.tealDark));
    midLeft.appendChild(l(`M${acx + 23} ${baseY - 16}h7M${acx + 23} ${baseY - 11}h7M${acx + 23} ${baseY - 6}h7`, '#6B828E', 1.2));
    // Copper coolant pipe looping into roof slab
    midLeft.appendChild(el('path', { d: `M${acx + 34} ${baseY - 8}h5v8`, fill: 'none', stroke: '#B8764C', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));

    if (signX > bX + 225) {
      [bX + 184, bX + 228].forEach((px) => {
        midLeft.appendChild(paperShape(`M${px - 5} ${baseY - 8}h10l-1.5 8h-7z`, P.coral, { shadow: 1 }));
        midLeft.appendChild(paperShape(`M${px} ${baseY - 8}Q${px - 9} ${baseY - 12} ${px - 7} ${baseY - 20} ${px} ${baseY - 18} ${px} ${baseY - 8} ${px} ${baseY - 21} ${px + 7} ${baseY - 22} ${px + 9} ${baseY - 13} ${px} ${baseY - 8}z`, P.leafDark, { shadow: 1 }));
      });
    }
    roof.appendChild(midLeft);
  }

  // Right-center planter if building is expanded wide (6+ slots)
  const rightBaseX = bX + buildingW - 118;
  if (rightBaseX - (signX + signW) > 90) {
    const px = signX + signW + 44;
    roof.appendChild(paperShape(`M${px - 6} ${baseY - 9}h12l-2 9h-8z`, P.coral, { shadow: 1 }));
    roof.appendChild(paperShape(`M${px} ${baseY - 9}Q${px - 10} ${baseY - 14} ${px - 7} ${baseY - 22} ${px} ${baseY - 19} ${px} ${baseY - 9} ${px} ${baseY - 23} ${px + 8} ${baseY - 23} ${px + 10} ${baseY - 14} ${px} ${baseY - 9}z`, P.leafLight, { shadow: 1 }));
  }

  // Right rooftop props: Clothesline (with real shirt silhouettes & wooden pegs) + Satellite dish
  const lineG = el('g', { class: 'roof-clothesline' });
  lineG.appendChild(l(`M${rightBaseX} ${baseY}v-26M${rightBaseX + 54} ${baseY}v-26`, P.tealDark, 2.2));
  lineG.appendChild(l(`M${rightBaseX} ${baseY - 23}Q${rightBaseX + 27} ${baseY - 18} ${rightBaseX + 54} ${baseY - 23}`, P.rimFrame, 1.3));
  // Shirt 1 (mustard tee)
  lineG.appendChild(paperShape(`M${rightBaseX + 8} ${baseY - 21}h14l2 5-3 1v8h-12v-8l-3-1z`, P.mustard, { shadow: 1 }));
  lineG.appendChild(el('rect', { x: rightBaseX + 11, y: baseY - 22.5, width: 1.8, height: 3, rx: 0.6, fill: P.woodWarm }));
  lineG.appendChild(el('rect', { x: rightBaseX + 17, y: baseY - 22.5, width: 1.8, height: 3, rx: 0.6, fill: P.woodWarm }));
  // Towel 2 (cream with coral stripe)
  lineG.appendChild(paperShape(RR(rightBaseX + 25, baseY - 20, 9.5, 13.5, 1), P.paperWhite, { shadow: 1 }));
  lineG.appendChild(el('rect', { x: rightBaseX + 25.5, y: baseY - 10, width: 8.5, height: 2, fill: P.coral, opacity: 0.75 }));
  lineG.appendChild(el('rect', { x: rightBaseX + 29, y: baseY - 21.5, width: 1.8, height: 3, rx: 0.6, fill: P.woodWarm }));
  // Shorts 3 (teal)
  lineG.appendChild(paperShape(`M${rightBaseX + 37} ${baseY - 21}h12v12h-5v-4h-2v4h-5z`, P.tealSoft, { shadow: 1 }));
  lineG.appendChild(el('rect', { x: rightBaseX + 39, y: baseY - 22.5, width: 1.8, height: 3, rx: 0.6, fill: P.woodWarm }));
  lineG.appendChild(el('rect', { x: rightBaseX + 45, y: baseY - 22.5, width: 1.8, height: 3, rx: 0.6, fill: P.woodWarm }));
  roof.appendChild(lineG);

  const dishX = bX + buildingW - 38;
  const dishG = el('g', { class: 'roof-dish' });
  dishG.appendChild(l(`M${dishX} ${baseY}v-16`, P.tealDark, 2.5));
  dishG.appendChild(paperShape(`M${dishX - 13} ${baseY - 22}Q${dishX - 2} ${baseY - 40} ${dishX + 14} ${baseY - 26}Q${dishX - 2} ${baseY - 16} ${dishX - 13} ${baseY - 22}z`, '#DCE5E8', { shadow: 2 }));
  dishG.appendChild(l(`M${dishX - 1} ${baseY - 27}L${dishX - 9} ${baseY - 37}`, P.tealDark, 1.5));
  dishG.appendChild(circle(dishX - 9, baseY - 37, 2.4, P.coral));
  roof.appendChild(dishG);

  // Prestige Prop: Giant Lucky Cat (แมวกวักยักษ์) next to the signboard on the roof
  if (prestigeProps.luckyCat) {
    const catX = signX + signW + 24;
    const catY = baseY;
    const catG = el('g', { class: 'prestige-lucky-cat', 'data-prop': 'luckyCat' });
    // Red cushion pedestal
    catG.appendChild(paperShape(RR(catX - 18, catY - 7, 36, 7, 3), '#C43844', { shadow: 1 }));
    // Cream-white plump body
    catG.appendChild(paperShape(RR(catX - 14, catY - 34, 28, 28, 12), '#FFFDF7', { shadow: 2, rim: true, rimColor: '#E8DFC8' }));
    // Ears
    catG.appendChild(paperShape(`M${catX - 11} ${catY - 31}L${catX - 14} ${catY - 41}L${catX - 4} ${catY - 34}Z`, '#FFFDF7', { shadow: 1 }));
    catG.appendChild(paperShape(`M${catX + 11} ${catY - 31}L${catX + 14} ${catY - 41}L${catX + 4} ${catY - 34}Z`, '#FFFDF7', { shadow: 1 }));
    catG.appendChild(f(`M${catX - 10} ${catY - 32}L${catX - 12} ${catY - 38}L${catX - 6} ${catY - 34}Z`, '#F29DA5'));
    catG.appendChild(f(`M${catX + 10} ${catY - 32}L${catX + 12} ${catY - 38}L${catX + 6} ${catY - 34}Z`, '#F29DA5'));
    // Raised beckoning paw is rendered live in #layer-live-fx (.fx-lucky-cat-paw) so it waves cleanly without rebake
    // Red collar + gold bell + golden koban coin
    catG.appendChild(paperShape(RR(catX - 12, catY - 21, 24, 4, 2), '#D95C66', { shadow: 0 }));
    catG.appendChild(circle(catX, catY - 18, 3.2, '#F2C14E'));
    catG.appendChild(paperShape(RR(catX - 6, catY - 15, 12, 8, 3), '#F2C14E', { shadow: 1 }));
    // Happy curved eyes & whiskers
    catG.appendChild(l(`M${catX - 7} ${catY - 27}q2.5-2.5 5 0M${catX + 2} ${catY - 27}q2.5-2.5 5 0`, '#14233C', 1.4));
    catG.appendChild(circle(catX, catY - 24, 1.4, '#D95C66'));
    roof.appendChild(catG);
  }

  // Roof overhang lip (themed)
  roof.appendChild(paperShape(RR(bX - 9, bTop - 16, buildingW + 18, 15, 3), tp.roofLip, {
    shadow: 3,
    thickness: 2.4,
    thickColor: tp.roofLipDark,
    rim: true,
    rimColor: tp.accentStroke || P.paperWhite,
    rimOpacity: tp.accentStroke ? 0.9 : 0.55,
  }));
  if (tp.accentSecondary) {
    roof.appendChild(el('rect', {
      x: bX - 8,
      y: bTop - 4,
      width: buildingW + 16,
      height: 2.2,
      fill: tp.accentSecondary,
    }));
  }

  return roof;
}

/**
 * L5 Foreground (roofSignV2): Elevated Center Signboard + Equipped Title Plaque
 * Drawn LAST on layerL5 so it always floats cleanly above rooftop bushes,
 * drying deck, rooftop garden, and spirit shrine signs with zero overlap.
 */
export function buildRoofSignLayer(bX, bTop, buildingW, themeOpts = {}) {
  const tp = getThemePalette(themeOpts.themeId);
  const prestigeProps = themeOpts.prestigeProps || {};
  const isUpgradedSign = Boolean(prestigeProps.customSign);
  const isLegendGold = Boolean(themeOpts.isLegendGold);
  const customDormName = typeof themeOpts.customDormName === 'string' ? themeOpts.customDormName.trim() : '';
  const signTitleText = customDormName || 'หอนี้มีเรื่อง';
  const equippedTitleLabel = typeof themeOpts.equippedTitleLabel === 'string' ? themeOpts.equippedTitleLabel.trim() : '';

  const g = el('g', {
    class: 'layer-roof-sign',
    'data-roof-sign': 'v2',
    'data-sign-tier': isUpgradedSign ? 'neon' : 'standard',
    'data-building-theme': themeOpts.themeId || 'classic',
  });

  const signW = Math.min(isUpgradedSign ? 296 : 276, buildingW - 180);
  const signH = isUpgradedSign ? 46 : 42;
  const signX = bX + (buildingW - signW) / 2;
  // Elevated clearly above communal rooftop R signs (which sit around bTop - 80 .. bTop - 62)
  const signY = bTop - (isUpgradedSign ? 144 : 140);
  const deckY = bTop - 16;

  const signFrameCol = isUpgradedSign ? '#14233C' : (isLegendGold ? '#8B6508' : tp.signFrame);
  const signBgCol = isUpgradedSign ? '#B83340' : (isLegendGold ? '#FFF7D6' : tp.signBg);
  const signBorderCol = isUpgradedSign ? '#F2C14E' : (isLegendGold ? '#E2A93B' : tp.signBorder);
  const signTextCol = isUpgradedSign ? '#FFFDF7' : (isLegendGold ? '#4A3000' : tp.signText);

  // Tall steel truss legs extending down to the roof deck
  const legLeftX = signX + 28;
  const legRightX = signX + signW - 28;
  const legStartY = signY + signH - 4;
  const legH = Math.max(24, deckY - legStartY);
  g.appendChild(l(`M${legLeftX} ${legStartY}v${legH}M${legRightX} ${legStartY}v${legH}`, signFrameCol, isUpgradedSign ? 3.6 : 3.2));
  g.appendChild(l(`M${legLeftX} ${legStartY + 12}H${legRightX}`, signFrameCol, 1.4));

  if (isUpgradedSign) {
    // Upgraded 120k Neon Gold Rooftop Sign (Flat Papercut SVG, Zero <filter>, Zero blur())
    // Top gold crest ornament
    const crestW = 54;
    const crestX = signX + (signW - crestW) / 2;
    g.appendChild(paperShape(RR(crestX, signY - 8, crestW, 12, 4), '#F2C14E', { shadow: 1 }));
    g.appendChild(el('rect', {
      x: crestX + 4,
      y: signY - 5,
      width: crestW - 8,
      height: 6,
      rx: 2,
      fill: '#14233C',
    }));
    g.appendChild(el('polygon', {
      points: `${signX + signW / 2},${signY - 4} ${signX + signW / 2 + 4},${signY - 2} ${signX + signW / 2},${signY} ${signX + signW / 2 - 4},${signY - 2}`,
      fill: '#F2C14E',
    }));

    // Double-layered outer navy + gold rim + bold crimson inner plate
    g.appendChild(paperShape(RR(signX, signY, signW, signH, 7), '#14233C', { shadow: 4, rim: true, rimColor: '#F2C14E' }));
    g.appendChild(el('rect', {
      x: signX + 3,
      y: signY + 3,
      width: signW - 6,
      height: signH - 6,
      rx: 5,
      fill: '#F2C14E',
      stroke: '#8B6508',
      'stroke-width': 1.2,
    }));
    g.appendChild(el('rect', {
      x: signX + 7,
      y: signY + 7,
      width: signW - 14,
      height: signH - 14,
      rx: 3.5,
      fill: isLegendGold ? '#7C2029' : signBgCol,
      stroke: '#FFF4C2',
      'stroke-width': 1.1,
    }));

    // Crisp retro paper light bulbs along top & bottom gold border
    const bulbCount = 9;
    const bulbSpan = signW - 28;
    for (let i = 0; i < bulbCount; i += 1) {
      const bx = signX + 14 + (bulbSpan * i) / (bulbCount - 1);
      g.appendChild(el('circle', { cx: bx, cy: signY + 5, r: 2.1, fill: '#FFFDF0', stroke: '#8B6508', 'stroke-width': 0.6 }));
      g.appendChild(el('circle', { cx: bx, cy: signY + signH - 5, r: 2.1, fill: '#FFFDF0', stroke: '#8B6508', 'stroke-width': 0.6 }));
    }
  } else {
    // Free Standard Rooftop Sign (Clean papercut plaque)
    g.appendChild(paperShape(RR(signX, signY, signW, signH, 5), signFrameCol, { shadow: 3, rim: true, rimColor: tp.rim }));
    g.appendChild(paperShape(RR(signX + 4, signY + 4, signW - 8, signH - 8, 3), signBgCol, { shadow: 1 }));
    g.appendChild(el('rect', {
      x: signX + 6,
      y: signY + 6,
      width: signW - 12,
      height: signH - 12,
      rx: 2,
      fill: 'none',
      stroke: signBorderCol,
      'stroke-width': isLegendGold ? 2.2 : 1.6,
    }));
    if (tp.accentSecondary && !isLegendGold) {
      g.appendChild(el('rect', {
        x: signX + 2,
        y: signY + 2,
        width: signW - 4,
        height: signH - 4,
        rx: 4,
        fill: 'none',
        stroke: tp.accentSecondary,
        'stroke-width': 1.2,
      }));
    }
  }

  // Auto-fit Thai dorm name (keeps >= 12px font and uses textLength when near 24 chars so Thai tone marks never clip)
  const charLen = Array.from(signTitleText).length;
  const maxTextW = signW - (isUpgradedSign ? 28 : 22);
  const fontSize = charLen > 18 ? 12.2 : (charLen > 14 ? 13 : 14);
  const estWidth = charLen * (fontSize * 0.62);
  const textY = signY + (isUpgradedSign ? 29 : 27);
  const labelAttrs = {
    size: fontSize,
    fill: signTextCol,
    weight: 800,
  };
  const labelNode = thaiLabel(signX + signW / 2, textY, signTitleText, labelAttrs);
  if (estWidth > maxTextW) {
    labelNode.setAttribute('textLength', String(Math.round(maxTextW)));
    labelNode.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }
  if (isUpgradedSign) {
    // Crisp dark ink offset shadow behind white neon text (zero <filter>)
    const shadowNode = thaiLabel(signX + signW / 2 + 0.9, textY + 1.1, signTitleText, {
      size: fontSize,
      fill: '#231015',
      weight: 800,
    });
    if (estWidth > maxTextW) {
      shadowNode.setAttribute('textLength', String(Math.round(maxTextW)));
      shadowNode.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
    g.appendChild(shadowNode);
  }
  g.appendChild(labelNode);

  // Equipped Title Plaque mounted directly under main signboard (still cleanly above rooftop communal labels)
  if (equippedTitleLabel) {
    const tW = Math.min(signW - 12, Math.max(126, equippedTitleLabel.length * 8 + 26));
    const tX = signX + (signW - tW) / 2;
    const tY = signY + signH - 3;
    const tG = el('g', { class: 'roof-title-plaque', 'data-title-plaque': '1' });
    tG.appendChild(paperShape(RR(tX, tY, tW, 18, 4), isLegendGold ? '#B8860B' : tp.badgeBg, {
      shadow: 2,
      rim: true,
      rimColor: isLegendGold ? '#FFF0B3' : tp.badgeRim,
    }));
    tG.appendChild(thaiLabel(tX + tW / 2, tY + 13, equippedTitleLabel, {
      size: 11.5,
      fill: '#FFFDF7',
      weight: 800,
    }));
    g.appendChild(tG);
  }

  return g;
}

/**
 * L5: Outer building edge props anchored dynamically to bX and bX + buildingW
 * (No floating corner foliage blobs; Soi 9 sign has a steel pole planted into the sidewalk!)
 */
export function buildOuterEdgeProps(bX, bRight, streetY, themeOpts = {}) {
  const tp = getThemePalette(themeOpts.themeId);
  const prestigeProps = themeOpts.prestigeProps || {};
  const g = el('g', { class: 'layer-edge-props' });

  // Prestige Prop: Soi 9 Entrance Gate Arch (ซุ้มประตูซอย 9) at left of F1 entrance
  if (prestigeProps.gateArch) {
    const gx = bX - 42;
    const gW = 46;
    const gTop = streetY - 94;
    const archG = el('g', { class: 'prestige-gate-arch', 'data-prop': 'gateArch' });
    // Left & right pillars
    archG.appendChild(paperShape(RR(gx, gTop + 14, 7, 82, 2), tp.roofLipDark, { shadow: 2, rim: true, rimColor: tp.rim }));
    archG.appendChild(paperShape(RR(gx + gW - 7, gTop + 14, 7, 82, 2), tp.roofLipDark, { shadow: 2, rim: true, rimColor: tp.rim }));
    // Top stepped arch beam
    archG.appendChild(paperShape(RR(gx - 5, gTop + 6, gW + 10, 12, 3), tp.roofLip, { shadow: 2, rim: true, rimColor: tp.accentStroke || P.mustard }));
    archG.appendChild(paperShape(RR(gx + 2, gTop, gW - 4, 8, 2), P.mustard, { shadow: 1 }));
    archG.appendChild(thaiLabel(gx + gW / 2, gTop + 15.5, 'ซุ้มซอย 9', { size: 9.5, fill: '#FFFDF7', weight: 800 }));
    g.appendChild(archG);
  }

  // Left: Thai Soi 9 sign on steel pole tucked close to left wall (never clipped on left edge)
  const soiX = bX - 14;
  const soiG = el('g', { class: 'sign-soi9', 'data-sign': 'soi9' });
  soiG.appendChild(paperShape(R(soiX - 2, streetY - 22, 4, 42), '#526575', { shadow: 1, rim: false }));
  soiG.appendChild(paperShape(RR(soiX - 19, streetY - 34, 38, 19, 3), P.tealDark, { shadow: 2, rim: true, rimColor: P.rimFrame }));
  soiG.appendChild(thaiLabel(soiX, streetY - 20.5, 'ซอย 9', { size: 12, fill: P.paperWhite, weight: 800 }));
  g.appendChild(soiG);

  // Left: Bus stop sign further left
  const busX = bX - 54;
  const busG = el('g', { class: 'sign-bus', 'data-sign': 'bus' });
  busG.appendChild(paperShape(R(busX - 2, streetY - 30, 4, 44), '#526575', { shadow: 1, rim: false }));
  busG.appendChild(paperShape(RR(busX - 17, streetY - 46, 34, 21, 3), P.tealMid, { shadow: 2, thickness: 1.2 }));
  busG.appendChild(thaiLabel(busX, streetY - 31.5, 'BUS', { size: 12, fill: P.paperWhite, weight: 800 }));
  g.appendChild(busG);

  // Right: Vertical rain downspout with wall bracket clamps + sidewalk terracotta planter anchored to bRight
  g.appendChild(paperShape(R(bRight + 3, streetY - 98, 4.5, 98), '#526575', { shadow: 1, rim: true, rimColor: '#8CA3B0', rimOpacity: 0.45 }));
  for (const cy of [streetY - 82, streetY - 52, streetY - 24]) {
    g.appendChild(el('rect', { x: bRight + 1.5, y: cy, width: 7, height: 2.6, rx: 0.8, fill: P.navyDeep }));
  }
  const px = bRight + 13;
  g.appendChild(paperShape(`M${px - 7} ${streetY - 10}h14l-2 12h-10z`, P.coral, { shadow: 2 }));
  g.appendChild(paperShape(`M${px - 8} ${streetY - 12}h16v3h-16z`, P.coralDark, { shadow: 1 }));
  g.appendChild(paperShape(`M${px} ${streetY - 11}c-9-4-11-13-4-17 4 4 6 9 4 17z`, P.leafDark, { shadow: 1 }));
  g.appendChild(paperShape(`M${px} ${streetY - 11}c9-4 11-13 4-17-4 4-6 9-4 17z`, P.leafLight, { shadow: 1 }));
  g.appendChild(paperShape(`M${px - 1} ${streetY - 12}c-3-8 0-16 4-17 2 5 2 11-4 17z`, '#57A48E', { shadow: 0 }));

  return g;
}

/**
 * L5: Deep Navy Perforated Shadowbox Facade Frame (evenodd holes for every cavity)
 * + Floor Badges F1..Fn mounted on the left navy pillar (clear of stairwalker's head!)
 */
export function buildShadowboxFacadeL5(bX, bTop, buildingW, buildingH, floors, rooms, floorTopY, slotLeftX, DIM, themeOpts = {}) {
  const tp = getThemePalette(themeOpts.themeId);
  const g = el('g', { class: 'layer-l5-facade' });
  const cavityH = DIM.floor - 8;
  const holes = [];

  for (const fl of floors || []) {
    const fy = floorTopY( { floors }, fl.floor);
    // Stairwell hole
    holes.push(R(bX + 2, fy + 2, DIM.core - 4, cavityH - 4));
    if (fl.kind === 'hub') {
      const f1Slots = Math.max(fl.slots || 0, fl.amenities?.length || 0);
      for (let i = 0; i < f1Slots; i += 1) {
        holes.push(R(slotLeftX(i) + 2, fy + 2, DIM.slot - 4, cavityH - 4));
      }
    } else {
      const occ = new Set();
      for (const rm of Object.values(rooms || {})) {
        if (rm.floor !== fl.floor) continue;
        const rw = (rm.width || 1) * DIM.slot;
        holes.push(R(slotLeftX(rm.slot) + 2, fy + 2, rw - 4, cavityH - 4));
        for (let k = 0; k < (rm.width || 1); k += 1) occ.add(rm.slot + k);
      }
      for (let i = 0; i < fl.slots; i += 1) {
        if (occ.has(i)) continue;
        holes.push(R(slotLeftX(i) + 2, fy + 2, DIM.slot - 4, cavityH - 4));
      }
    }
  }

  const outer = R(bX - 5, bTop - 4, buildingW + 10, buildingH + 8);
  const facade = cutoutFrame(outer, holes, tp.facade, {
    mainAttrs: {
      'data-sb-tod': 'facade-main',
      'data-day-fill': tp.facade,
      'data-night-fill': tp.facadeNight,
    },
  });
  g.appendChild(facade);

  // Crisp vivid SVG border for cyber_soi9 / mu_gold / tycoon_mansion (ZERO <filter> / blur!)
  if (tp.accentStroke) {
    g.appendChild(el('rect', {
      x: bX - 4,
      y: bTop - 3,
      width: buildingW + 8,
      height: buildingH + 6,
      fill: 'none',
      stroke: tp.accentStroke,
      'stroke-width': 2,
    }));
  }

  // Subtle rim trim lines along floor slabs
  for (const fl of floors || []) {
    const fy = floorTopY({ floors }, fl.floor);
    g.appendChild(el('rect', {
      x: bX - 3,
      y: fy + DIM.floor - 6,
      width: buildingW + 6,
      height: 2,
      fill: tp.rim,
      opacity: tp.accentStroke ? 0.9 : 0.6,
    }));
  }

  // Benchmark v3 Die-Cut Bookmark Floor Flags F1..Fn mounted on the LEFT pillar (clear of stairwalker's head!)
  for (const fl of floors || []) {
    const fy = floorTopY({ floors }, fl.floor);
    const badgeX = bX - 24;
    const badgeY = fy + 6;
    const isF1 = fl.floor === 1;
    const flagFill = isF1 ? tp.roofLip : tp.badgeBg;
    const flagD = `M${badgeX} ${badgeY}h29v22h-29l5-11z`;
    const badgeG = el('g', { class: 'floor-badge-l5', 'data-floor-badge-l5': `F${fl.floor}` });
    badgeG.appendChild(el('path', {
      d: flagD,
      fill: P.navyDeep,
      opacity: 0.3,
      transform: 'translate(2.5 3.5)',
    }));
    badgeG.appendChild(el('path', {
      d: flagD,
      fill: flagFill,
      stroke: P.paperWhite,
      'stroke-width': 1.8,
      'stroke-linejoin': 'round',
    }));
    badgeG.appendChild(thaiLabel(badgeX + 16.5, badgeY + 15.5, `F${fl.floor}`, {
      size: 12,
      fill: P.paperWhite,
      weight: 900,
    }));
    g.appendChild(badgeG);
  }

  return g;
}

/**
 * L2-L3: Stairwell back cavity (8 real cut-paper steps OR F1 double glass entrance + 99/1 plaque).
 * L5 handrail is drawn separately via drawStairHandrailL5() so actors walk BEHIND the handrail!
 */
export function buildStairwell(parent, sx, fy, coreW, floorH, floorNum, hasStairs) {
  const shaftH = floorH - 8;

  if (!hasStairs) {
    const wall = el('rect', {
      x: sx,
      y: fy,
      width: coreW,
      height: shaftH,
      fill: '#EFE7D6',
      'data-sb-tod': 'cavity-unbuilt',
    });
    parent.appendChild(wall);
    parent.appendChild(el('rect', {
      x: sx + 6,
      y: fy + 24,
      width: coreW - 12,
      height: 48,
      rx: 5,
      fill: 'none',
      stroke: P.coral,
      'stroke-width': 1.8,
      'stroke-dasharray': '5 3',
      'data-sb-tod': 'unbuilt-stroke',
      'data-day-stroke': P.coral,
    }));
    parent.appendChild(thaiLabel(sx + coreW / 2, fy + 45, '+ บันได', {
      size: 12,
      fill: P.coralDark,
      weight: 800,
    }));
    parent.appendChild(thaiLabel(sx + coreW / 2, fy + 62, `ชั้น ${floorNum}`, {
      size: 12,
      fill: P.tealDark,
      weight: 700,
    }));
    appendCavityShading(parent, sx, fy, coreW, shaftH);
    return;
  }

  if (floorNum === 1) {
    // F1 Entrance: warm backlit cavity + double glass doors + centered 99/1 plaque
    parent.appendChild(el('rect', {
      x: sx,
      y: fy,
      width: coreW,
      height: shaftH,
      fill: 'url(#grad-cavity-glow-day)',
      'data-sb-tod': 'cavity-warm',
      class: 'stair-wall',
    }));
    // Centered 99/1 plaque (raised 4px so resident heads walking through F1 door never overlap)
    const plaqueW = 34;
    const plaqueX = sx + Math.round((coreW - plaqueW) / 2);
    parent.appendChild(paperShape(RR(plaqueX, fy + 10, plaqueW, 17, 3.5), P.paperWhite, { shadow: 1, thickness: 1.2, thickColor: '#D6C6AE' }));
    parent.appendChild(el('rect', { x: plaqueX + 2, y: fy + 12, width: plaqueW - 4, height: 13, rx: 2, fill: 'none', stroke: P.coral, 'stroke-width': 0.9, opacity: 0.6 }));
    parent.appendChild(thaiLabel(plaqueX + plaqueW / 2, fy + 22.8, '99/1', { size: 12, fill: P.coralDark, weight: 800 }));

    // Warm entryway wall sconce & mini letterbox beside plaque
    parent.appendChild(circle(sx + 9, fy + 19, 3, '#FFF0B3', P.mustardDark, 0.9));
    parent.appendChild(paperShape(RR(sx + coreW - 12, fy + 15, 7, 9, 1.2), P.tealMid, { shadow: 1, rim: false }));
    parent.appendChild(el('rect', { x: sx + coreW - 10.5, y: fy + 17.5, width: 4, height: 1.3, fill: P.creamCore }));

    // Mini scalloped striped awning above door with cast shadow
    const doorX = sx + 10;
    const doorY = fy + shaftH - 48;
    const doorW = coreW - 20;
    const doorH = 48;
    parent.appendChild(el('rect', { x: doorX - 3, y: doorY - 1, width: doorW + 6, height: 4.5, fill: P.shadowSoft, opacity: 0.22 }));
    parent.appendChild(paperShape(RR(doorX - 4, doorY - 10, doorW + 8, 9.5, 2), P.coral, { shadow: 1 }));
    for (let i = 0; i < 4; i += 1) {
      if (i % 2 === 1) {
        parent.appendChild(f(R(doorX - 3 + i * ((doorW + 6) / 4), doorY - 9, (doorW + 6) / 4, 7.5), P.creamCore));
      }
    }
    // Scalloped awning valance dots
    for (let i = 0; i < 6; i += 1) {
      const scX = doorX - 1 + i * ((doorW + 2) / 5.5);
      parent.appendChild(circle(scX, doorY - 0.8, 2.4, i % 2 === 0 ? P.coralDark : '#EDE0C8'));
    }

    // Double glass entrance doors with transom bar, brass handles & brass kickplates
    parent.appendChild(paperShape(RR(doorX, doorY, doorW, doorH, 2), P.woodDark, { shadow: 2 }));
    parent.appendChild(el('rect', { x: doorX + 3, y: doorY + 4, width: doorW / 2 - 4, height: 29, rx: 1, fill: '#FDEAC2' }));
    parent.appendChild(el('rect', { x: doorX + doorW / 2 + 1, y: doorY + 4, width: doorW / 2 - 4, height: 29, rx: 1, fill: '#FDEAC2' }));
    parent.appendChild(l(`M${doorX + 3} ${doorY + 12}h${doorW - 6}`, P.woodDark, 1.3));
    parent.appendChild(l(`M${doorX + 6} ${doorY + 29}L${doorX + 14} ${doorY + 14}M${doorX + doorW / 2 + 4} ${doorY + 29}L${doorX + doorW / 2 + 12} ${doorY + 14}`, P.paperWhite, 1.5, { opacity: 0.65 }));
    parent.appendChild(el('rect', { x: doorX + 3, y: doorY + 37, width: doorW / 2 - 4, height: 6, rx: 0.8, fill: P.woodWarm, opacity: 0.7 }));
    parent.appendChild(el('rect', { x: doorX + doorW / 2 + 1, y: doorY + 37, width: doorW / 2 - 4, height: 6, rx: 0.8, fill: P.woodWarm, opacity: 0.7 }));
    parent.appendChild(el('rect', { x: doorX + doorW / 2 - 4.2, y: doorY + 21, width: 2.2, height: 6, rx: 1, fill: P.mustard }));
    parent.appendChild(el('rect', { x: doorX + doorW / 2 + 2, y: doorY + 21, width: 2.2, height: 6, rx: 1, fill: P.mustard }));
    // Woven welcome doormat with inner cream trim
    parent.appendChild(paperShape(RR(doorX + 3, fy + shaftH - 5.5, doorW - 6, 5.5, 1.2), P.coral, { shadow: 0, rim: false }));
    parent.appendChild(el('rect', { x: doorX + 5.5, y: fy + shaftH - 4, width: doorW - 11, height: 2.5, rx: 0.6, fill: P.creamCore, opacity: 0.55 }));
    appendCavityShading(parent, sx, fy, coreW, shaftH);
    return;
  }

  // F2..Fn Stairwell: teal backlit cavity + dado rail + glass vent + wall sconce + 8 real cut-paper steps
  parent.appendChild(el('rect', {
    x: sx,
    y: fy,
    width: coreW,
    height: shaftH,
    fill: 'url(#grad-cavity-teal-day)',
    'data-sb-tod': 'cavity-teal',
    class: 'stair-wall',
  }));
  // Subtle dado wainscot band & wall sconce
  parent.appendChild(el('rect', { x: sx, y: fy + 56, width: coreW, height: shaftH - 56, fill: '#B6D5D4', opacity: 0.42 }));
  parent.appendChild(el('rect', { x: sx, y: fy + 55, width: coreW, height: 1.6, fill: '#8FB2B3', opacity: 0.55 }));
  // Mini red fire extinguisher on landing wall (left)
  parent.appendChild(paperShape(RR(sx + 6, fy + 44, 5.5, 13, 2), P.coral, { shadow: 1, rim: false }));
  parent.appendChild(el('rect', { x: sx + 7.2, y: fy + 42, width: 3, height: 2.2, rx: 0.5, fill: P.navyDeep }));
  parent.appendChild(el('rect', { x: sx + 7, y: fy + 48, width: 3.5, height: 3, fill: P.creamCore, opacity: 0.8 }));
  // Glass vent block with frame & diagonal glint
  parent.appendChild(paperShape(RR(sx + 35, fy + 9, 22, 18, 2), P.creamCore, { shadow: 1, rim: false }));
  parent.appendChild(el('rect', {
    x: sx + 37,
    y: fy + 11,
    width: 18,
    height: 14,
    rx: 1.5,
    fill: '#D4EEF2',
    'data-sb-tod': 'win-pane',
  }));
  parent.appendChild(l(`M${sx + 46} ${fy + 11}v14M${sx + 37} ${fy + 18}h18`, '#7BA8B0', 1));
  // Subtle warm ceiling bulb at stairwell top
  parent.appendChild(l(`M${sx + 20} ${fy}v7`, P.navyDeep, 1.1));
  parent.appendChild(circle(sx + 20, fy + 8.5, 2.6, '#FFF2B8', P.mustardDark, 0.8));

  // Upper landing + 8 cut-paper stairs with individual cast shadows
  const stepsG = el('g', { class: 'stair-steps' });
  stepsG.appendChild(paperShape(R(sx + 48, fy + 30, 14, 6), '#E6D6B8', { shadow: 1, thickness: 2 }));
  const startX = sx + 6;
  const startY = fy + shaftH - 4;
  const stepW = 5.6;
  const stepH = 7.4;
  for (let i = 0; i < 8; i += 1) {
    const tx = +(startX + i * stepW).toFixed(1);
    const ty = +(startY - (i + 1) * stepH).toFixed(1);
    stepsG.appendChild(el('path', { d: R(tx, ty + 2.5, stepW + 1.5, stepH - 1.5), fill: '#8B7968' }));
    stepsG.appendChild(paperShape(R(tx, ty, stepW + 2.5, 3.2), P.creamCore, { shadow: 1, rim: true, rimOpacity: 0.6 }));
  }
  parent.appendChild(stepsG);
  appendCavityShading(parent, sx, fy, coreW, shaftH);
}

/**
 * L5 Foreground Occluder: Iron staircase handrail & balusters in front of stairwalker!
 */
export function drawStairHandrailL5(parent, sx, fy, floorH) {
  const shaftH = floorH - 8;
  const railG = el('g', { class: 'l5-handrail' });
  const startX = sx + 7;
  const startY = fy + shaftH - 4;

  railG.appendChild(el('path', {
    d: `M${startX} ${startY - 14}L${startX + 44} ${startY - 72}h8`,
    fill: 'none',
    stroke: P.shadowDeep,
    'stroke-width': 3.2,
    'stroke-linecap': 'round',
    opacity: 0.35,
    transform: 'translate(2 2.5)',
  }));
  railG.appendChild(el('path', {
    d: `M${startX + 4} ${startY - 2}v-16M${startX + 16} ${startY - 18}v-17M${startX + 28} ${startY - 34}v-17M${startX + 40} ${startY - 50}v-17`,
    fill: 'none',
    stroke: P.tealDark,
    'stroke-width': 2.0,
    'stroke-linecap': 'round',
  }));
  railG.appendChild(el('path', {
    d: `M${startX} ${startY - 14}L${startX + 44} ${startY - 72}h8`,
    fill: 'none',
    stroke: P.navyDeep,
    'stroke-width': 3.4,
    'stroke-linecap': 'round',
  }));
  railG.appendChild(el('path', {
    d: `M${startX} ${startY - 14.8}L${startX + 44} ${startY - 72.8}h8`,
    fill: 'none',
    stroke: P.rimFrame,
    'stroke-width': 1.0,
    'stroke-linecap': 'round',
    opacity: 0.85,
  }));
  parent.appendChild(railG);
}

/**
 * L2-L3 Bakeable Upgrade: Lineless Papercraft Elevator Shaft & Sliding Doors on F2..Fn
 * Drawn inside stairwell core left side with floor status indicator light (zero black stroke, zero <filter>).
 */
export function drawFloorElevatorL2(parent, sx, fy, coreW, floorH, floorNum) {
  const shaftH = floorH - 8;
  const ex = sx + 6;
  const ey = fy + 28;
  const ew = 28;
  const eh = Math.max(46, shaftH - 28);
  const eg = el('g', {
    class: 'l2-floor-elevator',
    'data-upgrade': 'floor_elevator',
    'data-floor': floorNum,
  });

  // Recessed outer elevator frame (warm deep navy papercut)
  eg.appendChild(paperShape(RR(ex - 2, ey - 10, ew + 4, eh + 10, 3), P.navyDeep, {
    shadow: 2,
    rim: true,
    rimColor: P.rimFrame,
    rimOpacity: 0.7,
  }));

  // Floor indicator transom above doors + glowing status LED
  eg.appendChild(el('rect', {
    x: ex + 2,
    y: ey - 7,
    width: ew - 4,
    height: 6,
    rx: 1.5,
    fill: '#14233C',
  }));
  eg.appendChild(circle(ex + 7, ey - 4, 1.7, '#3EF08B'));
  eg.appendChild(el('rect', {
    x: ex + 11,
    y: ey - 5.2,
    width: 11,
    height: 2.4,
    rx: 1,
    fill: '#F2C14E',
    opacity: 0.92,
  }));

  // Metallic cut-paper double sliding doors (left & right leaf)
  const leafW = (ew - 3) / 2;
  eg.appendChild(paperShape(RR(ex + 1, ey + 1, leafW, eh - 2, 1.2), '#A8BCC8', { shadow: 0, rim: true, rimColor: '#DCE8EF', rimOpacity: 0.7 }));
  eg.appendChild(paperShape(RR(ex + 2 + leafW, ey + 1, leafW, eh - 2, 1.2), '#9AB0BE', { shadow: 0, rim: true, rimColor: '#D4E2EA', rimOpacity: 0.6 }));

  // Subtle metallic highlight sheen & center seam (no black outline)
  eg.appendChild(el('rect', { x: ex + 3, y: ey + 6, width: 3.5, height: eh - 14, rx: 1, fill: '#E8F2F7', opacity: 0.45 }));
  eg.appendChild(el('rect', { x: ex + 1 + leafW, y: ey + 1, width: 1.2, height: eh - 2, fill: '#4A6378', opacity: 0.7 }));

  // Wall call-button panel right next to elevator frame
  const bx = ex + ew + 3.5;
  const by = ey + Math.round(eh * 0.46);
  eg.appendChild(paperShape(RR(bx, by, 5, 11, 1.4), P.creamCore, { shadow: 1, rim: false }));
  eg.appendChild(circle(bx + 2.5, by + 3.6, 1.2, '#3EF08B'));
  eg.appendChild(circle(bx + 2.5, by + 7.6, 1.2, P.coral));

  parent.appendChild(eg);
}

/**
 * L5 Foreground Upgrade: Floor Keycard Scanner on right landing wall (x: sx+50..sx+62, y: fy+10..fy+28)
 */
export function drawFloorKeycardL5(parent, sx, fy, floorNum) {
  const kx = sx + 50;
  const ky = fy + 10;
  const kg = el('g', { class: 'l5-floor-keycard', 'data-upgrade': 'floor_keycard', 'data-floor': floorNum });
  kg.appendChild(paperShape(RR(kx, ky, 12, 18, 2), P.navyDeep, {
    shadow: 2,
    rim: true,
    rimColor: P.rimFrame,
    rimOpacity: 0.75,
  }));
  kg.appendChild(el('rect', { x: kx + 2.2, y: ky + 6.5, width: 7.6, height: 8.5, rx: 1, fill: '#274563' }));
  kg.appendChild(circle(kx + 6, ky + 3.8, 1.8, '#3EF08B'));
  kg.appendChild(el('rect', { x: kx + 4, y: ky + 9, width: 4, height: 3, rx: 0.5, fill: '#D9EEF4', opacity: 0.7 }));
  parent.appendChild(kg);
}

/**
 * L2-L3: Unbuilt residential slot (dims to deep navy at night so occupied LED rooms pop!)
 */
export function drawUnbuiltRoomSlot(parent, sxSlot, fy, slotW, floorH, canBuild) {
  const h = floorH - 8;
  parent.appendChild(el('rect', {
    x: sxSlot,
    y: fy,
    width: slotW,
    height: h,
    fill: canBuild ? '#EFE7D6' : '#E3DBCC',
    'data-sb-tod': 'cavity-unbuilt',
  }));
  // Subtle recessed shadowbox inner bay & paper corner ticks
  parent.appendChild(el('rect', { x: sxSlot, y: fy, width: slotW, height: 5, fill: P.navyDeep, opacity: 0.12 }));
  parent.appendChild(el('rect', { x: sxSlot, y: fy + 5, width: 4, height: h - 5, fill: P.navyDeep, opacity: 0.09 }));
  parent.appendChild(el('rect', { x: sxSlot + 6, y: fy + 6, width: slotW - 12, height: h - 12, rx: 6, fill: P.paperWhite, opacity: 0.28 }));
  const strokeCol = canBuild ? P.tealMid : '#9B8E7A';
  parent.appendChild(el('rect', {
    x: sxSlot + 10,
    y: fy + 10,
    width: slotW - 20,
    height: h - 20,
    rx: 5,
    fill: 'none',
    stroke: strokeCol,
    'stroke-width': 1.8,
    'stroke-dasharray': canBuild ? '7 4' : '4 4',
    'data-sb-tod': 'unbuilt-stroke',
    'data-day-stroke': strokeCol,
  }));
  // Subtle masking-tape corner accents (top-left & bottom-right)
  parent.appendChild(el('path', { d: `M${sxSlot + 7} ${fy + 15}L${sxSlot + 17} ${fy + 7}L${sxSlot + 21} ${fy + 11}L${sxSlot + 11} ${fy + 19}Z`, fill: '#DFCFAF', opacity: 0.65 }));
  parent.appendChild(el('path', { d: `M${sxSlot + slotW - 21} ${fy + h - 11}L${sxSlot + slotW - 11} ${fy + h - 19}L${sxSlot + slotW - 7} ${fy + h - 15}L${sxSlot + slotW - 17} ${fy + h - 7}Z`, fill: '#DFCFAF', opacity: 0.65 }));
  const textCol = canBuild ? P.tealDark : '#6F6152';
  const lbl = thaiLabel(
    sxSlot + slotW / 2,
    fy + 52,
    canBuild ? '+ สร้างห้อง' : 'ต้องมีบันได',
    { size: 13, fill: textCol, weight: 800 }
  );
  lbl.setAttribute('data-sb-tod', 'unbuilt-text');
  lbl.setAttribute('data-day-fill', textCol);
  parent.appendChild(lbl);
  appendCavityShading(parent, sxSlot, fy, slotW, h);
}

/**
 * L2-L3: Vacant room (rolling shutter + tilted "ว่างให้เช่า" card; dims to deep navy at night!)
 */
export function drawVacantRoomScene(parent, rx, ry, rw, rh) {
  const g = el('g', { class: 'room-vacant', transform: `translate(${rx} ${ry})` });
  g.appendChild(el('rect', {
    x: 0,
    y: 0,
    width: rw,
    height: rh,
    fill: 'url(#grad-cavity-peach-day)',
    'data-sb-tod': 'cavity-vacant',
  }));

  // Rolling shutter body + horizontal slats
  const shutter = paperShape(RR(8, 22, rw - 16, rh - 28, 3), '#C8D4D2', {
    shadow: 2,
    rim: true,
    mainAttrs: { 'data-sb-tod': 'shutter-body' },
  });
  g.appendChild(shutter);
  for (let sy = 32; sy < rh - 10; sy += 9) {
    g.appendChild(el('rect', { x: 10, y: sy, width: rw - 20, height: 1.8, fill: P.shadowSoft, opacity: 0.16 }));
    g.appendChild(el('rect', { x: 10, y: sy + 1.8, width: rw - 20, height: 1, fill: P.paperWhite, opacity: 0.35 }));
  }

  // Tilted -3 deg Shadowbox card "ว่างให้เช่า" (dims cleanly to muted navy at night, still legible)
  const cx = rw / 2;
  const cy = rh / 2 + 7;
  const signW = Math.min(108, rw - 24);
  const signG = el('g', { transform: `rotate(-3 ${cx} ${cy})` });
  signG.appendChild(paperShape(RR(cx - signW / 2, cy - 16, signW, 32, 4), P.creamCore, {
    shadow: 2,
    thickness: 2,
    thickColor: P.peach,
    mainAttrs: { 'data-sb-tod': 'vacant-card' },
  }));
  signG.appendChild(el('rect', {
    x: cx - signW / 2 + 4,
    y: cy - 12,
    width: signW - 8,
    height: 24,
    rx: 2,
    fill: 'none',
    stroke: P.coral,
    'stroke-width': 1.4,
    'data-sb-tod': 'vacant-card-border',
  }));
  const vacTxt = thaiLabel(cx, cy + 5, 'ว่างให้เช่า', { size: 15, fill: P.coralDark, weight: 800 });
  vacTxt.setAttribute('data-sb-tod', 'vacant-card-text');
  signG.appendChild(vacTxt);
  g.appendChild(signG);

  appendCavityShading(g, 0, 0, rw, rh);
  parent.appendChild(g);
}

/**
 * L5: Vacant room solid cream top tab "Lv.x · ว่าง" (dims to muted navy at night)
 */
export function drawVacantRoomOverlayL5(parent, rx, ry, rw, roomLevel) {
  const tabW = Math.min(rw - 16, 86);
  const tabX = rx + (rw - tabW) / 2;
  const tabY = ry + 4;
  parent.appendChild(paperShape(RR(tabX, tabY, tabW, 18, 4), P.paperWhite, {
    shadow: 1,
    thickness: 1.4,
    thickColor: '#D6C6AE',
    mainAttrs: { 'data-sb-tod': 'vacant-tab' },
  }));
  const tabLbl = thaiLabel(rx + rw / 2, tabY + 13.5, `Lv.${roomLevel} · ว่าง`, {
    size: 12,
    fill: P.navyDeep,
    weight: 800,
    className: 'room-header-label',
  });
  tabLbl.setAttribute('data-sb-tod', 'vacant-tab-text');
  parent.appendChild(tabLbl);
}

function pickRoomTone(roomId) {
  const str = String(roomId || '');
  let sum = 0;
  for (let i = 0; i < str.length; i += 1) sum += str.charCodeAt(i);
  const tones = [
    { tod: 'cavity-warm', arch: '#F2DFC0', wainscot: '#E8CFA6' },
    { tod: 'cavity-peach', arch: '#F4D5C6', wainscot: '#E6BEA9' },
    { tod: 'cavity-mint', arch: '#DCEEE5', wainscot: '#C5DDD2' },
  ];
  return tones[sum % tones.length];
}

/**
 * L2-L3: Occupied Shadowbox Room (Lv.1-3, width = rw, height = 96)
 * Includes backlit LED cavity, stepped arch, diamond tile floor, 1-3 windows, framed pictures,
 * pendant lamp + LED cone, right door, and all 8 lineless paperShape furniture items!
 */
export function drawOccupiedRoomScene(parent, roomObj, rx, ry, rw, rh) {
  const g = el('g', { class: 'room-occupied', transform: `translate(${rx} ${ry})` });
  const tone = pickRoomTone(roomObj.id);
  const defaultGrad = tone.tod === 'cavity-peach'
    ? 'url(#grad-cavity-peach-day)'
    : tone.tod === 'cavity-mint'
      ? 'url(#grad-cavity-mint-day)'
      : 'url(#grad-cavity-glow-day)';

  // 1. Backlit LED core wall
  g.appendChild(el('rect', {
    x: 0,
    y: 0,
    width: rw,
    height: rh,
    fill: defaultGrad,
    class: 'room-wall',
    'data-occupied': '1',
    'data-sb-tod': tone.tod,
  }));

  // 2. Stepped architectural recessed arch panel
  const archD = `M0 0h${rw}v${rh}h-${rw}z M12 14Q${rw / 2} 4 ${rw - 12} 14V${rh - 18}H12Z`;
  g.appendChild(paperShape(archD, tone.arch, { shadow: 2, fillRule: 'evenodd', rim: true, rimOpacity: 0.45 }));

  // 2b. Crisp Shadow Box recessed inner cavity depth (stacked cardstock top & left cast shadow, zero blur/filter)
  g.appendChild(el('rect', { x: 0, y: 0, width: rw, height: 5.5, fill: '#14233C', opacity: 0.14 }));
  g.appendChild(el('rect', { x: 0, y: 5.5, width: 4.5, height: rh - 5.5, fill: '#14233C', opacity: 0.11 }));
  g.appendChild(el('rect', { x: 0, y: rh - 2, width: rw, height: 2, fill: '#FFFDF8', opacity: 0.35 }));

  // 3. Wainscoting, chair rail, baseboard & Perspective Diamond Tile Floor
  g.appendChild(el('rect', { x: 0, y: 64, width: rw, height: 14, fill: tone.wainscot, opacity: 0.68 }));
  g.appendChild(el('rect', { x: 0, y: 63.2, width: rw, height: 1.6, fill: P.paperWhite, opacity: 0.55 }));
  g.appendChild(el('rect', { x: 0, y: 64.8, width: rw, height: 1, fill: P.woodDark, opacity: 0.16 }));
  g.appendChild(el('path', { d: `M0 78h${rw}l4 18h-${rw + 8}z`, fill: 'url(#pat-diamond-floor)' }));
  g.appendChild(el('rect', { x: 0, y: 75.5, width: rw, height: 2.8, fill: '#B6895B', opacity: 0.72 }));
  g.appendChild(el('path', { d: `M0 78.2h${rw}`, stroke: '#7A4F2B', 'stroke-width': 1.1, opacity: 0.5 }));

  // 3a. Vintage woven rug with side fringe tassels (drawn under furniture & actors so nothing overlaps)
  const furnEarly = roomObj.furniture || {};
  if (furnEarly.comfort === 'comf_rug') {
    const rug = el('g', { class: 'furn-item', 'data-furn': 'comf_rug' });
    const rugW = Math.min(rw - 44, roomObj.width >= 2 ? 120 : 68);
    const rugX = Math.round((rw - rugW) / 2);
    // Fringe tassels left & right
    for (let fy = 83.5; fy <= 91.5; fy += 2.6) {
      rug.appendChild(l(`M${rugX - 3} ${fy}h3.5M${rugX + rugW - 0.5} ${fy}h3.5`, P.creamCore, 1.1, { opacity: 0.85 }));
    }
    rug.appendChild(paperShape(RR(rugX, 82, rugW, 11, 2), P.coralDark, { shadow: 1 }));
    rug.appendChild(el('rect', { x: rugX + 4, y: 84, width: rugW - 8, height: 7, rx: 1, fill: P.mustard, opacity: 0.88 }));
    rug.appendChild(el('rect', { x: rugX + 9, y: 85.8, width: rugW - 18, height: 3.4, rx: 0.8, fill: P.tealDark, opacity: 0.88 }));
    // Center cream diamond motif
    const rcx = rugX + rugW / 2;
    rug.appendChild(el('path', { d: `M${rcx} 85.2L${rcx + 5} 87.5L${rcx} 89.8L${rcx - 5} 87.5Z`, fill: P.creamCore, opacity: 0.9 }));
    g.appendChild(rug);
  }

  // 3b. Structural Upgrades (permanent in room.upgrades): thick_wall & sound_floor
  const upgrades = roomObj.upgrades || {};
  if (upgrades.thick_wall) {
    const tw = el('g', { class: 'room-upgrade', 'data-upgrade': 'thick_wall' });
    tw.appendChild(paperShape(R(0, 0, 10, 78), '#9EA8AD', { shadow: 2, rim: true, rimColor: '#CFD8DC', rimOpacity: 0.7 }));
    tw.appendChild(paperShape(R(rw - 10, 0, 10, 78), '#9EA8AD', { shadow: 2, rim: true, rimColor: '#CFD8DC', rimOpacity: 0.7 }));
    tw.appendChild(el('rect', { x: 2, y: 8, width: 2.5, height: 62, fill: '#7B878D', opacity: 0.45 }));
    tw.appendChild(el('rect', { x: rw - 4.5, y: 8, width: 2.5, height: 62, fill: '#7B878D', opacity: 0.45 }));
    g.appendChild(tw);
  }
  if (upgrades.sound_floor) {
    const sf = el('g', { class: 'room-upgrade', 'data-upgrade': 'sound_floor' });
    sf.appendChild(paperShape(RR(8, 80, rw - 16, 14, 2), '#B98C62', { shadow: 1, rim: true, rimColor: '#E8CFA6', rimOpacity: 0.65 }));
    sf.appendChild(el('rect', { x: 11, y: 83, width: rw - 22, height: 8, rx: 1, fill: '#C99F76', opacity: 0.75 }));
    g.appendChild(sf);
  }

  // 4. Slanted sunlight window(s): 1 for Lv.1, 2 for Lv.2, 3 for Lv.3 + tied curtains & windowsill succulent
  const winCount = Math.max(1, Math.min(3, roomObj.width || 1));
  const winXs = winCount === 1
    ? [62]
    : winCount === 2
      ? [72, rw - 116]
      : [72, Math.round(rw / 2 - 19), rw - 116];
  const hasBlinds = furnEarly.window === 'cool_blinds';
  const curtainCol = tone.tod === 'cavity-mint' ? '#7BB5A9' : (tone.tod === 'cavity-peach' ? '#E4988A' : '#E7B96E');
  for (const wx of winXs) {
    const wy = 28;
    const winG = el('g', { class: 'room-window' });
    winG.appendChild(el('rect', {
      x: wx,
      y: wy,
      width: 38,
      height: 28,
      rx: 2,
      fill: '#D4EEF2',
      class: 'room-window-pane',
      'data-sb-tod': 'win-pane',
    }));
    // Crisp window pane glint
    winG.appendChild(el('path', { d: `M${wx + 4} ${wy + 24}L${wx + 14} ${wy + 4}h4L${wx + 8} ${wy + 24}Z`, fill: P.paperWhite, opacity: 0.36 }));
    winG.appendChild(el('path', {
      d: `M${wx + 4} ${wy + 28}L${wx + 36} ${wy + 28}L${wx + 24} ${rh - 4}L${wx - 10} ${rh - 4}Z`,
      fill: '#FFFDF5',
      opacity: 0.24,
      'data-sb-tod': 'sun-beam',
    }));
    winG.appendChild(paperShape(`M${wx - 2} ${wy - 2}h42v32h-42z M${wx + 2} ${wy + 2}v24h34v-24z`, P.creamCore, {
      shadow: 1,
      fillRule: 'evenodd',
    }));
    winG.appendChild(l(`M${wx + 19} ${wy}v28M${wx} ${wy + 14}h38`, '#D6B892', 1.6));
    // Soft tied-back paper-cut curtains (when blinds are not installed)
    if (!hasBlinds) {
      winG.appendChild(l(`M${wx - 5} ${wy - 3.5}h48`, P.woodDark, 1.6));
      winG.appendChild(paperShape(`M${wx - 3} ${wy - 2}h9q-1 13-6 18l4 12h-7z`, curtainCol, { shadow: 1, rim: false }));
      winG.appendChild(paperShape(`M${wx + 32} ${wy - 2}h9v30h-7l4-12q-5-5-6-18z`, curtainCol, { shadow: 1, rim: false }));
    }
    // Layered windowsill ledge + miniature potted succulent
    winG.appendChild(paperShape(RR(wx - 4, wy + 28, 46, 3.6, 1), P.woodLight, { shadow: 1, thickness: 1, thickColor: P.woodWarm }));
    winG.appendChild(paperShape(`M${wx + 27} ${wy + 23.5}h6l-1 4.5h-4z`, P.coral, { shadow: 0, rim: false }));
    winG.appendChild(circle(wx + 30, wy + 22, 2.6, P.leafDark));
    winG.appendChild(circle(wx + 28.4, wy + 22.8, 1.8, P.leafLight));
    g.appendChild(winG);
  }

  // 5. Deterministic wall decor variety (landscape art / botanical print / round wall clock)
  let roomHash = 0;
  const rIdStr = String(roomObj.id || '');
  for (let i = 0; i < rIdStr.length; i += 1) roomHash += rIdStr.charCodeAt(i);
  const artVariant = roomHash % 3;
  if (rw >= 148) {
    const picX = winCount === 1 ? 106 : 124;
    if (artVariant === 2) {
      // Miniature round paper-cut wall clock
      g.appendChild(paperShape(C(picX + 7, 42, 7.2), P.woodWarm, { shadow: 1 }));
      g.appendChild(circle(picX + 7, 42, 5.4, P.creamCore));
      g.appendChild(l(`M${picX + 7} 42v-3.2M${picX + 7} 42l2.6 1.2`, P.navyDeep, 1.1));
      g.appendChild(circle(picX + 7, 42, 0.9, P.coral));
    } else if (artVariant === 1) {
      // Botanical leaf print frame
      g.appendChild(paperShape(RR(picX, 34, 14, 17, 2), P.tealDark, { shadow: 1 }));
      g.appendChild(el('rect', { x: picX + 2.2, y: 36.2, width: 9.6, height: 12.6, fill: P.creamCore }));
      g.appendChild(f(`M${picX + 7} 47c-3.5-2-4-6.5 0-9 4 2.5 3.5 7 0 9z`, P.leafDark));
      g.appendChild(l(`M${picX + 7} 39.5v7.5`, P.leafLight, 0.9));
    } else {
      // Layered miniature mountain sunset frame
      g.appendChild(paperShape(RR(picX, 34, 14, 17, 2), P.coral, { shadow: 1 }));
      g.appendChild(el('rect', { x: picX + 2.2, y: 36.2, width: 9.6, height: 12.6, fill: '#FDEAC2' }));
      g.appendChild(circle(picX + 8.5, 40.5, 2.2, P.mustard));
      g.appendChild(f(`M${picX + 2.2} 48.8L${picX + 5.8} 43.2L${picX + 8.6} 46.2L${picX + 10.6} 44.2L${picX + 11.8} 48.8Z`, P.tealMid));
    }
  }
  if (winCount >= 2) {
    const shelfX = Math.round(rw / 2 - 22);
    g.appendChild(paperShape(R(shelfX, 58, 44, 4), P.woodWarm, { shadow: 1, thickness: 1, thickColor: P.woodDark }));
    g.appendChild(paperShape(RR(shelfX + 5, 48, 8, 10, 1), P.tealMid, { shadow: 1 }));
    g.appendChild(paperShape(RR(shelfX + 15, 50, 7, 8, 1), P.coral, { shadow: 1 }));
    g.appendChild(paperShape(RR(shelfX + 25, 49, 12, 9, 1.5), P.mustard, { shadow: 1 }));
    g.appendChild(el('rect', { x: shelfX + 7.5, y: 50, width: 1.5, height: 6, fill: P.creamCore, opacity: 0.6 }));
  }

  // 6. Hanging pendant lamp(s) + warm LED cone
  const lampXs = winCount === 1 ? [80] : winCount === 2 ? [92, rw - 92] : [92, Math.round(rw / 2), rw - 92];
  for (const lx of lampXs) {
    g.appendChild(l(`M${lx} 0v14`, P.navyDeep, 1.3));
    g.appendChild(el('path', {
      d: `M${lx - 6} 20h12l24 68h-60z`,
      fill: 'url(#grad-lamp-cone)',
      opacity: 0.12,
      'data-sb-tod': 'lamp-cone',
    }));
    g.appendChild(paperShape(`M${lx - 9} 20q9-10.5 18 0z`, P.mustard, { shadow: 1, rim: true, rimColor: P.paperWhite, rimOpacity: 0.65 }));
    g.appendChild(el('rect', { x: lx - 8, y: 19, width: 16, height: 1.5, fill: P.mustardDark, opacity: 0.65 }));
    g.appendChild(circle(lx, 21, 2.5, '#FFF8D6'));
  }

  // 7. Right room door (x: rw-24..rw-5, y: 40..90) + optional seal_door rubber frame (clear of sec_deadbolt at rw-21..rw-12, y 59..72)
  const doorX = rw - 24;
  if (upgrades.seal_door) {
    const sd = el('g', { class: 'room-upgrade', 'data-upgrade': 'seal_door' });
    // Deep navy rubber gasket around door perimeter (top, left outer strip, right outer strip, bottom sweep)
    sd.appendChild(paperShape(
      `M${doorX - 2} 38h23v53h-23z M${doorX + 0.5} 40.5v48h18v-48z`,
      P.navyDeep,
      { shadow: 1, fillRule: 'evenodd', rim: true, rimColor: P.tealSoft, rimOpacity: 0.55 }
    ));
    g.appendChild(sd);
  }
  g.appendChild(paperShape(RR(doorX, 40, 19, 50, 1.5), P.woodWarm, { shadow: 2, rim: true, rimColor: P.woodLight, rimOpacity: 0.55 }));
  g.appendChild(el('rect', { x: doorX + 3, y: 44, width: 13, height: 18, rx: 1, fill: P.woodDark, opacity: 0.45 }));
  g.appendChild(el('rect', { x: doorX + 4, y: 45, width: 11, height: 1.2, fill: P.woodLight, opacity: 0.38 }));
  g.appendChild(el('rect', { x: doorX + 3, y: 66, width: 13, height: 20, rx: 1, fill: P.woodDark, opacity: 0.45 }));
  g.appendChild(el('rect', { x: doorX + 4, y: 67, width: 11, height: 1.2, fill: P.woodLight, opacity: 0.38 }));
  // Miniature door tag + brass handle plate
  g.appendChild(el('rect', { x: doorX + 6.5, y: 48, width: 6, height: 3.4, rx: 0.8, fill: P.creamCore, opacity: 0.85 }));
  g.appendChild(el('rect', { x: doorX + 3.2, y: 62.5, width: 2.6, height: 5.5, rx: 1, fill: P.mustardDark }));
  g.appendChild(circle(doorX + 4.5, 65, 1.8, P.mustard));

  // 8. L3 Non-overlapping Back Furniture (all 8 items in lineless paperShape + Multi-Step Shadow)
  const furn = roomObj.furniture || {};

  // 8a. sec_cctv: top-left ceiling (x: 6..26, y: 22..32)
  if (furn.security === 'sec_cctv') {
    const cctv = el('g', { class: 'furn-item', 'data-furn': 'sec_cctv' });
    cctv.appendChild(l('M6 22h6v5', P.tealDark, 2.2));
    cctv.appendChild(paperShape('M10 23l14 3-2 6-13-3z', '#EEF4F6', { shadow: 1 }));
    cctv.appendChild(f('M22 26l4 1-1 4-4-1z', P.navyDeep));
    cctv.appendChild(circle(15, 26.5, 1.6, '#FF4B4B'));
    g.appendChild(cctv);
  }

  // 8b. sec_deadbolt: digital keypad lock mounted on right door (x: rw-21..rw-12, y: 59..72)
  if (furn.security === 'sec_deadbolt') {
    const bolt = el('g', { class: 'furn-item', 'data-furn': 'sec_deadbolt' });
    const bx = rw - 21;
    bolt.appendChild(paperShape(RR(bx, 59, 9, 13, 1.5), P.navyDeep, { shadow: 1, rim: true, rimColor: P.rimFrame }));
    bolt.appendChild(el('rect', { x: bx + 1.8, y: 61, width: 5.4, height: 4, rx: 0.5, fill: '#4BE08B' }));
    bolt.appendChild(circle(bx + 3.2, 67.5, 0.9, P.mustard));
    bolt.appendChild(circle(bx + 5.8, 67.5, 0.9, P.mustard));
    bolt.appendChild(circle(bx + 4.5, 69.8, 0.9, P.paperWhite));
    g.appendChild(bolt);
  }

  // 8c. bed_basic / bed_bunk
  if (furn.bed === 'bed_basic') {
    const bed = el('g', { class: 'furn-item', 'data-furn': 'bed_basic' });
    bed.appendChild(el('ellipse', { cx: 32, cy: 90.5, rx: 22, ry: 2.2, fill: P.shadowSoft, opacity: 0.16 }));
    bed.appendChild(paperShape(R(8, 69, 5, 22), P.woodDark, { shadow: 2 }));
    bed.appendChild(el('rect', { x: 9.2, y: 71, width: 1.6, height: 16, fill: P.woodWarm, opacity: 0.6 }));
    bed.appendChild(paperShape(R(51, 76, 5, 15), P.woodDark, { shadow: 2 }));
    bed.appendChild(paperShape(RR(12, 76, 40, 12, 2), P.woodWarm, { shadow: 2, thickness: 1.2, thickColor: P.woodDark }));
    bed.appendChild(paperShape(RR(13, 71.5, 13, 6.5, 2.2), P.paperWhite, { shadow: 1 }));
    bed.appendChild(el('rect', { x: 14.5, y: 73, width: 9.5, height: 1.6, rx: 0.8, fill: '#E8DFCF' }));
    bed.appendChild(paperShape(RR(25, 76, 26, 9, 1.5), P.coral, { shadow: 1 }));
    // Folded cream duvet cuff & pastel quilt highlight strips
    bed.appendChild(el('rect', { x: 25, y: 76, width: 5, height: 9, rx: 1, fill: '#FCE4E6' }));
    bed.appendChild(el('rect', { x: 32, y: 78, width: 17, height: 2, rx: 1, fill: '#F09098', opacity: 0.72 }));
    bed.appendChild(el('rect', { x: 32, y: 81.8, width: 17, height: 1.4, rx: 0.7, fill: P.coralDark, opacity: 0.4 }));
    g.appendChild(bed);
  } else if (furn.bed === 'bed_bunk') {
    const bunk = el('g', { class: 'furn-item', 'data-furn': 'bed_bunk' });
    bunk.appendChild(el('ellipse', { cx: 32, cy: 90.5, rx: 22, ry: 2.2, fill: P.shadowSoft, opacity: 0.16 }));
    bunk.appendChild(paperShape(R(8, 40, 4.5, 51), P.woodDark, { shadow: 2 }));
    bunk.appendChild(paperShape(R(51.5, 40, 4.5, 51), P.woodDark, { shadow: 2 }));
    // Guardrail on upper bunk
    bunk.appendChild(el('rect', { x: 12.5, y: 42.5, width: 31, height: 2, rx: 0.8, fill: P.woodLight }));
    bunk.appendChild(paperShape(RR(12, 47, 40, 9, 2), P.woodWarm, { shadow: 2, thickness: 1, thickColor: P.woodDark }));
    bunk.appendChild(paperShape(RR(13, 43, 12, 5.5, 2), P.paperWhite, { shadow: 1 }));
    bunk.appendChild(paperShape(RR(24, 47, 27, 6.5, 1.5), P.tealMid, { shadow: 1 }));
    bunk.appendChild(el('rect', { x: 24, y: 47, width: 4.5, height: 6.5, rx: 1, fill: '#BEE3E8' }));
    bunk.appendChild(paperShape(RR(12, 75, 40, 11, 2), P.woodWarm, { shadow: 2, thickness: 1.2, thickColor: P.woodDark }));
    bunk.appendChild(paperShape(RR(13, 71, 12, 5.5, 2), P.paperWhite, { shadow: 1 }));
    bunk.appendChild(paperShape(RR(24, 75, 27, 8.5, 1.5), P.coral, { shadow: 1 }));
    bunk.appendChild(el('rect', { x: 24, y: 75, width: 4.5, height: 8.5, rx: 1, fill: '#FCE4E6' }));
    bunk.appendChild(l('M44 46v44M50 46v44M44 54h6M44 63h6M44 72h6M44 81h6', P.woodLight, 1.5));
    g.appendChild(bunk);
  }

  // 8d. decor_plant: Monstera plant under window with leaf veins (x: 62..82, y: 64..91)
  if (furn.decor === 'decor_plant') {
    const pl = el('g', { class: 'furn-item', 'data-furn': 'decor_plant' });
    const px = 70;
    const py = 91;
    pl.appendChild(el('ellipse', { cx: px + 1, cy: py, rx: 8.5, ry: 2, fill: P.shadowSoft, opacity: 0.16 }));
    pl.appendChild(paperShape(`M${px - 7} ${py - 11}h14l-2 11h-10z`, P.coral, { shadow: 2 }));
    pl.appendChild(paperShape(`M${px - 8} ${py - 13}h16v3h-16z`, P.coralDark, { shadow: 1 }));
    pl.appendChild(el('rect', { x: px - 6, y: py - 12.2, width: 12, height: 1, fill: '#F3A1A8', opacity: 0.6 }));
    pl.appendChild(paperShape(`M${px} ${py - 12}c-10-4-13-14-5-18 5 4 7 10 5 18z`, P.leafDark, { shadow: 1 }));
    pl.appendChild(paperShape(`M${px} ${py - 12}c10-4 13-14 5-18-5 4-7 10-5 18z`, P.leafDark, { shadow: 1 }));
    pl.appendChild(paperShape(`M${px - 1} ${py - 13}c-6-9-4-19 2-21 5 5 5 13-2 21z`, P.leafLight, { shadow: 1 }));
    pl.appendChild(paperShape(`M${px + 2} ${py - 13}c7-7 12-13 9-19-6 2-10 10-9 19z`, P.leafLight, { shadow: 1 }));
    pl.appendChild(l(`M${px - 1} ${py - 14}q-1-10 1-17M${px + 2} ${py - 14}q5-8 8-14`, '#AEE0C9', 0.9, { opacity: 0.65 }));
    g.appendChild(pl);
  }

  // 8e. decor_amulet: framed Thai talisman plaque beside right door (x: rw-40..rw-26, y: 34..50)
  if (furn.decor === 'decor_amulet') {
    const am = el('g', { class: 'furn-item', 'data-furn': 'decor_amulet' });
    const ax = rw - 40;
    am.appendChild(paperShape(RR(ax, 34, 14, 16, 2), P.mustard, { shadow: 1, thickness: 1 }));
    am.appendChild(el('rect', { x: ax + 2.5, y: 36.5, width: 9, height: 11, rx: 1, fill: P.coralDark }));
    am.appendChild(l(`M${ax + 7} 38.5v7M${ax + 4.5} 42h5`, '#FFF3C4', 1.2));
    g.appendChild(am);
  }

  // 8f. cool_ac: Inverter AC upper right (x: rw-50..rw-8, y: 22..33)
  if (furn.cooling === 'cool_ac') {
    const ac = el('g', { class: 'furn-item', 'data-furn': 'cool_ac' });
    const acX = rw - (furn.window ? 46 : 50);
    ac.appendChild(paperShape(RR(acX, 22, 42, 10.5, 2.5), P.paperWhite, {
      shadow: 2,
      thickness: 1.5,
      thickColor: '#CFD8D8',
    }));
    ac.appendChild(l(`M${acX + 4} 29h34`, P.tealMid, 2));
    ac.appendChild(circle(acX + 37, 25.5, 1.4, '#4BE08B'));
    g.appendChild(ac);
  }

  // 8g. cool_fan: standing fan (x: rw-50..rw-30, y: 56..91)
  if (furn.cooling === 'cool_fan') {
    const fan = el('g', { class: 'furn-item', 'data-furn': 'cool_fan' });
    const fx = rw - 40;
    fan.appendChild(paperShape(RR(fx - 8, 88, 16, 3.5, 1.5), P.navyDeep, { shadow: 1 }));
    fan.appendChild(l(`M${fx} 74v14`, P.tealDark, 2.4));
    fan.appendChild(paperShape(C(fx, 66, 9.5), '#DCE8E6', { shadow: 2, rim: true }));
    fan.appendChild(l(`M${fx - 6} 66h12M${fx} 60v12`, '#7E9BA0', 1.2));
    fan.appendChild(circle(fx, 66, 2.8, P.tealMid));
    g.appendChild(fan);
  }

  // 8h. cool_blinds: warm wooden slats over window(s)
  if (furn.window === 'cool_blinds') {
    const bl = el('g', { class: 'furn-item', 'data-furn': 'cool_blinds' });
    for (const wx of winXs) {
      bl.appendChild(paperShape(RR(wx - 1, 27, 40, 4, 1), P.woodDark, { shadow: 1 }));
      for (let sy = 32; sy <= 42; sy += 3.5) {
        bl.appendChild(el('rect', { x: wx, y: sy, width: 38, height: 2.2, rx: 0.6, fill: P.woodWarm }));
      }
      bl.appendChild(l(`M${wx + 35} 31v18`, P.creamCore, 1.1));
    }
    g.appendChild(bl);
  }

  // 8i. decor_aquarium: crystal fish tank on teak stand (x: 60..88, y: 60..91)
  if (furn.decor === 'decor_aquarium') {
    const aq = el('g', { class: 'furn-item', 'data-furn': 'decor_aquarium' });
    const ax = 60;
    aq.appendChild(paperShape(RR(ax, 76, 28, 15, 1.5), P.woodDark, { shadow: 2 }));
    aq.appendChild(paperShape(RR(ax + 1, 61, 26, 15, 1.8), '#9BE3EC', { shadow: 1, rim: true, rimColor: P.paperWhite }));
    aq.appendChild(el('rect', { x: ax + 3, y: 63, width: 22, height: 11, rx: 1, fill: '#47B2C2', opacity: 0.72 }));
    aq.appendChild(el('rect', { x: ax + 3, y: 72, width: 22, height: 2.5, fill: '#E5C687' }));
    aq.appendChild(el('ellipse', { cx: ax + 11, cy: 67.5, rx: 3.2, ry: 1.8, fill: P.coral }));
    aq.appendChild(el('ellipse', { cx: ax + 19, cy: 69.5, rx: 2.6, ry: 1.5, fill: P.mustard }));
    aq.appendChild(el('rect', { x: ax, y: 60, width: 28, height: 2.4, rx: 1, fill: P.navyDeep }));
    g.appendChild(aq);
  }

  // 8j. work slot: work_desk / work_bookshelf / work_minifridge
  if (furn.work === 'work_desk') {
    const dk = el('g', { class: 'furn-item', 'data-furn': 'work_desk' });
    const dx = roomObj.width >= 2 ? 92 : rw - 76;
    dk.appendChild(paperShape(R(dx + 2, 74, 3.5, 17), P.woodDark, { shadow: 1 }));
    // Side drawer pedestal with twin brass pulls
    dk.appendChild(paperShape(RR(dx + 22, 75, 10, 16, 1), P.woodDark, { shadow: 1 }));
    dk.appendChild(el('rect', { x: dx + 23.2, y: 76.5, width: 7.6, height: 5.5, rx: 0.6, fill: P.woodWarm }));
    dk.appendChild(el('rect', { x: dx + 23.2, y: 83.2, width: 7.6, height: 6, rx: 0.6, fill: P.woodWarm }));
    dk.appendChild(el('rect', { x: dx + 25.8, y: 78.8, width: 2.5, height: 1, rx: 0.4, fill: P.mustard }));
    dk.appendChild(el('rect', { x: dx + 25.8, y: 85.8, width: 2.5, height: 1, rx: 0.4, fill: P.mustard }));
    dk.appendChild(paperShape(RR(dx, 71, 34, 4.5, 1.2), P.woodWarm, { shadow: 2, thickness: 1.2, thickColor: P.woodDark }));
    dk.appendChild(el('rect', { x: dx + 1.5, y: 71.5, width: 31, height: 1.2, rx: 0.6, fill: P.woodLight, opacity: 0.75 }));
    // Flat papercut laptop with screen glint & keyboard base + ceramic mug with handle
    dk.appendChild(paperShape(RR(dx + 5, 62.5, 14, 8.5, 1.2), P.navyDeep, { shadow: 1 }));
    dk.appendChild(el('rect', { x: dx + 6.5, y: 64, width: 11, height: 5.2, fill: '#BCE6F2' }));
    dk.appendChild(el('path', { d: `M${dx + 7} 64h4l-3 5.2h-1z`, fill: '#FFFDF7', opacity: 0.68 }));
    dk.appendChild(el('rect', { x: dx + 4, y: 70.2, width: 16, height: 1.3, rx: 0.5, fill: '#4E677A' }));
    dk.appendChild(paperShape(RR(dx + 22, 66, 5, 5, 1), P.coral, { shadow: 1 }));
    dk.appendChild(el('path', { d: `M${dx + 27} 67.2q2.2 0 2.2 1.4t-2.2 1.4`, fill: 'none', stroke: P.coralDark, 'stroke-width': 1.1 }));
    g.appendChild(dk);
  } else if (furn.work === 'work_bookshelf') {
    const bs = el('g', { class: 'furn-item', 'data-furn': 'work_bookshelf' });
    const bx = roomObj.width >= 2 ? 96 : rw - 66;
    bs.appendChild(paperShape(RR(bx, 50, 22, 41, 1.8), P.woodDark, { shadow: 2 }));
    bs.appendChild(paperShape(RR(bx - 1.5, 48.5, 25, 3, 1.2), P.woodWarm, { shadow: 1 }));
    // Tiny potted plant perched on top of bookshelf
    bs.appendChild(paperShape(`M${bx + 12} 44h6l-1 4.5h-4z`, P.coral, { shadow: 1, rim: false }));
    bs.appendChild(circle(bx + 15, 42.5, 2.8, P.leafDark));
    bs.appendChild(circle(bx + 13.5, 43.2, 1.9, P.leafLight));
    bs.appendChild(el('rect', { x: bx + 2.5, y: 53, width: 17, height: 10, fill: '#5B3E2A' }));
    bs.appendChild(el('rect', { x: bx + 2.5, y: 66, width: 17, height: 10, fill: '#5B3E2A' }));
    bs.appendChild(el('rect', { x: bx + 2.5, y: 79, width: 17, height: 9, fill: '#5B3E2A' }));
    bs.appendChild(el('rect', { x: bx + 4, y: 55, width: 3.5, height: 8, fill: P.coral }));
    bs.appendChild(el('rect', { x: bx + 8.5, y: 56, width: 3.5, height: 7, fill: P.mustard }));
    bs.appendChild(el('rect', { x: bx + 13, y: 54.5, width: 4, height: 8.5, fill: P.tealSoft }));
    bs.appendChild(el('rect', { x: bx + 4, y: 68, width: 4, height: 8, fill: P.tealMid }));
    bs.appendChild(el('rect', { x: bx + 9, y: 69, width: 3.5, height: 7, fill: P.creamCore }));
    bs.appendChild(el('rect', { x: bx + 13.5, y: 67.5, width: 4, height: 8.5, fill: P.coral }));
    bs.appendChild(el('rect', { x: bx + 4.5, y: 82, width: 8, height: 5.5, rx: 0.8, fill: P.mustard }));
    bs.appendChild(el('rect', { x: bx + 13.5, y: 80.5, width: 4, height: 7, fill: P.leafLight }));
    g.appendChild(bs);
  } else if (furn.work === 'work_minifridge') {
    const fr = el('g', { class: 'furn-item', 'data-furn': 'work_minifridge' });
    const fx = roomObj.width >= 2 ? 96 : rw - 68;
    fr.appendChild(paperShape(RR(fx, 63, 20, 28, 3), '#E7F3EE', { shadow: 2, rim: true, rimColor: P.paperWhite }));
    fr.appendChild(el('rect', { x: fx + 2, y: 72, width: 16, height: 1.5, fill: '#B6CFC5' }));
    fr.appendChild(el('rect', { x: fx + 15, y: 66.5, width: 2.2, height: 4, rx: 1, fill: P.tealDark }));
    fr.appendChild(el('rect', { x: fx + 15, y: 76, width: 2.2, height: 6, rx: 1, fill: P.tealDark }));
    // Tiny cute fridge magnets & note
    fr.appendChild(el('rect', { x: fx + 4.5, y: 75.5, width: 5.5, height: 4.5, rx: 0.6, fill: P.creamCore }));
    fr.appendChild(circle(fx + 7.2, 75.5, 1.1, P.coral));
    fr.appendChild(circle(fx + 5.5, 67.5, 1.3, P.mustard));
    g.appendChild(fr);
  }

  // 8k. comfort slot: comf_lamp / comf_sofa / comf_tv_soundbar (comf_rug drawn on floor above)
  if (furn.comfort === 'comf_lamp') {
    const lm = el('g', { class: 'furn-item', 'data-furn': 'comf_lamp' });
    const lx = 58;
    lm.appendChild(paperShape(RR(lx - 5, 88, 10, 3, 1.5), P.navyDeep, { shadow: 1 }));
    lm.appendChild(l(`M${lx} 61v27`, P.woodDark, 2));
    lm.appendChild(paperShape(`M${lx - 7} 61L${lx - 4.5} 51H${lx + 4.5}L${lx + 7} 61Z`, P.mustard, { shadow: 1 }));
    lm.appendChild(el('path', {
      d: `M${lx - 6} 61h12l8 26h-28z`,
      fill: 'url(#grad-lamp-cone)',
      opacity: 0.16,
      'data-sb-tod': 'lamp-cone',
    }));
    g.appendChild(lm);
  } else if (furn.comfort === 'comf_sofa') {
    const sf = el('g', { class: 'furn-item', 'data-furn': 'comf_sofa' });
    const sx = roomObj.width >= 2 ? Math.round(rw / 2 - 26) : 56;
    const sw = roomObj.width >= 2 ? 52 : 42;
    // Wooden tapered legs
    sf.appendChild(paperShape(R(sx + 2, 86, 3, 5), P.woodDark, { shadow: 0, rim: false }));
    sf.appendChild(paperShape(R(sx + sw - 5, 86, 3, 5), P.woodDark, { shadow: 0, rim: false }));
    sf.appendChild(paperShape(RR(sx, 71, sw, 15, 3), P.tealMid, { shadow: 2, rim: true, rimColor: '#9CD1D6', rimOpacity: 0.45 }));
    sf.appendChild(paperShape(RR(sx + 3, 76, sw - 6, 11, 2), P.tealSoft, { shadow: 1, thickness: 1.2, thickColor: P.tealDark }));
    // Cushion divider line
    sf.appendChild(l(`M${sx + sw / 2} 77v9`, P.tealDark, 1, { opacity: 0.45 }));
    sf.appendChild(paperShape(RR(sx - 2, 75, 6, 13, 2), P.tealDark, { shadow: 1 }));
    sf.appendChild(paperShape(RR(sx + sw - 4, 75, 6, 13, 2), P.tealDark, { shadow: 1 }));
    sf.appendChild(paperShape(RR(sx + 6, 73, 10, 7, 2), P.mustard, { shadow: 1 }));
    sf.appendChild(paperShape(RR(sx + sw - 16, 73.5, 9, 6.5, 2), P.coral, { shadow: 1 }));
    // Folded cream throw blanket draped on right armrest
    sf.appendChild(paperShape(RR(sx + sw - 4.5, 74.5, 5.5, 8.5, 1.5), P.creamCore, { shadow: 1 }));
    g.appendChild(sf);
  } else if (furn.comfort === 'comf_tv_soundbar') {
    const tv = el('g', { class: 'furn-item', 'data-furn': 'comf_tv_soundbar' });
    const tx = roomObj.width >= 2 ? Math.round(rw / 2 - 22) : 64;
    tv.appendChild(paperShape(RR(tx, 27, 36, 20, 2), P.navyDeep, { shadow: 2, rim: true, rimColor: '#3B5478' }));
    tv.appendChild(el('rect', { x: tx + 2.5, y: 29.5, width: 31, height: 15, rx: 1, fill: '#2D6073' }));
    tv.appendChild(el('path', { d: `M${tx + 5} 42l8-6 6 4 7-7 5 9z`, fill: P.mustard, opacity: 0.65 }));
    tv.appendChild(el('path', { d: `M${tx + 3} 29.5h8l-5 15h-3z`, fill: '#FFFDF7', opacity: 0.22 }));
    tv.appendChild(paperShape(RR(tx + 4, 49, 28, 3.8, 1.5), '#25354C', { shadow: 1 }));
    tv.appendChild(circle(tx + 28, 50.9, 1, '#4BE08B'));
    g.appendChild(tv);
  }

  // 8l. pet slot: pet_condo (cat condo & cozy pet cushion, clear of faces/Zzz)
  if (furn.pet === 'pet_condo') {
    const pc = el('g', { class: 'furn-item', 'data-furn': 'pet_condo' });
    const px = roomObj.width >= 2 ? rw - 54 : rw - 46;
    pc.appendChild(paperShape(RR(px, 84, 20, 7, 2), P.woodWarm, { shadow: 1 }));
    pc.appendChild(paperShape(R(px + 8, 66, 4, 19), '#D8B788', { shadow: 1 }));
    pc.appendChild(l(`M${px + 8} 69h4M${px + 8} 72h4M${px + 8} 75h4M${px + 8} 78h4`, '#B6915E', 0.9));
    pc.appendChild(paperShape(RR(px + 2, 62, 16, 5, 1.5), P.creamCore, { shadow: 1 }));
    // Dangling toy ball under perch
    pc.appendChild(l(`M${px + 15.5} 67v5.5`, P.creamCore, 0.9));
    pc.appendChild(circle(px + 15.5, 73.5, 1.8, P.coral));
    pc.appendChild(paperShape(RR(px + 1, 75, 11, 9, 2), P.coral, { shadow: 1 }));
    pc.appendChild(circle(px + 6.5, 80, 2.8, P.navyDeep));
    // Cozy cushion beside condo
    pc.appendChild(paperShape(RR(px - 10, 86, 12, 5, 2.5), P.mustard, { shadow: 1 }));
    g.appendChild(pc);
  }

  // Low Japanese table with miniature teapot & teacup (placed in L2L3 so #room-privacy-layer cleanly covers it)
  const tableW = roomObj.width >= 2 ? 68 : 46;
  const tx = roomObj.width >= 2 ? Math.round(rw / 2 - tableW / 2) : 70;
  const ty = rh - 12;
  const tblG = el('g', { class: 'l5-room-table' });
  tblG.appendChild(el('ellipse', { cx: tx + tableW / 2, cy: ty + 10.5, rx: tableW * 0.44, ry: 2, fill: P.shadowSoft, opacity: 0.16 }));
  tblG.appendChild(paperShape(R(tx + 4, ty + 4, 3.8, 7), P.woodDark, { shadow: 1, rim: false }));
  tblG.appendChild(paperShape(R(tx + tableW - 7.8, ty + 4, 3.8, 7), P.woodDark, { shadow: 1, rim: false }));
  tblG.appendChild(paperShape(RR(tx, ty, tableW, 5, 1.5), P.woodWarm, { shadow: 2, thickness: 1.2 }));
  tblG.appendChild(el('rect', { x: tx + 2, y: ty + 0.8, width: tableW - 4, height: 1.2, rx: 0.6, fill: P.woodLight, opacity: 0.7 }));
  // Mini ceramic teapot & teacup perched on the low table
  tblG.appendChild(paperShape(RR(tx + 9, ty - 4.8, 6.5, 4.8, 2), P.tealMid, { shadow: 1, rim: false }));
  tblG.appendChild(circle(tx + 12.2, ty - 5.2, 1.2, P.mustard));
  tblG.appendChild(paperShape(RR(tx + 18, ty - 3.2, 3.8, 3.2, 0.8), P.creamCore, { shadow: 0, rim: false }));
  g.appendChild(tblG);

  appendCavityShading(g, 0, 0, rw, rh);
  parent.appendChild(g);
}

/**
 * L5 Foreground Overlay for Occupied Room:
 * - Crisp Deep Navy room header pill "Lv.x · y คน" at top-left
 */
export function drawOccupiedRoomOverlayL5(parent, roomObj, rx, ry, rw, rh, memberCount) {
  // Room header badge at top-left (x: rx+5..rx+63, y: ry+3..ry+19 — >=11px clear of right .night-clue-badge)
  const pillW = 58;
  parent.appendChild(paperShape(RR(rx + 5, ry + 3, pillW, 16, 3), P.navyDeep, {
    shadow: 1,
    rim: true,
    rimColor: P.rimFrame,
    rimOpacity: 0.7,
  }));
  parent.appendChild(thaiLabel(rx + 5 + pillW / 2, ry + 15, `Lv.${roomObj.level} · ${memberCount} คน`, {
    size: 12,
    fill: P.creamCore,
    weight: 800,
    className: 'room-header-label',
  }));
}

/**
 * L2-L3: F1 Social Hub Back Scenes (148x96) for all 3 amenities (and empty F1 slot).
 * Front counters & signboards live in drawF1AmenityOverlayL5() so actors stand BEHIND counters!
 */
function appendShadowBoxRecess(parent, w, h, rimColor = '#FFFDF8', rimOpacity = 0.32) {
  parent.appendChild(el('rect', { x: 0, y: 0, width: w, height: 5.5, fill: '#14233C', opacity: 0.16 }));
  parent.appendChild(el('rect', { x: 0, y: 5.5, width: 4.5, height: Math.max(0, h - 5.5), fill: '#14233C', opacity: 0.12 }));
  parent.appendChild(el('rect', { x: 0, y: h - 2, width: w, height: 2, fill: rimColor, opacity: rimOpacity }));
}

export function drawF1AmenityScene(parent, amenityId, ax, fy, slotW, floorH, level = 1) {
  const lv = Math.max(1, Math.min(3, Number(level) || 1));
  const w = slotW;
  const h = floorH - 8;
  const g = el('g', { class: `f1-scene f1-${amenityId}`, 'data-f1-level': String(lv), transform: `translate(${ax} ${fy})` });

  if (amenityId === 'coin_laundry') {
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grad-cavity-teal-day)', 'data-sb-tod': 'cavity-teal' }));
    // Subtle layered tile dado & cardstock floor step
    g.appendChild(el('rect', { x: 0, y: 60, width: w, height: 20, fill: '#CFE4E2', opacity: 0.45 }));
    g.appendChild(el('rect', { x: 0, y: 78, width: w, height: 2, fill: '#B0A085', opacity: 0.55 }));
    g.appendChild(el('rect', { x: 0, y: 80, width: w, height: 16, fill: '#D5C7AE' }));

    // Detergent shelf above washers (Lv.1) or stacked dryers (Lv.2+)
    if (lv >= 2) {
      [18, 66].forEach((mx) => {
        g.appendChild(paperShape(RR(mx + 2, 24, 36, 20, 2.5), lv >= 3 ? '#FFF7E8' : '#E5EFF0', { shadow: 1, thickness: 1.2 }));
        g.appendChild(el('circle', { cx: mx + 20, cy: 34, r: 7, fill: lv >= 3 ? P.mustard : P.tealSoft }));
        g.appendChild(el('circle', { cx: mx + 20, cy: 34, r: 4.5, fill: '#FFFDF7', opacity: 0.7 }));
      });
      if (lv >= 3) {
        // Warm overhead strip lamp for Lv.3 laundry center
        g.appendChild(el('rect', { x: 24, y: 21, width: 88, height: 3, rx: 1.5, fill: '#FFF2B2' }));
      }
    } else {
      g.appendChild(paperShape(R(18, 38, 88, 3.5), P.woodWarm, { shadow: 1 }));
      g.appendChild(paperShape(RR(26, 27, 10, 11, 2), P.coral, { shadow: 1 }));
      g.appendChild(paperShape(RR(40, 29, 9, 9, 2), P.mustard, { shadow: 1 }));
      g.appendChild(paperShape(RR(78, 26, 12, 12, 2), P.tealMid, { shadow: 1 }));
    }

    // Two front-loading washers with cutout drums & glowing cyan water
    [18, 66].forEach((mx) => {
      g.appendChild(paperShape(RR(mx, 46, 40, 42, 3), P.paperWhite, { shadow: 2, thickness: 1.6, thickColor: '#CFD8D8' }));
      g.appendChild(el('rect', { x: mx + 2, y: 48, width: 36, height: 8, rx: 1, fill: lv >= 3 ? '#FDE7BA' : '#DCEAE9' }));
      g.appendChild(circle(mx + 32, 52, 2, P.coral));
      g.appendChild(circle(mx + 26, 52, 1.6, lv >= 2 ? '#3EF08B' : P.tealMid));

      const dcx = mx + 20;
      const dcy = 72;
      g.appendChild(el('circle', { cx: dcx, cy: dcy, r: 12, fill: P.waterCyan, 'data-sb-tod': 'washer-water' }));
      g.appendChild(f(`M${dcx - 12} ${dcy + 1}q6-4 12 0t12 0a12 12 0 0 1-24 0z`, P.waterDeep));
      g.appendChild(circle(dcx - 4, dcy - 4, 2.2, P.paperWhite));
      g.appendChild(circle(dcx + 3, dcy - 2, 1.5, P.paperWhite));

      const bezelD = `${C(dcx, dcy, 13.5)} ${C(dcx, dcy, 9.8)}`;
      g.appendChild(paperShape(bezelD, lv >= 3 ? P.mustard : '#527885', { shadow: 1, fillRule: 'evenodd', rim: true, rimOpacity: 0.6 }));
    });

    appendShadowBoxRecess(g, w, h);
    appendCavityShading(g, 0, 0, w, h);
  } else if (amenityId === 'vending_noodle') {
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grad-cavity-glow-day)', 'data-sb-tod': 'cavity-warm' }));
    g.appendChild(el('rect', { x: 0, y: 78, width: w, height: 18, fill: 'url(#pat-diamond-floor)' }));

    // 3D layered noodle vending kiosk / mini-mart cooler on left-back
    g.appendChild(paperShape(RR(12, 30, 52, 56, 3), lv >= 3 ? P.tealDark : P.coral, { shadow: 2, thickness: 2 }));
    g.appendChild(paperShape(RR(16, 35, 32, 28, 2), P.paperWhite, { shadow: 1 }));
    [41, 49, 57].forEach((py, rowIdx) => {
      for (let c = 0; c < 4; c += 1) {
        const col = [P.mustard, P.coral, P.tealMid, P.leafDark][(rowIdx + c) % 4];
        g.appendChild(el('rect', { x: 19 + c * 7, y: py - 2, width: 5.2, height: 5.5, rx: 1, fill: col }));
      }
    });
    g.appendChild(el('rect', { x: 51, y: 42, width: 8, height: 12, rx: 1.5, fill: P.mustard }));
    g.appendChild(el('rect', { x: 17, y: 68, width: 30, height: 10, rx: 1.5, fill: P.navyDeep }));

    // Back shelves on right behind shop counter (richer at Lv.2–3)
    g.appendChild(paperShape(R(74, 42, 62, 4), P.woodWarm, { shadow: 1 }));
    g.appendChild(paperShape(R(74, 58, 62, 4), P.woodWarm, { shadow: 1 }));
    [78, 92, 108, 122].forEach((bx, i) => {
      g.appendChild(paperShape(RR(bx, 32, 10, 10, 1.5), i % 2 ? P.mustard : P.tealMid, { shadow: 1 }));
      g.appendChild(paperShape(RR(bx + 1, 49, 9, 9, 1.5), i % 2 ? P.coral : P.peach, { shadow: 1 }));
    });
    if (lv >= 2) {
      // Extra mini-mart top snack rack & warm fairy bulbs
      g.appendChild(paperShape(R(74, 28, 62, 3), P.woodDark, { shadow: 1 }));
      [80, 96, 112, 126].forEach((bx) => {
        g.appendChild(circle(bx, 25, 2.2, '#FFF0A8'));
      });
    }
    if (lv >= 3) {
      // Cafe espresso machine silhouette on back bar
      g.appendChild(paperShape(RR(80, 44, 18, 14, 2), P.navyDeep, { shadow: 1, rim: true, rimColor: P.mustard }));
      g.appendChild(circle(89, 50, 2.4, P.mustard));
    }

    // Hanging shop pendant light + LED cone
    const lx = 106;
    g.appendChild(l(`M${lx} 18v10`, P.navyDeep, 1.4));
    g.appendChild(el('path', {
      d: `M${lx - 5} 33h10l22 52h-54z`,
      fill: 'url(#grad-lamp-cone)',
      opacity: lv >= 3 ? 0.24 : 0.14,
      'data-sb-tod': 'lamp-cone',
    }));
    g.appendChild(paperShape(`M${lx - 8} 33q8-9 16 0z`, lv >= 3 ? P.mustard : P.coral, { shadow: 1 }));

    appendShadowBoxRecess(g, w, h);
    appendCavityShading(g, 0, 0, w, h);
  } else if (amenityId === 'parcel_desk') {
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grad-cavity-glow-day)', 'data-sb-tod': 'cavity-warm' }));
    g.appendChild(el('rect', { x: 0, y: 78, width: w, height: 18, fill: '#D5C3A5' }));

    if (lv >= 2) {
      // Smart Parcel Lockers bank on back wall (Lv.2–3)
      g.appendChild(paperShape(RR(14, 26, 86, 36, 2), P.tealDark, { shadow: 2, rim: true, rimColor: P.tealSoft }));
      for (let col = 0; col < 4; col += 1) {
        for (let row = 0; row < 2; row += 1) {
          const lx = 18 + col * 20;
          const ly = 30 + row * 15;
          g.appendChild(el('rect', { x: lx, y: ly, width: 17, height: 12, rx: 1.5, fill: (col + row) % 2 === 0 ? P.creamCore : '#E8D5B0' }));
          g.appendChild(circle(lx + 13.5, ly + 6, 1.2, P.navyDeep));
        }
      }
      if (lv >= 3) {
        // Smart CCTV / scanner screen on right wall
        g.appendChild(paperShape(RR(104, 28, 30, 22, 2), P.navyDeep, { shadow: 2, rim: true, rimColor: P.mustard }));
        g.appendChild(el('rect', { x: 107, y: 31, width: 24, height: 14, rx: 1, fill: '#274B63' }));
        g.appendChild(circle(113, 38, 2.2, '#3EF08B'));
        g.appendChild(el('rect', { x: 118, y: 35, width: 10, height: 2.2, fill: '#9EE8F0' }));
        g.appendChild(el('rect', { x: 118, y: 39, width: 7, height: 2.2, fill: P.mustard }));
      }
    } else {
      // Back storage shelves full of taped cardboard boxes (Lv.1)
      [38, 54].forEach((sy) => {
        g.appendChild(paperShape(R(14, sy, 120, 3.5), P.woodDark, { shadow: 1 }));
      });
      const shelfBoxes = [
        [18, 28, 18, 10], [40, 27, 22, 11], [68, 28, 16, 10], [92, 27, 24, 11],
        [22, 43, 20, 11], [48, 44, 16, 10], [72, 42, 22, 12], [100, 43, 18, 11],
      ];
      shelfBoxes.forEach(([bx, by, bw, bh], i) => {
        g.appendChild(paperShape(RR(bx, by, bw, bh, 1), i % 2 ? '#D9B27C' : '#E6C590', { shadow: 1, rim: false }));
        g.appendChild(l(`M${bx + bw / 2} ${by}v${bh}`, '#B57B3B', 1.4));
      });
    }

    // Stacked parcel pile on right
    g.appendChild(paperShape(RR(106, 72, 26, 15, 1.5), '#D9B27C', { shadow: 2 }));
    g.appendChild(l('M119 72v15', '#B57B3B', 1.6));
    g.appendChild(paperShape(RR(110, 59, 18, 13, 1.5), '#E6C590', { shadow: 1 }));
    g.appendChild(l('M119 59v13', '#B57B3B', 1.4));

    appendShadowBoxRecess(g, w, h);
    appendCavityShading(g, 0, 0, w, h);
  } else if (amenityId === 'parcel_locker') {
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grad-cavity-teal-day)', 'data-sb-tod': 'cavity-teal' }));
    g.appendChild(el('rect', { x: 0, y: 78, width: w, height: 18, fill: '#D5C3A5' }));
    g.appendChild(paperShape(RR(14, 24, 120, 62, 3), P.tealDark, { shadow: 2, rim: true, rimColor: P.tealSoft }));
    for (let c = 0; c < 4; c += 1) {
      for (let r = 0; r < 3; r += 1) {
        const lx = 19 + c * 28;
        const ly = 29 + r * 18;
        const isScreen = c === 1 && r === 1;
        g.appendChild(el('rect', { x: lx, y: ly, width: 24, height: 14, rx: 1.5, fill: isScreen ? '#244A61' : P.creamCore }));
        if (isScreen) {
          g.appendChild(el('rect', { x: lx + 4, y: ly + 4, width: 16, height: 6, rx: 1, fill: '#7EE2F0' }));
        } else {
          g.appendChild(circle(lx + 20, ly + 7, 1.3, P.coralDark));
        }
      }
    }
    appendShadowBoxRecess(g, w, h);
    appendCavityShading(g, 0, 0, w, h);
  } else if (amenityId === 'water_dispenser') {
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grad-cavity-mint-day)', 'data-sb-tod': 'cavity-mint' }));
    g.appendChild(el('rect', { x: 0, y: 78, width: w, height: 18, fill: 'url(#pat-diamond-floor)' }));
    g.appendChild(paperShape(RR(40, 26, 68, 60, 4), P.paperWhite, { shadow: 2, thickness: 2, thickColor: '#B5CCD1' }));
    g.appendChild(paperShape(RR(46, 32, 56, 18, 2), P.tealMid, { shadow: 1 }));
    g.appendChild(paperShape(RR(52, 54, 44, 24, 2), '#D7F1F5', { shadow: 1 }));
    g.appendChild(paperShape(RR(68, 60, 12, 16, 2), '#6FD3E6', { shadow: 1 }));
    g.appendChild(circle(98, 42, 3.2, P.mustard));
    appendShadowBoxRecess(g, w, h);
    appendCavityShading(g, 0, 0, w, h);
  } else if (amenityId === 'cafe') {
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grad-cavity-peach-day)', 'data-sb-tod': 'cavity-peach' }));
    g.appendChild(el('rect', { x: 0, y: 78, width: w, height: 18, fill: '#C8A882' }));
    // Menu chalkboard & espresso bar
    g.appendChild(paperShape(RR(18, 26, 46, 26, 2), P.navyDeep, { shadow: 1, rim: true, rimColor: P.woodLight }));
    g.appendChild(l('M24 34h26M24 41h32M24 47h20', P.creamCore, 1.6));
    g.appendChild(paperShape(RR(78, 34, 48, 28, 3), P.coralDark, { shadow: 2, thickness: 1.8 }));
    g.appendChild(paperShape(RR(84, 40, 24, 14, 2), P.paperWhite, { shadow: 1 }));
    g.appendChild(circle(116, 46, 3.2, P.mustard));
    appendShadowBoxRecess(g, w, h);
    appendCavityShading(g, 0, 0, w, h);
  } else if (amenityId === 'study_lounge') {
    g.appendChild(el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grad-cavity-glow-day)', 'data-sb-tod': 'cavity-warm' }));
    g.appendChild(el('rect', { x: 0, y: 78, width: w, height: 18, fill: '#D5C3A5' }));
    // Bookshelf + warm study lamp
    g.appendChild(paperShape(RR(14, 26, 44, 58, 2), P.woodWarm, { shadow: 2 }));
    [38, 52, 66].forEach((sy) => g.appendChild(l(`M18 ${sy}h36`, P.woodDark, 2)));
    [20, 27, 34, 42].forEach((bx, idx) => {
      g.appendChild(el('rect', { x: bx, y: 29, width: 5, height: 8, rx: 0.8, fill: [P.tealMid, P.coral, P.mustard, P.leafDark][idx % 4] }));
      g.appendChild(el('rect', { x: bx, y: 43, width: 5, height: 8, rx: 0.8, fill: [P.coral, P.mustard, P.tealDark, P.peach][idx % 4] }));
    });
    g.appendChild(paperShape(RR(68, 56, 66, 6, 2), P.woodLight, { shadow: 1 }));
    g.appendChild(paperShape(RR(74, 62, 6, 22, 1), P.woodDark, { shadow: 1 }));
    g.appendChild(paperShape(RR(122, 62, 6, 22, 1), P.woodDark, { shadow: 1 }));
    g.appendChild(paperShape(RR(88, 46, 22, 10, 1.5), P.navyDeep, { shadow: 1 }));
    appendShadowBoxRecess(g, w, h);
    appendCavityShading(g, 0, 0, w, h);
  }

  parent.appendChild(g);
}

/**
 * L5 Foreground Overlay for F1 Social Hub Amenities:
 * - Front counters (actors visiting F1 stand BEHIND these counters!)
 * - Crisp Shadowbox signboards for vending_noodle, coin_laundry, parcel_desk (Lv.1-3)
 */
export function drawF1AmenityOverlayL5(parent, amenityId, ax, fy, slotW, floorH, level = 1) {
  const lv = Math.max(1, Math.min(3, Number(level) || 1));
  const h = floorH - 8;
  const g = el('g', { class: `l5-overlay-${amenityId}`, 'data-f1-level': String(lv), transform: `translate(${ax} ${fy})` });

  if (amenityId === 'vending_noodle') {
    const cx = 72;
    const cy = 62;
    g.appendChild(paperShape(RR(cx, cy + 5, 68, 27, 2), lv >= 3 ? P.navyDeep : P.tealDark, { shadow: 2, rim: true, rimColor: lv >= 3 ? P.mustard : P.rimFrame }));
    g.appendChild(paperShape(RR(cx - 2, cy, 72, 7, 2), P.woodLight, { shadow: 2, thickness: 1.5, thickColor: P.woodDark }));
    g.appendChild(paperShape(RR(cx + 12, cy + 11, 44, 15, 2), P.creamCore, { shadow: 1 }));
    g.appendChild(thaiLabel(cx + 34, cy + 23, lv >= 3 ? 'คาเฟ่' : 'สั่งเลย', { size: 12, fill: P.coralDark, weight: 800 }));
    g.appendChild(paperShape(`M${cx + 8} ${cy - 8}h9l-1.5 8h-6z`, P.paperWhite, { shadow: 1 }));
    g.appendChild(el('rect', { x: cx + 8.5, y: cy - 5, width: 8, height: 2.5, fill: P.coral }));
    const signText = lv === 3 ? 'คาเฟ่ 24 ชม. Lv.3' : (lv === 2 ? 'มินิมาร์ท Lv.2' : '24 ชม. · บะหมี่');
    g.appendChild(paperSign(14, 4, 120, 19, signText, {
      frameFill: lv >= 3 ? P.navyDeep : P.coralDark,
      innerFill: P.creamCore,
      accentStroke: lv >= 3 ? P.mustard : null,
      textFill: P.coralDark,
    }));
  } else if (amenityId === 'coin_laundry') {
    g.appendChild(paperShape(`M112 ${h - 24}h26l-3 18h-20z`, P.woodLight, { shadow: 2, thickness: 1.4, thickColor: P.woodDark }));
    g.appendChild(paperShape(`M115 ${h - 24}q5-7 10-3 6-4 10 3z`, P.peach, { shadow: 1 }));
    g.appendChild(paperShape(RR(14, h - 10, 92, 6, 2), lv >= 3 ? P.navyDeep : P.tealDark, { shadow: 2, rim: true, rimColor: lv >= 3 ? P.mustard : P.rimFrame }));
    const signText = lv === 3 ? 'ศูนย์ซักอบ Lv.3' : (lv === 2 ? 'ซักอบด่วน Lv.2' : 'ซักอบ 24 ชม.');
    g.appendChild(paperSign(14, 4, 120, 19, signText, {
      frameFill: lv >= 3 ? P.navyDeep : P.tealDark,
      innerFill: P.paperWhite,
      accentStroke: lv >= 3 ? P.mustard : null,
      textFill: P.tealDark,
    }));
  } else if (amenityId === 'parcel_desk') {
    const cx = 16;
    const cy = 62;
    g.appendChild(paperShape(RR(cx, cy + 5, 84, 27, 2), lv >= 3 ? P.navyDeep : P.woodWarm, { shadow: 2, rim: true, rimColor: lv >= 3 ? P.mustard : P.woodLight }));
    g.appendChild(paperShape(RR(cx - 2, cy, 88, 7, 2), P.woodLight, { shadow: 2, thickness: 1.5, thickColor: P.woodDark }));
    g.appendChild(paperShape(RR(cx + 19, cy + 11, 46, 15, 2), P.creamCore, { shadow: 1 }));
    g.appendChild(thaiLabel(cx + 42, cy + 23, lv >= 2 ? 'ล็อกเกอร์' : 'พัสดุ', { size: 12, fill: P.coralDark, weight: 800 }));
    const signText = lv === 3 ? 'นิติอัจฉริยะ Lv.3' : (lv === 2 ? 'นิติ·ล็อกเกอร์' : 'รับฝากพัสดุ');
    g.appendChild(paperSign(14, 4, 120, 19, signText, {
      frameFill: P.navyDeep,
      innerFill: P.creamCore,
      accentStroke: lv >= 3 ? P.mustard : P.coral,
      textFill: P.coralDark,
    }));
  } else if (amenityId === 'parcel_locker') {
    g.appendChild(paperSign(14, 4, 120, 19, lv >= 2 ? `ล็อกเกอร์ Lv.${lv}` : 'ตู้ล็อกเกอร์', {
      frameFill: P.tealDark,
      innerFill: P.paperWhite,
      accentStroke: P.mustard,
      textFill: P.tealDark,
    }));
  } else if (amenityId === 'water_dispenser') {
    g.appendChild(paperSign(14, 4, 120, 19, lv >= 2 ? `ตู้น้ำดื่ม Lv.${lv}` : 'ตู้น้ำดื่ม 24 ชม.', {
      frameFill: P.tealMid,
      innerFill: P.paperWhite,
      accentStroke: null,
      textFill: P.tealDark,
    }));
  } else if (amenityId === 'cafe') {
    g.appendChild(paperShape(RR(14, 66, 120, 24, 2), P.woodWarm, { shadow: 2, rim: true, rimColor: P.woodLight }));
    g.appendChild(paperSign(14, 4, 120, 19, lv >= 2 ? `คาเฟ่ใต้หอ Lv.${lv}` : 'มุมกาแฟใต้หอ', {
      frameFill: P.coralDark,
      innerFill: P.creamCore,
      accentStroke: P.mustard,
      textFill: P.coralDark,
    }));
  } else if (amenityId === 'study_lounge') {
    g.appendChild(paperSign(14, 4, 120, 19, lv >= 2 ? `โถงอ่าน Lv.${lv}` : 'โถงอ่าน & ไวไฟ', {
      frameFill: P.navyDeep,
      innerFill: P.creamCore,
      accentStroke: P.tealSoft,
      textFill: P.navyDeep,
    }));
  }

  parent.appendChild(g);
}

/**
 * L2-L3: Empty F1 slot (dims at night to match unbuilt residential slots)
 */
export function drawEmptyF1Slot(parent, ax, fy, slotW, floorH, slotIdx) {
  const h = floorH - 8;
  parent.appendChild(el('rect', {
    x: ax,
    y: fy,
    width: slotW,
    height: h,
    fill: '#EFE7D6',
    'data-sb-tod': 'cavity-unbuilt',
  }));
  // Subtle recessed shadowbox bay + masking tape corners
  parent.appendChild(el('rect', { x: ax, y: fy, width: slotW, height: 5, fill: P.navyDeep, opacity: 0.12 }));
  parent.appendChild(el('rect', { x: ax, y: fy + 5, width: 4, height: h - 5, fill: P.navyDeep, opacity: 0.09 }));
  parent.appendChild(el('rect', { x: ax + 6, y: fy + 6, width: slotW - 12, height: h - 12, rx: 6, fill: P.paperWhite, opacity: 0.28 }));
  parent.appendChild(el('rect', {
    x: ax + 10,
    y: fy + 10,
    width: slotW - 20,
    height: h - 20,
    rx: 5,
    fill: 'none',
    stroke: P.tealMid,
    'stroke-width': 1.8,
    'stroke-dasharray': '6 4',
    'data-sb-tod': 'unbuilt-stroke',
    'data-day-stroke': P.tealMid,
  }));
  parent.appendChild(el('path', { d: `M${ax + 7} ${fy + 15}L${ax + 17} ${fy + 7}L${ax + 21} ${fy + 11}L${ax + 11} ${fy + 19}Z`, fill: '#DFCFAF', opacity: 0.65 }));
  parent.appendChild(el('path', { d: `M${ax + slotW - 21} ${fy + h - 11}L${ax + slotW - 11} ${fy + h - 19}L${ax + slotW - 7} ${fy + h - 15}L${ax + slotW - 17} ${fy + h - 7}Z`, fill: '#DFCFAF', opacity: 0.65 }));
  const lbl1 = thaiLabel(ax + slotW / 2, fy + 48, '+ ส่วนกลาง', { size: 13, fill: P.tealDark, weight: 800 });
  lbl1.setAttribute('data-sb-tod', 'unbuilt-text');
  lbl1.setAttribute('data-day-fill', P.tealDark);
  const lbl2 = thaiLabel(ax + slotW / 2, fy + 66, `F1 ช่อง ${slotIdx + 1}`, { size: 12, fill: '#6F6152', weight: 600 });
  lbl2.setAttribute('data-sb-tod', 'unbuilt-text');
  lbl2.setAttribute('data-day-fill', '#6F6152');
  parent.appendChild(lbl1);
  parent.appendChild(lbl2);
  appendCavityShading(parent, ax, fy, slotW, h);
}

/**
 * v0.2.7.1: Underground B1 Communal Zone (5 real slots)
 * Clearly separated from F1 by sidewalk (40px) + asphalt road (52px) + earth-cut strata (16px) = 108px gap.
 * Supports multi-slot zones (parking = 3 slots, storage = 1 slot, waste = 1 slot).
 */
export const B1_GROUND_GAP = 108;
export const B1_HEIGHT = 92;
/** Vertical distance between basement floors (B1 -> B2 -> B3), including the slab between them. */
export const BASEMENT_FLOOR_STEP = B1_HEIGHT + 10;

export function drawCommunalBasementB1(layerL2L3, layerL5, layerHits, bX, streetY, buildingW, b1Items, slotLeftX, DIM, depth = 1) {
  const zone = `B${depth}`;
  const b1Y = streetY + B1_GROUND_GAP + (depth - 1) * BASEMENT_FLOOR_STEP;
  const b1H = B1_HEIGHT;
  const gBack = el('g', {
    class: 'layer-b1-back',
    'data-communal-zone': zone,
    'data-street-y': String(streetY),
    'data-b1-y': String(b1Y),
  });
  const gFront = el('g', { class: 'layer-b1-front' });

  if (depth === 1) {
    // Ground-cut strata divider aligned cleanly with F1 building edges (bX .. bX + buildingW)
    const cutY = streetY + 92;
    const cutH = Math.max(12, B1_GROUND_GAP - 92);
    gBack.appendChild(el('rect', {
      class: 'b1-ground-curb',
      x: bX,
      y: cutY,
      width: buildingW,
      height: 4,
      fill: '#758CA6',
    }));
    gBack.appendChild(el('rect', {
      class: 'b1-earth-cut',
      x: bX,
      y: cutY + 4,
      width: buildingW,
      height: cutH - 4,
      fill: '#3B2F27',
    }));
    // Subtle papercut strata diagonal ticks & soil highlight along the earth cut
    let strataD = '';
    for (let sx = bX + 8; sx < bX + buildingW - 12; sx += 26) {
      strataD += `M${sx} ${cutY + cutH - 1}l8 -${Math.max(6, cutH - 6)}`;
    }
    gBack.appendChild(l(strataD, '#5E4B3E', 1.4));
  } else {
    // Earth slab between two basement floors
    gBack.appendChild(el('rect', { x: bX, y: b1Y - 10, width: buildingW, height: 10, fill: '#3B2F27' }));
  }
  gBack.appendChild(el('rect', {
    x: bX,
    y: b1Y - 3,
    width: buildingW,
    height: 4,
    rx: 1.5,
    fill: '#567091',
  }));

  // Outer concrete/navy basement shell
  gBack.appendChild(paperShape(RR(bX, b1Y, buildingW, b1H, 4), '#1B2B42', { shadow: 3, rim: true, rimColor: '#3A5373' }));
  // Left B1 access ramp / stairwell core (v0.2.8: center 'ทางลง' at size 10 clear of diagonal ramp line)
  gBack.appendChild(paperShape(RR(bX + 4, b1Y + 4, DIM.core - 8, b1H - 8, 2), '#263952', { shadow: 1 }));
  gBack.appendChild(l(`M${bX + 12} ${b1Y + 34}L${bX + DIM.core - 12} ${b1Y + 78}`, '#6D85A1', 3));
  gBack.appendChild(thaiLabel(bX + DIM.core / 2, b1Y + 22, 'ทางลง', { size: 10, fill: '#E4EEF8', weight: 700 }));

  // B1 Left Pillar Badge (clear of elevator shaft & F1 edge)
  gFront.appendChild(paperShape(RR(bX - 24, b1Y + 10, 28, 20, 4), P.tealDark, { shadow: 2, rim: true, rimColor: P.mustard }));
  gFront.appendChild(thaiLabel(bX - 10, b1Y + 24, zone, { size: 12, fill: P.paperWhite, weight: 800 }));

  const occupied = new Set();
  const maxB1Slots = Math.max(5, Math.round((buildingW - DIM.core) / DIM.slotW));
  for (const item of b1Items || []) {
    const start = Math.max(0, Math.floor(Number(item.startSlot) || 0));
    const slots = Math.max(1, Math.min(maxB1Slots, Math.floor(Number(item.slots) || 1)));
    const lv = Math.max(1, Math.min(3, Math.floor(Number(item.level) || 1)));
    for (let k = 0; k < slots; k += 1) occupied.add(start + k);
    const ix = slotLeftX(start) + 2;
    const iw = slots * DIM.slotW - 4;
    const iy = b1Y + 4;
    const ih = b1H - 8;

    const itemG = el('g', {
      class: `b1-item-${item.id}`,
      'data-b1-id': item.id,
      'data-slots': String(slots),
      'data-level': String(lv),
      transform: `translate(${ix} ${iy})`,
    });

    if (item.id === 'parking') {
      // Closed baked underground garage portal (Lv.1 = 10, Lv.2 = 25, Lv.3 = 50 cars)
      // Zero live parked cars rendered inside B1; vehicles enter/exit via ramp portal.
      const cap = lv >= 3 ? 50 : lv === 2 ? 25 : 10;
      const wallCol = lv >= 3 ? '#1C2A3C' : lv === 2 ? '#233245' : '#2B3A4D';
      const floorCol = lv >= 3 ? '#2B3B4E' : '#3A4A5E';
      itemG.appendChild(el('rect', { x: 0, y: 0, width: iw, height: ih, rx: 3, fill: wallCol }));
      itemG.appendChild(el('rect', { x: 0, y: ih - 16, width: iw, height: 16, fill: floorCol }));

      // Overhead light bars + subtle cardstock light cones (zero blur/filter)
      itemG.appendChild(el('path', {
        d: `M20 25.5h80l14 ${ih - 40}h-108z`,
        fill: lv >= 3 ? '#FFF2B8' : '#CFE8F5',
        opacity: 0.06,
      }));
      itemG.appendChild(el('path', {
        d: `M${iw - 112} 25.5h88l14 ${ih - 40}h-116z`,
        fill: lv >= 3 ? '#FFF2B8' : '#CFE8F5',
        opacity: 0.06,
      }));
      itemG.appendChild(el('rect', {
        x: 16,
        y: 22,
        width: 88,
        height: 3.5,
        rx: 1.5,
        fill: lv >= 3 ? '#FFF2B8' : '#E8F7FF',
        opacity: 0.9,
      }));
      itemG.appendChild(el('rect', {
        x: iw - 116,
        y: 22,
        width: 96,
        height: 3.5,
        rx: 1.5,
        fill: lv >= 3 ? '#FFF2B8' : '#E8F7FF',
        opacity: 0.9,
      }));
      // Center ceiling hanger bars framing the live .b1-garage-counter (y=4..26 in itemG coords)
      itemG.appendChild(el('rect', { x: iw / 2 - 36, y: 0, width: 2.5, height: 6, fill: '#14233C' }));
      itemG.appendChild(el('rect', { x: iw / 2 + 33.5, y: 0, width: 2.5, height: 6, fill: '#14233C' }));

      // Left Garage Entry Portal (aligned with portalEntryX = slotLeftX + 34)
      const gateX = 12;
      const gateY = 29;
      const gateW = 96;
      const gateH = ih - 39;
      itemG.appendChild(el('rect', {
        x: gateX - 3,
        y: gateY - 2,
        width: gateW + 6,
        height: gateH + 2,
        rx: 3,
        fill: '#14233C',
      }));
      itemG.appendChild(el('rect', {
        x: gateX,
        y: gateY,
        width: gateW,
        height: gateH,
        rx: 2,
        fill: '#0E1726',
      }));
      // Partial rolled-up shutter slats at portal top
      for (let sy = 0; sy < 3; sy += 1) {
        itemG.appendChild(el('rect', {
          x: gateX + 2,
          y: gateY + 2 + sy * 4,
          width: gateW - 4,
          height: 2.5,
          fill: lv >= 3 ? '#4C647E' : '#364A61',
        }));
      }
      // Portal safety side posts + entry indicator light
      itemG.appendChild(el('rect', { x: gateX - 5, y: gateY + 6, width: 4, height: gateH - 6, fill: '#F2C14E' }));
      itemG.appendChild(el('rect', { x: gateX + gateW + 1, y: gateY + 6, width: 4, height: gateH - 6, fill: '#F2C14E' }));
      itemG.appendChild(el('circle', { cx: gateX + gateW + 3, cy: gateY + 2, r: 2.8, fill: '#45C486' }));
      itemG.appendChild(thaiLabel(gateX + gateW / 2, gateY + 26, 'ทางเข้าลานใน', {
        size: 12,
        fill: '#F2C14E',
        weight: 800,
      }));

      // Level-specific baked interior visuals (x = 124 .. iw - 12, y >= 30 clear of live counter)
      const intX = 124;
      const intW = Math.max(120, iw - intX - 12);
      if (lv === 1) {
        // Lv.1 (10 cars): 2 recessed shadowed alcoves with static flat parked-car rear silhouettes
        const alcoveCount = Math.max(2, slots - 1);
        const alcoveGap = 10;
        const alcoveW = Math.floor((intW - alcoveGap * (alcoveCount - 1)) / alcoveCount);
        for (let a = 0; a < alcoveCount; a += 1) {
          const ax = intX + a * (alcoveW + alcoveGap);
          itemG.appendChild(el('rect', { x: ax, y: 30, width: alcoveW, height: ih - 42, rx: 2, fill: '#1D2B3B' }));
          // Static silhouette of parked car rear (flat papercut, zero live DOM)
          const carW = Math.min(48, alcoveW - 22);
          const carX = ax + Math.round((alcoveW - carW) / 2);
          const carY = ih - 32;
          itemG.appendChild(el('rect', { x: carX + 6, y: carY - 8, width: carW - 12, height: 10, rx: 2, fill: '#3A4F68' }));
          itemG.appendChild(el('rect', { x: carX, y: carY, width: carW, height: 13, rx: 2.5, fill: '#49617D' }));
          itemG.appendChild(el('rect', { x: carX + 3, y: carY + 3, width: 6, height: 3, rx: 1, fill: '#D95C66' }));
          itemG.appendChild(el('rect', { x: carX + carW - 9, y: carY + 3, width: 6, height: 3, rx: 1, fill: '#D95C66' }));
          itemG.appendChild(el('rect', { x: carX + 5, y: carY + 13, width: 8, height: 3, fill: '#14233C' }));
          itemG.appendChild(el('rect', { x: carX + carW - 13, y: carY + 13, width: 8, height: 3, fill: '#14233C' }));
        }
      } else if (lv === 2) {
        // Lv.2 (25 cars): Boom barrier + layered paper-cut safety pillar + deeper 3-bay silhouettes
        itemG.appendChild(el('rect', { x: intX - 3, y: ih - 35, width: 8, height: 22, rx: 1.5, fill: '#0E1A2E', opacity: 0.35 }));
        itemG.appendChild(el('rect', { x: intX - 4, y: ih - 36, width: 8, height: 22, rx: 1.5, fill: '#F2C14E' }));
        itemG.appendChild(el('rect', { x: intX + 1.5, y: ih - 36, width: 2.5, height: 22, rx: 1, fill: '#C99525' }));
        itemG.appendChild(el('path', {
          d: `M${intX + 2} ${ih - 33} L${intX + 34} ${ih - 46}`,
          stroke: '#D95C66',
          'stroke-width': 3.5,
          'stroke-linecap': 'round',
        }));
        itemG.appendChild(el('path', {
          d: `M${intX + 10} ${ih - 36} L${intX + 26} ${ih - 43}`,
          stroke: '#FBF5E6',
          'stroke-width': 2.5,
          'stroke-dasharray': '5 5',
        }));
        const galX = intX + 40;
        const galW = Math.max(96, intW - 40);
        itemG.appendChild(el('rect', { x: galX, y: 30, width: galW, height: ih - 42, rx: 2, fill: '#162333' }));
        const bayCount = 3;
        const bayW = galW / bayCount;
        for (let b = 0; b < bayCount; b += 1) {
          const bx = galX + b * bayW;
          if (b > 0) {
            itemG.appendChild(el('rect', { x: bx - 1.5, y: 32, width: 3, height: ih - 46, fill: '#F2C14E', opacity: 0.7 }));
          }
          const cw = Math.min(44, bayW - 14);
          const cx = bx + (bayW - cw) / 2;
          const cy = ih - 31;
          itemG.appendChild(el('rect', { x: cx + 5, y: cy - 8, width: cw - 10, height: 9, rx: 2, fill: b === 1 ? '#2A727E' : '#4E6782' }));
          itemG.appendChild(el('rect', { x: cx, y: cy, width: cw, height: 12, rx: 2, fill: b === 1 ? '#368796' : '#5E7A96' }));
          itemG.appendChild(el('rect', { x: cx + 3, y: cy + 3, width: 5, height: 2.8, rx: 1, fill: '#D95C66' }));
          itemG.appendChild(el('rect', { x: cx + cw - 8, y: cy + 3, width: 5, height: 2.8, rx: 1, fill: '#D95C66' }));
        }
      } else {
        // Lv.3 (50 cars): 2-tier automated Car Stacker steel tower (navy + brass) with stacked silhouettes
        itemG.appendChild(el('rect', { x: intX, y: 30, width: intW, height: ih - 42, rx: 2, fill: '#131E2E' }));
        const colCount = 3;
        const colW = intW / colCount;
        const upperDeckY = 50;
        const lowerDeckY = ih - 17;
        itemG.appendChild(el('rect', { x: intX + 3, y: upperDeckY, width: intW - 6, height: 3.5, fill: '#F2C14E' }));
        itemG.appendChild(el('rect', { x: intX + 3, y: lowerDeckY, width: intW - 6, height: 3, fill: '#B6841A' }));
        for (let c = 0; c < colCount; c += 1) {
          const cx = intX + c * colW;
          itemG.appendChild(el('rect', { x: cx + 2, y: 30, width: 4, height: ih - 42, fill: '#F2C14E', opacity: 0.85 }));
          const cw = Math.min(46, colW - 18);
          const carLeft = cx + (colW - cw) / 2;
          const topCol = c === 1 ? '#D95C66' : c === 2 ? '#2A727E' : '#6A83A0';
          itemG.appendChild(el('rect', { x: carLeft + 6, y: upperDeckY - 14, width: cw - 12, height: 6.5, rx: 1.5, fill: topCol }));
          itemG.appendChild(el('rect', { x: carLeft, y: upperDeckY - 8.5, width: cw, height: 7.5, rx: 2, fill: topCol }));
          itemG.appendChild(el('rect', { x: carLeft + 3, y: upperDeckY - 6, width: 5, height: 2.2, fill: '#FFF3B8' }));
          itemG.appendChild(el('rect', { x: carLeft + cw - 8, y: upperDeckY - 6, width: 5, height: 2.2, fill: '#FFF3B8' }));
          const botCol = c === 0 ? '#E3A72F' : c === 2 ? '#D95C66' : '#4E7AA8';
          itemG.appendChild(el('rect', { x: carLeft + 6, y: lowerDeckY - 13.5, width: cw - 12, height: 6, rx: 1.5, fill: botCol }));
          itemG.appendChild(el('rect', { x: carLeft, y: lowerDeckY - 8, width: cw, height: 7.5, rx: 2, fill: botCol }));
          itemG.appendChild(el('rect', { x: carLeft + 3, y: lowerDeckY - 5.5, width: 5, height: 2.2, fill: '#D95C66' }));
          itemG.appendChild(el('rect', { x: carLeft + cw - 8, y: lowerDeckY - 5.5, width: 5, height: 2.2, fill: '#D95C66' }));
        }
        itemG.appendChild(el('rect', { x: intX + intW - 6, y: 30, width: 4, height: ih - 42, fill: '#F2C14E', opacity: 0.85 }));
      }

      // Hazard yellow/dark curb strip
      for (let hx = 4; hx < iw - 12; hx += 18) {
        itemG.appendChild(el('rect', { x: hx, y: ih - 5, width: 10, height: 4, fill: '#F2C14E' }));
      }
      // Left-aligned zone sign (x = 8..154) & right-aligned level badge (x = iw-130..iw-8),
      // keeping center (iw/2 - 52 .. iw/2 + 52) 100% open for live .b1-garage-counter
      const signText = lv >= 3
        ? 'ลิฟต์จอดรถใต้หอ'
        : 'โรงจอดรถใต้หอ';
      itemG.appendChild(paperSign(8, 8, 134, 16, signText, {
        frameFill: P.navyDeep,
        innerFill: P.creamCore,
        accentStroke: P.mustard,
        textFill: P.navyDeep,
      }));
      itemG.appendChild(paperSign(iw - 134, 8, 126, 16, `Lv.${lv} · จุ ${cap} คัน`, {
        frameFill: lv >= 3 ? '#B6841A' : P.navyDeep,
        innerFill: lv >= 3 ? '#FFF6DD' : P.creamCore,
        accentStroke: P.mustard,
        textFill: P.navyDeep,
      }));
    } else if (item.id === 'storage') {
      itemG.appendChild(el('rect', { x: 0, y: 0, width: iw, height: ih, rx: 3, fill: '#3A342E' }));
      itemG.appendChild(paperShape(RR(10, 26, iw - 20, 46, 2), '#6B5847', { shadow: 1 }));
      [18, 48, 78, 104].forEach((bx, i) => {
        if (bx + 20 < iw - 10) {
          itemG.appendChild(paperShape(RR(bx, 48, 22, 20, 1.5), i % 2 ? '#D9B27C' : '#E6C590', { shadow: 1 }));
          itemG.appendChild(paperShape(RR(bx + 2, 32, 18, 15, 1.5), i % 2 ? '#C99E65' : '#D9B27C', { shadow: 1 }));
        }
      });
      itemG.appendChild(paperSign(10, 4, iw - 20, 18, 'ห้องเก็บของ', {
        frameFill: P.navyDeep,
        innerFill: P.creamCore,
        accentStroke: P.woodLight,
        textFill: P.navyDeep,
      }));
    } else if (item.id === 'waste') {
      itemG.appendChild(el('rect', { x: 0, y: 0, width: iw, height: ih, rx: 3, fill: '#2B3E3B' }));
      const binColors = ['#3B8C5B', '#2E78A6', '#D9A438'];
      binColors.forEach((col, i) => {
        const bx = 20 + i * 38;
        itemG.appendChild(paperShape(RR(bx, 38, 28, 34, 3), col, { shadow: 2 }));
        itemG.appendChild(paperShape(RR(bx - 2, 33, 32, 6, 2), P.navyDeep, { shadow: 1 }));
        itemG.appendChild(el('rect', { x: bx + 6, y: 48, width: 16, height: 10, rx: 1.5, fill: P.paperWhite, opacity: 0.85 }));
      });
      itemG.appendChild(paperSign(10, 4, iw - 20, 18, 'คัดแยกขยะ', {
        frameFill: P.tealDark,
        innerFill: P.paperWhite,
        accentStroke: '#3B8C5B',
        textFill: P.tealDark,
      }));
    } else if (item.id === 'basement_gym') {
      // 2-slot underground gym: rubber floor, mirror wall, treadmills & dumbbell rack
      itemG.appendChild(el('rect', { x: 0, y: 0, width: iw, height: ih, rx: 3, fill: '#27384D' }));
      itemG.appendChild(el('rect', { x: 0, y: ih - 14, width: iw, height: 14, fill: '#1C2A3B' }));
      itemG.appendChild(el('rect', { x: 14, y: 26, width: iw - 28, height: 24, rx: 2, fill: '#BCE6F2', opacity: 0.4 }));
      // Two papercut treadmills
      [34, 114].forEach((tx) => {
        if (tx + 46 < iw) {
          itemG.appendChild(paperShape(RR(tx, 62, 46, 8, 2), P.navyDeep, { shadow: 1 }));
          itemG.appendChild(l(`M${tx + 38} 62L${tx + 44} 38`, P.coral, 3));
          itemG.appendChild(paperShape(RR(tx + 34, 34, 14, 7, 2), P.mustard, { shadow: 1 }));
        }
      });
      // Dumbbell rack on right
      const rxRack = iw - 74;
      if (rxRack > 155) {
        itemG.appendChild(paperShape(RR(rxRack, 56, 56, 14, 2), P.tealDark, { shadow: 1 }));
        [0, 18, 36].forEach((dx) => {
          itemG.appendChild(circle(rxRack + 8 + dx, 54, 4, P.coral));
          itemG.appendChild(circle(rxRack + 14 + dx, 54, 4, P.coral));
        });
      }
      itemG.appendChild(paperSign(iw / 2 - 66, 3, 132, 18, 'ฟิตเนสใต้ดิน', {
        frameFill: P.navyDeep,
        innerFill: P.creamCore,
        accentStroke: P.coral,
        textFill: P.navyDeep,
      }));
    } else if (item.id === 'tech_workshop') {
      // 1-slot engineering & repair workshop
      itemG.appendChild(el('rect', { x: 0, y: 0, width: iw, height: ih, rx: 3, fill: '#2F3640' }));
      itemG.appendChild(paperShape(RR(12, 26, iw - 24, 26, 2), '#4B5766', { shadow: 1 }));
      itemG.appendChild(paperShape(RR(18, 52, iw - 36, 22, 2), P.woodDark, { shadow: 2 }));
      itemG.appendChild(paperShape(RR(24, 44, 24, 10, 2), P.coral, { shadow: 1 }));
      itemG.appendChild(circle(iw - 34, 38, 7, P.mustard));
      itemG.appendChild(circle(iw - 34, 38, 3, '#2F3640'));
      itemG.appendChild(paperSign(8, 3, iw - 16, 18, `คลังช่าง ${zone}`, {
        frameFill: P.navyDeep,
        innerFill: P.creamCore,
        accentStroke: P.mustard,
        textFill: P.navyDeep,
      }));
    } else if (item.id === 'karaoke_lounge') {
      // 2-slot soundproof game & karaoke lounge
      itemG.appendChild(el('rect', { x: 0, y: 0, width: iw, height: ih, rx: 3, fill: '#2B2142' }));
      // Acoustic foam panels
      for (let px = 14; px < iw - 24; px += 28) {
        itemG.appendChild(el('rect', { x: px, y: 26, width: 20, height: 14, rx: 2, fill: '#433166' }));
      }
      // Big glowing karaoke screen + U-sofa
      itemG.appendChild(paperShape(RR(iw / 2 - 42, 25, 84, 26, 2), '#14233C', { shadow: 2, rim: true, rimColor: '#E57EC2' }));
      itemG.appendChild(el('rect', { x: iw / 2 - 38, y: 28, width: 76, height: 20, rx: 1, fill: '#3A7D96' }));
      itemG.appendChild(paperShape(RR(24, 56, iw - 48, 16, 4), P.coralDark, { shadow: 2 }));
      itemG.appendChild(paperShape(RR(iw / 2 - 28, 60, 56, 9, 2), P.mustard, { shadow: 1 }));
      itemG.appendChild(paperSign(iw / 2 - 74, 3, 148, 18, 'เกม & คาราโอเกะ', {
        frameFill: '#3C234B',
        innerFill: P.creamCore,
        accentStroke: '#E57EC2',
        textFill: '#3C234B',
      }));
    }

      // Crisp Shadow Box recessed cavity depth inside every B1-B3 room
      appendShadowBoxRecess(itemG, iw, ih, '#7FA4C4', 0.22);

    // Crisp Lv.x badge at top-right of every B1 item (skip parking — already shown on top-right capacity sign)
    if (item.id !== 'parking') {
      itemG.appendChild(paperShape(RR(iw - 40, 3, 36, 16, 4), lv >= 3 ? P.mustard : P.navyDeep, {
        shadow: 1,
        rim: true,
        rimColor: P.creamCore,
        rimOpacity: 0.75,
      }));
      itemG.appendChild(thaiLabel(iw - 22, 14.5, `Lv.${lv}`, {
        size: 11,
        fill: lv >= 3 ? P.navyDeep : P.creamCore,
        weight: 800,
      }));
    }

    gBack.appendChild(itemG);
  }

  // Empty B1 slots (scales with building width, minimum 5 slots) — high-contrast mobile 390x844 styling
  for (let s = 0; s < maxB1Slots; s += 1) {
    if (occupied.has(s)) continue;
    const sx = slotLeftX(s) + 6;
    const sw = DIM.slotW - 12;
    gBack.appendChild(el('rect', {
      class: 'b1-empty-slot',
      x: sx,
      y: b1Y + 10,
      width: sw,
      height: b1H - 20,
      rx: 6,
      fill: '#2B4361',
      stroke: '#9CC4EA',
      'stroke-width': 2,
      'stroke-dasharray': '7 4',
    }));
    gBack.appendChild(el('rect', {
      x: sx + 10,
      y: b1Y + 16,
      width: sw - 20,
      height: 4,
      rx: 2,
      fill: '#4D7098',
    }));
    gBack.appendChild(thaiLabel(sx + sw / 2, b1Y + 51, `${zone} ช่อง ${s + 1} ว่าง`, { size: 13, fill: '#F4F8FC', weight: 800 }));
  }

  // Click target to open communal B1 manager
  const hit = el('g', {
    class: 'svg-hit',
    'data-act': 'openBuildingCommunal',
    'data-zone': zone,
    style: 'cursor:pointer',
  });
  hit.appendChild(el('rect', {
    x: bX,
    y: b1Y,
    width: buildingW,
    height: b1H,
    fill: 'transparent',
  }));

  layerL2L3.appendChild(gBack);
  layerL5.appendChild(gFront);
  layerHits.appendChild(hit);

  // Phase 3: Dedicated direct hitbox over B1 parking bays (supports dynamic startSlot, >= 44x44px on mobile)
  for (const item of b1Items || []) {
    if (!item || item.id !== 'parking') continue;
    const start = Math.max(0, Math.floor(Number(item.startSlot) || 0));
    const slots = Math.max(1, Math.min(maxB1Slots, Math.floor(Number(item.slots) || 1)));
    const px = slotLeftX(start) + 2;
    const pw = slots * DIM.slotW - 4;
    const parkHit = el('g', {
      class: 'svg-hit b1-parking-hit',
      'data-act': 'openBuildingCommunal',
      'data-zone': zone,
      'data-b1-id': 'parking',
      'aria-label': `จัดการลานจอดรถใต้หอ ${zone}`,
      style: 'cursor:pointer',
    });
    parkHit.appendChild(el('rect', {
      x: px,
      y: b1Y + 4,
      width: pw,
      height: b1H - 8,
      rx: 4,
      fill: 'transparent',
    }));
    layerHits.appendChild(parkHit);
  }
}

/**
 * v0.2.7: Rooftop R Communal Zone (5 real slots on roof deck)
 * Supports multi-slot zones (drying_deck = 2 slots, rooftop_garden = 2 slots, shrine = 1 slot).
 */
export function drawCommunalRooftopR(layerL5, layerHits, bX, bTop, rItems, slotLeftX, DIM, buildingW = null) {
  if (!Array.isArray(rItems) || rItems.length === 0) return;
  const g = el('g', { class: 'layer-rooftop-communal', 'data-communal-zone': 'R' });
  const deckY = bTop - 16;
  const hitW = Math.max(5 * DIM.slotW + DIM.core, Number(buildingW) || 0);
  const maxRSlots = Math.max(5, Math.round((hitW - DIM.core) / DIM.slotW));

  // R Rooftop badge on left parapet
  g.appendChild(paperShape(RR(bX - 18, deckY - 34, 24, 18, 4), P.coral, { shadow: 2, rim: true, rimColor: P.creamCore }));
  g.appendChild(thaiLabel(bX - 6, deckY - 21, 'R', { size: 11, fill: P.paperWhite, weight: 800 }));

  for (const item of rItems) {
    const start = Math.max(0, Math.floor(Number(item.startSlot) || 0));
    const slots = Math.max(1, Math.min(maxRSlots, Math.floor(Number(item.slots) || 1)));
    const lv = Math.max(1, Math.min(3, Math.floor(Number(item.level) || 1)));
    const ix = slotLeftX(start) + 4;
    const iw = slots * DIM.slotW - 8;
    const itemG = el('g', {
      class: `r-item-${item.id}`,
      'data-r-id': item.id,
      'data-slots': String(slots),
      'data-level': String(lv),
      transform: `translate(${ix} ${deckY - 56})`,
    });

    if (item.id === 'drying_deck') {
      // 2-slot rooftop drying deck with wooden slats & colorful laundry lines
      itemG.appendChild(paperShape(RR(0, 48, iw, 8, 2), P.woodWarm, { shadow: 1 }));
      const poles = [14, iw / 2, iw - 14];
      poles.forEach((px) => itemG.appendChild(l(`M${px} 12v38`, P.tealDark, 2.6)));
      itemG.appendChild(l(`M14 16H${iw - 14}`, P.navyDeep, 1.5));
      itemG.appendChild(l(`M14 28H${iw - 14}`, P.navyDeep, 1.3));
      // Hanging clothes pieces are rendered live in #layer-live-fx (.fx-laundry-piece) for gentle sway without rebake
      itemG.appendChild(paperSign(iw / 2 - 68, -6, 136, 18, `ลานตากผ้า (${slots} ช่อง)`, {
        frameFill: P.tealDark,
        innerFill: P.paperWhite,
        accentStroke: P.mustard,
        textFill: P.tealDark,
      }));
    } else if (item.id === 'rooftop_garden') {
      // 2-slot lush rooftop garden with pergola, layered cardstock foliage & wooden bench
      itemG.appendChild(paperShape(RR(0, 44, iw, 12, 2), P.leafDark, { shadow: 2, rim: true, rimColor: P.leafLight, rimOpacity: 0.45 }));
      itemG.appendChild(paperShape(RR(16, 10, iw - 32, 6, 2), P.woodWarm, { shadow: 1, thickness: 1.2, thickColor: P.woodDark }));
      itemG.appendChild(l(`M24 16v30M${iw - 24} 16v30`, P.woodDark, 3));
      for (let gx = 20; gx < iw - 24; gx += 36) {
        itemG.appendChild(paperShape(C(gx + 10, 40, 12), P.leafLight, { shadow: 2, rim: true, rimColor: '#BEE3CE', rimOpacity: 0.5 }));
        itemG.appendChild(paperShape(C(gx + 22, 42, 9), P.leafDark, { shadow: 1, rim: true, rimColor: P.leafLight, rimOpacity: 0.4 }));
      }
      // Wooden bench in center with warm cardstock seat lip
      itemG.appendChild(paperShape(RR(iw / 2 - 28, 34, 56, 12, 2), P.woodLight, { shadow: 2, thickness: 1.5, thickColor: P.woodDark }));
      itemG.appendChild(paperSign(iw / 2 - 68, -6, 136, 18, `สวนลอยฟ้า (${slots} ช่อง)`, {
        frameFill: P.leafDark,
        innerFill: P.creamCore,
        accentStroke: P.mustard,
        textFill: P.leafDark,
      }));
    } else if (item.id === 'shrine') {
      // 1-slot Thai spirit house (ศาลพระภูมิ)
      const cx = iw / 2;
      itemG.appendChild(paperShape(RR(cx - 24, 48, 48, 8, 2), P.creamCore, { shadow: 1 }));
      itemG.appendChild(paperShape(RR(cx - 5, 28, 10, 22, 1), P.paperWhite, { shadow: 1 }));
      itemG.appendChild(paperShape(RR(cx - 18, 18, 36, 14, 2), P.mustard, { shadow: 2 }));
      itemG.appendChild(paperShape(`M${cx - 22} 18L${cx} 4L${cx + 22} 18Z`, P.coralDark, { shadow: 2 }));
      itemG.appendChild(l(`M${cx} 4v-6`, P.mustard, 2.2));
      itemG.appendChild(paperSign(10, -8, iw - 20, 18, 'ศาลพระภูมิ', {
        frameFill: P.coralDark,
        innerFill: P.creamCore,
        accentStroke: P.mustard,
        textFill: P.coralDark,
      }));
    } else if (item.id === 'solar_array') {
      // 2-slot rooftop solar panel array
      itemG.appendChild(paperShape(RR(4, 48, iw - 8, 8, 2), '#495B70', { shadow: 1 }));
      const panelCount = Math.max(2, Math.floor((iw - 20) / 64));
      const pw = Math.floor((iw - 24 - (panelCount - 1) * 10) / panelCount);
      for (let i = 0; i < panelCount; i += 1) {
        const px = 12 + i * (pw + 10);
        itemG.appendChild(l(`M${px + 10} 48v-14M${px + pw - 10} 48v-20`, '#788EA6', 2.4));
        itemG.appendChild(paperShape(`M${px} 38L${px + pw} 24L${px + pw - 4} 42L${px - 4} 48Z`, '#1D4D73', { shadow: 2, rim: true, rimColor: '#9CDCF6' }));
        itemG.appendChild(l(`M${px + pw / 2} 31v13`, '#9CDCF6', 1.1));
      }
      itemG.appendChild(paperSign(iw / 2 - 64, -6, 128, 18, 'แผงโซลาร์เซลล์', {
        frameFill: P.navyDeep,
        innerFill: P.creamCore,
        accentStroke: '#4BE08B',
        textFill: P.navyDeep,
      }));
    } else if (item.id === 'mookata_deck') {
      // 2-slot rooftop Thai BBQ (หมูกระทะ) deck with wooden deck, poles, wire & 2 tables
      itemG.appendChild(paperShape(RR(0, 48, iw, 8, 2), P.woodWarm, { shadow: 1 }));
      itemG.appendChild(l(`M12 14v36M${iw - 12} 14v36`, P.woodDark, 2.8));
      itemG.appendChild(l(`M12 16Q${iw / 2} 22 ${iw - 12} 16`, P.navyDeep, 1.4));
      // Two BBQ tables with brass pans (live smoke & lights in #layer-live-fx)
      [Math.round(iw * 0.3), Math.round(iw * 0.68)].forEach((tx) => {
        itemG.appendChild(paperShape(RR(tx - 24, 38, 48, 10, 2), P.coralDark, { shadow: 1 }));
        itemG.appendChild(paperShape(RR(tx - 10, 33, 20, 6, 3), P.mustard, { shadow: 1 }));
      });
      itemG.appendChild(paperSign(iw / 2 - 68, -6, 136, 18, 'ลานหมูกระทะ R', {
        frameFill: P.coralDark,
        innerFill: P.creamCore,
        accentStroke: P.mustard,
        textFill: P.coralDark,
      }));
    } else if (item.id === 'koi_stargaze') {
      // 2-slot rooftop koi pond & stargazing lounge (layered lotus-pond cardstock water ripples)
      itemG.appendChild(paperShape(RR(4, 42, iw - 8, 14, 4), '#6E7F8D', { shadow: 2, rim: true, rimColor: '#B5C5D1', rimOpacity: 0.45 }));
      itemG.appendChild(el('rect', { x: 10, y: 45, width: iw - 20, height: 8, rx: 3, fill: '#2B7D92' }));
      itemG.appendChild(el('rect', { x: 14, y: 46, width: iw - 28, height: 5.5, rx: 2.5, fill: '#3E9EB3' }));
      itemG.appendChild(el('ellipse', { cx: 34, cy: 48.5, rx: 7, ry: 2.4, fill: P.leafDark }));
      itemG.appendChild(el('ellipse', { cx: 33.5, cy: 48, rx: 4.5, ry: 1.5, fill: P.leafLight }));
      itemG.appendChild(el('ellipse', { cx: 52, cy: 49, rx: 6, ry: 2.2, fill: P.coral }));
      itemG.appendChild(el('ellipse', { cx: iw - 66, cy: 48.5, rx: 5.5, ry: 2, fill: P.mustard }));
      // Wooden stargazing telescope on right deck
      const tx = iw - 34;
      itemG.appendChild(l(`M${tx} 42L${tx - 7} 26M${tx} 42L${tx + 7} 26`, P.woodDark, 2));
      itemG.appendChild(paperShape(`M${tx - 14} 28L${tx + 12} 18L${tx + 14} 23L${tx - 12} 33Z`, P.creamCore, { shadow: 1 }));
      itemG.appendChild(paperSign(iw / 2 - 72, -6, 144, 18, 'บ่อปลา & ดูดาว', {
        frameFill: P.navyDeep,
        innerFill: P.creamCore,
        accentStroke: P.tealSoft,
        textFill: P.navyDeep,
      }));
    }

    // Crisp Lv.x badge on every Rooftop R item
    itemG.appendChild(paperShape(RR(iw - 38, 14, 34, 15, 4), lv >= 3 ? P.mustard : P.navyDeep, {
      shadow: 1,
      rim: true,
      rimColor: P.creamCore,
      rimOpacity: 0.75,
    }));
    itemG.appendChild(thaiLabel(iw - 21, 25, `Lv.${lv}`, {
      size: 11,
      fill: lv >= 3 ? P.navyDeep : P.creamCore,
      weight: 800,
    }));

    g.appendChild(itemG);
  }

  const hit = el('g', {
    class: 'svg-hit',
    'data-act': 'openBuildingCommunal',
    'data-zone': 'R',
    style: 'cursor:pointer',
  });
  hit.appendChild(el('rect', {
    x: bX,
    y: deckY - 66,
    width: hitW,
    height: 66,
    fill: 'transparent',
  }));

  layerL5.appendChild(g);
  layerHits.appendChild(hit);
}
