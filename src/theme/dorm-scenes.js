/**
 * Thai Shophouse Dormitory Papercut Scenes (SVG+ DOM only, Zero .innerHTML, Zero <filter>/blur)
 * Palette: Terracotta #b84a39/#843023, Sage #2f6b57/#1f4b3c, Brass #e6a930, Shady #5c3b6f, Paper #fbf5e6/#f2e6cf
 */

import {
  el, f, k, l, sh, at, rect, circle, hardShadow,
  R, C, room, plant, glass, awning, posts, smoke, thaiLabel,
  INK, GOLD, CREAM,
} from '../core/scene-kit.js';

/**
 * Far skyline + clouds (day/evening) + crescent moon & stars (night).
 * Colors shift purely via CSS #world[data-tod="..."] (zero DOM rebuild).
 */
export function buildBackdropLayer(bounds, streetY, visRng) {
  const bg = el('g', { class: 'layer-bg', 'pointer-events': 'none' });

  // .far skyline spanning left, behind, and right of the building (raised to frame 3+ floor dorms)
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
    // Batched faint windows into one shared <path> to keep DOM tiny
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

  // Day/evening drifting clouds (crisp paper-white silhouettes, including 2 upper-sky clouds)
  const daySky = el('g', { class: 'sky-day' });
  const cloudSpecs = [
    { offsetY: 260, dur: 48, delay: -10, op: 0.92, s: 1.0 },
    { offsetY: 360, dur: 58, delay: -22, op: 0.88, s: 1.15 },
    { offsetY: 210, dur: 52, delay: -34, op: 0.9, s: 0.95 },
    { offsetY: 465, dur: 54, delay: -12, op: 0.86, s: 1.25 },
    { offsetY: 545, dur: 66, delay: -28, op: 0.78, s: 1.1 },
    { offsetY: 610, dur: 74, delay: -16, op: 0.72, s: 1.0 },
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
    puff.appendChild(f('M2 3q5-18 24-14 11-20 32-7 20-2 18 21z', '#c3d5d8', { opacity: cs.op * 0.55 }));
    puff.appendChild(el('path', {
      d: 'M0 0q5-18 24-14 11-20 32-7 20-2 18 21z',
      fill: '#ffffff',
      stroke: '#b9ccd0',
      'stroke-width': 1.1,
      opacity: cs.op,
    }));
    drift.appendChild(puff);
    wrap.appendChild(drift);
    daySky.appendChild(wrap);
  });
  bg.appendChild(daySky);

  // Night stars + crescent moon (span upper sky too for 2-3F fitAll framing)
  const nightSky = el('g', { class: 'sky-night' });
  const moonX = Math.max(88, Math.min(bounds.width - 96, 220));
  const moonY = streetY - 540;
  nightSky.appendChild(f(`M${moonX} ${moonY - 14}a14 14 0 1 0 13 19a11 11 0 1 1-13-19z`, '#fff3c4', { opacity: 0.95 }));
  for (let i = 0; i < 24; i += 1) {
    nightSky.appendChild(circle(
      visRng.int(-140, bounds.width + 140),
      visRng.int(streetY - 680, Math.max(80, streetY - 220)),
      visRng.chance(0.45) ? 2.2 : 1.4,
      '#fff7d6',
      null,
      0
    ));
  }
  bg.appendChild(nightSky);

  return bg;
}

/**
 * Full-bleed ground + sidewalk (0..40) + asphalt road (40..92) + verge (92..104)
 * + Thai side props (bus stop, street lamps with night light cones, layered trees, slow vehicles).
 */
export function buildStreetLayer(bounds, streetY, streetH) {
  const street = el('g', { class: 'layer-street', 'pointer-events': 'none' });
  const bX = 30;
  const bRight = bX + bounds.buildingW;

  // Deep soil fill below street
  street.appendChild(el('rect', {
    class: 'street-earth',
    x: -3000,
    y: streetY,
    width: 6000,
    height: 4000,
    fill: '#a98563',
  }));

  // Sidewalk 0..40
  street.appendChild(el('rect', {
    class: 'street-sidewalk',
    x: -3000,
    y: streetY,
    width: 6000,
    height: 40,
    fill: '#d9cfba',
  }));
  // Concrete slab joints + curb shadow
  let jointD = '';
  for (let x = -240; x <= bounds.width + 260; x += 64) {
    jointD += `M${x} ${streetY}v36`;
  }
  street.appendChild(l(jointD, '#bfb39b', 1.2));
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY + 35,
    width: 6000,
    height: 5,
    fill: '#b5a78e',
  }));
  street.appendChild(l(`M-3000 ${streetY}h6000`, INK, 1.8));

  // Asphalt road 40..92
  street.appendChild(el('rect', {
    class: 'street-asphalt',
    x: -3000,
    y: streetY + 40,
    width: 6000,
    height: 52,
    fill: '#6d747a',
  }));
  street.appendChild(l(`M-3000 ${streetY + 40}h6000`, '#494f54', 2));
  // Yellow dashed centerline at y = streetY + 66
  street.appendChild(el('path', {
    class: 'street-dash',
    d: `M-3000 ${streetY + 66}h6000`,
    fill: 'none',
    stroke: '#f4e6a8',
    'stroke-width': 3,
    'stroke-dasharray': '28 20',
  }));

  // Lower verge 92..streetH
  street.appendChild(el('rect', {
    x: -3000,
    y: streetY + 92,
    width: 6000,
    height: Math.max(12, streetH - 92),
    fill: '#c9beaa',
  }));
  street.appendChild(l(`M-3000 ${streetY + 92}h6000`, '#50585c', 1.8));

  // Layered papercut trees flanking the building
  const drawTree = (tx) => {
    const tg = at(tx, streetY + 12, 1, [
      el('ellipse', { cx: 0, cy: 2, rx: 14, ry: 3.5, fill: INK, opacity: 0.16 }),
      k('M-3-22h6v24h-6z', '#8a5a3c', 1.2),
      circle(0, -32, 16, '#5f9a6b', INK, 1.3),
      circle(-6, -36, 9, '#82b87f'),
    ]);
    street.appendChild(tg);
  };
  drawTree(bX - 66);
  drawTree(bRight + 48);

  // Thai bus stop sign on the left of the building
  const busG = at(bX - 24, streetY - 30, 1, [
    k('M-2 0h4v44h-4z', '#50585c', 1.2),
    hardShadow(-17, -14, 36, 22, 0.2, 3),
    rect(-18, -16, 36, 22, '#2f6b57', INK, 1.5, 3),
    thaiLabel(0, -1, 'BUS', { size: 12, fill: CREAM, weight: 800 }),
  ]);
  street.appendChild(busG);

  // Street lamps (left & right) with night-only light cones
  const drawLamp = (lx, dir = 1) => {
    const lg = el('g', { class: 'street-lamp', transform: `translate(${lx} ${streetY + 18})` });
    // Night translucent cone (opacity controlled by CSS data-tod="night")
    lg.appendChild(f(
      `M${dir * 12} -74h10l26 76h-62z`,
      '#ffe9a8',
      { class: 'lamp-cone' }
    ));
    lg.appendChild(k('M-2.5-82h5v82h-5z', '#495259', 1.2));
    lg.appendChild(k(`M0-80h${dir * 16}v5H0z`, '#495259', 1.2));
    lg.appendChild(k(`M${dir * 12 - 5}-76h10v6h-10z`, '#f4e6a8', 1.1));
    street.appendChild(lg);
  };
  drawLamp(bX - 96, 1);
  drawLamp(bRight + 16, -1);

  // Slow passing Thai vehicles on asphalt road — Thai Left-Hand Traffic:
  // Upper lane moves right-to-left (facing left); lower lane moves left-to-right (facing right).
  const travelFrom = -240;
  const travelTo = bounds.width + 240;

  // Songthaew (red-cream pickup minibus) on upper lane moving LEFT (facing left)
  const songthaew = el('g', {
    class: 'fx-vehicle',
    'data-lane': 'upper-left',
    style: `--from:${travelTo}px;--to:${travelFrom}px;--t:32s;--d:-6s`,
  });
  const stBody = el('g', { transform: `translate(66 ${streetY + 56}) scale(-1 1)` });
  [
    el('ellipse', { cx: 32, cy: 6, rx: 32, ry: 4, fill: INK, opacity: 0.2 }),
    k('M4-18h38v18H4z', '#b84a39', 1.3),
    f('M6-15h34v6H6z', '#fffdf7'),
    k('M42-16h16l6 8v8H42z', '#843023', 1.3),
    f('M45-13h11l4 6H45z', '#cde6ea'),
    f('M60-5h4v4h-4z', '#ffe08a'),
    circle(16, 2, 6, '#2b2f33', INK, 1.3),
    circle(16, 2, 2.5, '#d9cfba'),
    circle(50, 2, 6, '#2b2f33', INK, 1.3),
    circle(50, 2, 2.5, '#d9cfba'),
  ].forEach((n) => stBody.appendChild(n));
  songthaew.appendChild(stBody);
  street.appendChild(songthaew);

  // Bangkok Green-Yellow Taxi on lower lane moving RIGHT (facing right)
  const taxi = el('g', {
    class: 'fx-vehicle',
    'data-lane': 'lower-right',
    style: `--from:${travelFrom}px;--to:${travelTo}px;--t:27s;--d:-18s`,
  });
  const txBody = at(0, streetY + 83, 1, [
    el('ellipse', { cx: 28, cy: 5, rx: 28, ry: 4, fill: INK, opacity: 0.2 }),
    k('M2-10h52v11H2z', '#2f8a57', 1.3),
    k('M10-18h28l8 8H4z', '#f0c04c', 1.3),
    f('M14-15h10v6H14zM26-15h11l5 6H26z', '#cde6ea'),
    rect(21, -22, 10, 4, '#fffdf7', INK, 1, 1),
    f('M50-8h4v4h-4z', '#ffe08a'),
    f('M2-8h3v4H2z', '#d9483b'),
    circle(14, 2, 5.5, '#2b2f33', INK, 1.3),
    circle(14, 2, 2.2, '#d9cfba'),
    circle(43, 2, 5.5, '#2b2f33', INK, 1.3),
    circle(43, 2, 2.2, '#d9cfba'),
  ]);
  taxi.appendChild(txBody);
  street.appendChild(taxi);

  return street;
}

/**
 * Roof parapet + Terracotta overhang + Signboard "หอนี้มีเรื่อง · FULL HOUSE"
 * + Left water tank on steel legs + Right satellite dish & small clothesline (zero overlap).
 */
export function buildRoofLayer(bX, bTop, buildingW) {
  const roof = el('g', { class: 'layer-roof' });

  // Parapet wall + coping
  roof.appendChild(rect(bX, bTop - 22, buildingW, 10, '#f2e6cf', INK, 1.6, 1));
  // Terracotta awning lip with crisp drop shadow
  roof.appendChild(hardShadow(bX - 6, bTop - 2, buildingW + 12, 6, 0.22));
  roof.appendChild(rect(bX - 8, bTop - 16, buildingW + 16, 16, '#b84a39', INK, 2.2, 2));
  roof.appendChild(f(R(bX - 6, bTop - 14, buildingW + 12, 4), '#d46a57', { opacity: 0.5 }));

  // Left rooftop prop: Blue water tank on steel legs (clear of center signboard)
  const tankX = bX + 22;
  const tankBaseY = bTop - 22;
  const tank = el('g', { class: 'roof-tank' });
  tank.appendChild(l(`M${tankX + 6} ${tankBaseY}v-14M${tankX + 34} ${tankBaseY}v-14M${tankX + 6} ${tankBaseY - 8}L${tankX + 34} ${tankBaseY - 2}`, '#50585c', 2));
  tank.appendChild(rect(tankX + 2, tankBaseY - 46, 36, 33, '#5b8fa8', INK, 1.6, 5));
  tank.appendChild(f(R(tankX + 6, tankBaseY - 43, 8, 27), '#8fc1d6', { opacity: 0.55 }));
  tank.appendChild(rect(tankX + 12, tankBaseY - 51, 16, 5, '#3c667a', INK, 1.3, 2));
  roof.appendChild(tank);

  // Center Signboard geometry (computed early so left-center props stay clear of signboard)
  const signW = Math.min(254, buildingW - 220);
  const signX = bX + (buildingW - signW) / 2;
  const signY = bTop - 64;

  // Left-center rooftop props (vent pipe, outdoor AC unit, roof planters — fills default play framing cleanly)
  if (signX > bX + 170) {
    const midLeft = el('g', { class: 'roof-props-left' });
    // Galvanized vent pipe
    const vx = bX + 86;
    midLeft.appendChild(rect(vx, tankBaseY - 24, 10, 24, '#c7d0d4', INK, 1.3, 1));
    midLeft.appendChild(rect(vx - 3, tankBaseY - 29, 16, 6, '#8f9ba1', INK, 1.2, 2));
    // Rooftop AC condenser box
    const acx = bX + 120;
    midLeft.appendChild(hardShadow(acx + 2, tankBaseY - 20, 34, 20, 0.16, 2));
    midLeft.appendChild(rect(acx, tankBaseY - 22, 34, 22, '#ece5d6', INK, 1.4, 2));
    midLeft.appendChild(circle(acx + 12, tankBaseY - 11, 7, '#cfd8dc', INK, 1.1));
    midLeft.appendChild(l(`M${acx + 8} ${tankBaseY - 11}h8M${acx + 12} ${tankBaseY - 15}v8`, '#788890', 1));
    midLeft.appendChild(l(`M${acx + 23} ${tankBaseY - 16}h7M${acx + 23} ${tankBaseY - 11}h7M${acx + 23} ${tankBaseY - 6}h7`, '#788890', 1.1));
    // Parapet potted plants
    if (signX > bX + 225) {
      midLeft.appendChild(plant(bX + 184, tankBaseY));
      midLeft.appendChild(plant(bX + 228, tankBaseY));
    }
    roof.appendChild(midLeft);
  }

  // Right rooftop props: Satellite dish + compact clothesline
  const rightBaseX = bX + buildingW - 118;
  const rightBaseY = bTop - 22;
  // Clothesline
  const lineG = el('g', { class: 'roof-clothesline' });
  lineG.appendChild(l(`M${rightBaseX} ${rightBaseY}v-26M${rightBaseX + 54} ${rightBaseY}v-26`, '#6a5b4e', 2));
  lineG.appendChild(l(`M${rightBaseX} ${rightBaseY - 23}Q${rightBaseX + 27} ${rightBaseY - 18} ${rightBaseX + 54} ${rightBaseY - 23}`, '#7d6c5d', 1.2));
  lineG.appendChild(k(`M${rightBaseX + 9} ${rightBaseY - 21}h12v14h-12z`, '#e6a930', 1.1));
  lineG.appendChild(k(`M${rightBaseX + 24} ${rightBaseY - 20}h10v13h-10z`, '#fffdf7', 1.1));
  lineG.appendChild(k(`M${rightBaseX + 37} ${rightBaseY - 21}h11v12h-11z`, '#5b8fa8', 1.1));
  roof.appendChild(lineG);

  // Satellite dish
  const dishX = bX + buildingW - 38;
  const dishG = el('g', { class: 'roof-dish' });
  dishG.appendChild(l(`M${dishX} ${rightBaseY}v-16`, '#50585c', 2.4));
  dishG.appendChild(k(`M${dishX - 13} ${rightBaseY - 22}Q${dishX - 2} ${rightBaseY - 40} ${dishX + 14} ${rightBaseY - 26}Q${dishX - 2} ${rightBaseY - 16} ${dishX - 13} ${rightBaseY - 22}z`, '#d9e0e3', 1.4));
  dishG.appendChild(l(`M${dishX - 1} ${rightBaseY - 27}L${dishX - 9} ${rightBaseY - 37}`, '#50585c', 1.4));
  dishG.appendChild(circle(dishX - 9, rightBaseY - 37, 2.2, '#b84a39', INK, 1));
  roof.appendChild(dishG);

  // Center Signboard with steel support legs + double brass frame
  roof.appendChild(l(`M${signX + 30} ${signY + 34}v20M${signX + signW - 30} ${signY + 34}v20`, '#50585c', 3.4));
  roof.appendChild(hardShadow(signX + 4, signY + 4, signW, 38, 0.24, 5));
  roof.appendChild(rect(signX, signY, signW, 38, '#843023', INK, 2.2, 5));
  roof.appendChild(rect(signX + 4, signY + 4, signW - 8, 30, '#fffdf7', GOLD, 2, 3));
  roof.appendChild(thaiLabel(signX + signW / 2, signY + 25, 'หอนี้มีเรื่อง · FULL HOUSE', {
    size: 14,
    fill: '#843023',
    weight: 800,
  }));

  return roof;
}

/**
 * Stairwell shaft (DIM.core = 64) with 8 real steps, handrail, landing, glass vent,
 * floor badge F1..Fn (>=12px), and F1 double-glass entrance door + striped mini awning + 99/1 plaque.
 */
export function buildStairwell(parent, sx, fy, coreW, floorH, floorNum, hasStairs, isSpot, createSpotlight) {
  const shaftH = floorH - 8;
  // Back wall
  const wallRect = rect(sx, fy, coreW, shaftH, hasStairs ? '#e8dbc4' : '#ded6c8', INK, 1.8);
  wallRect.setAttribute('class', hasStairs ? 'stair-wall' : 'stair-wall-empty');
  parent.appendChild(wallRect);

  if (!hasStairs) {
    const stairBtn = el('g', {
      class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
      'data-act': 'openBuildStairs',
      'data-floor': floorNum,
      style: 'cursor:pointer',
    });
    stairBtn.appendChild(rect(sx + 6, fy + 24, coreW - 12, 48, '#fbf5e6', '#b84a39', 2, 5));
    stairBtn.appendChild(thaiLabel(sx + coreW / 2, fy + 45, '+ บันได', { size: 12, fill: '#843023', weight: 800 }));
    stairBtn.appendChild(thaiLabel(sx + coreW / 2, fy + 62, `ชั้น ${floorNum}`, { size: 12, fill: '#5c4a3d', weight: 700 }));
    if (isSpot && createSpotlight) {
      stairBtn.appendChild(createSpotlight(sx + 3, fy + 21, coreW - 6, 54, 7));
    }
    parent.appendChild(stairBtn);
    return;
  }

  // Interior depth shadow + glass vent block
  parent.appendChild(sh(R(sx + 2, fy + 2, coreW - 4, 6), 0.14));
  const ventH = floorNum === 1 ? 13 : 16;
  parent.appendChild(rect(sx + 38, fy + 8, 18, ventH, '#cde6ea', INK, 1.1, 2));
  parent.appendChild(l(`M${sx + 47} ${fy + 8}v${ventH}M${sx + 38} ${fy + 8 + ventH / 2}h18`, '#8db4bc', 1));

  // Floor badge F1..Fn (>= 12px)
  parent.appendChild(rect(sx + 6, fy + 6, 26, 17, '#2f6b57', INK, 1.2, 3));
  parent.appendChild(thaiLabel(sx + 19, fy + 19, `F${floorNum}`, { size: 12, fill: CREAM, weight: 800 }));

  if (floorNum === 1) {
    // F1 Entrance: double glass doors + mini striped awning + brass handles + doormat + centered 99/1 plaque
    const doorX = sx + 10;
    const doorY = fy + shaftH - 48;
    const doorW = coreW - 20;
    const doorH = 48;

    // Mini striped awning above door
    parent.appendChild(k(`M${doorX - 4} ${doorY - 8}h${doorW + 8}v9h-${doorW + 8}z`, '#b84a39', 1.2));
    for (let i = 0; i < 4; i += 1) {
      if (i % 2 === 1) {
        parent.appendChild(f(R(doorX - 3 + i * ((doorW + 6) / 4), doorY - 7, (doorW + 6) / 4, 7), '#fff3d6'));
      }
    }
    // Door frame + double glass panels
    parent.appendChild(rect(doorX, doorY, doorW, doorH, '#6e4c36', INK, 1.6, 2));
    parent.appendChild(rect(doorX + 3, doorY + 4, doorW / 2 - 4, 28, '#cde6ea', INK, 1.1, 1));
    parent.appendChild(rect(doorX + doorW / 2 + 1, doorY + 4, doorW / 2 - 4, 28, '#cde6ea', INK, 1.1, 1));
    // Glass diagonal sheen
    parent.appendChild(l(`M${doorX + 6} ${doorY + 26}L${doorX + 14} ${doorY + 10}M${doorX + doorW / 2 + 4} ${doorY + 26}L${doorX + doorW / 2 + 12} ${doorY + 10}`, CREAM, 1.4, { opacity: 0.65 }));
    // Brass handles
    parent.appendChild(circle(doorX + doorW / 2 - 3, doorY + 26, 1.8, GOLD, INK, 0.8));
    parent.appendChild(circle(doorX + doorW / 2 + 3, doorY + 26, 1.8, GOLD, INK, 0.8));
    // House number plaque 99/1 centered above entrance door (>= 16px clear from right edge of DIM.core)
    const plaqueW = 30;
    const plaqueX = sx + Math.round((coreW - plaqueW) / 2);
    parent.appendChild(rect(plaqueX, fy + 24, plaqueW, 14, '#fffdf7', '#843023', 1.2, 2));
    parent.appendChild(thaiLabel(plaqueX + plaqueW / 2, fy + 35, '99/1', { size: 12, fill: '#843023', weight: 800 }));
    // Doormat
    parent.appendChild(rect(doorX + 4, fy + shaftH - 5, doorW - 8, 5, '#b84a39', INK, 1, 1));
    return;
  }

  // Real 8-step staircase (riser shadow + light tread) + landing + iron handrail
  const stepsG = el('g', { class: 'stair-steps' });
  const stepCount = 8;
  const startX = sx + 8;
  const startY = fy + shaftH - 4;
  const stepW = 5.5;
  const stepH = 7.5;

  // Upper landing ledge
  stepsG.appendChild(k(R(sx + 48, fy + 28, 13, 6), '#c9b496', 1.1));
  for (let i = 0; i < stepCount; i += 1) {
    const x = +(startX + i * stepW).toFixed(1);
    const y = +(startY - (i + 1) * stepH).toFixed(1);
    // Riser shadow
    stepsG.appendChild(k(R(x, y + 2.5, stepW + 1, stepH - 2.5), '#9e8466', 0.9));
    // Light tread
    stepsG.appendChild(k(R(x, y, stepW + 2, 3), '#f5ead6', 0.9));
  }
  // Iron handrail + balusters
  stepsG.appendChild(l(
    `M${startX + 1} ${startY - 14}L${startX + stepCount * stepW} ${startY - stepCount * stepH - 14}h8`,
    '#495259',
    2.2
  ));
  stepsG.appendChild(l(
    `M${startX + 4} ${startY - 2}v-12M${startX + 20} ${startY - 24}v-12M${startX + 38} ${startY - 48}v-12`,
    '#495259',
    1.2
  ));
  parent.appendChild(stepsG);
}

/**
 * Unbuilt residential slot: papercut board frame with inner shadow & dashed Sage outline.
 */
export function drawUnbuiltRoomSlot(hit, sxSlot, fy, slotW, floorH, canBuild) {
  const x = sxSlot + 4;
  const y = fy + 6;
  const w = slotW - 8;
  const h = floorH - 18;
  hit.appendChild(hardShadow(x + 2, y + 2, w, h, 0.12, 4));
  hit.appendChild(el('rect', {
    x,
    y,
    width: w,
    height: h,
    rx: 4,
    fill: canBuild ? '#fbf5e6' : '#e6dfd1',
    stroke: canBuild ? '#2f6b57' : '#a89a84',
    'stroke-width': 2,
    'stroke-dasharray': canBuild ? '7 4' : '4 4',
  }));
  hit.appendChild(thaiLabel(
    sxSlot + slotW / 2,
    fy + 50,
    canBuild ? '+ สร้างห้อง' : 'ต้องมีบันได',
    { size: 13, fill: canBuild ? '#1f4b3c' : '#7b6b59', weight: 800 }
  ));
}

/**
 * Built but vacant room: slatted rolling shutter + tilted (-3 deg) "ว่างให้เช่า" paper sign.
 */
export function drawVacantRoomScene(rg, rx, ry, rw, rh, roomLevel) {
  const g = el('g', { class: 'room-vacant', transform: `translate(${rx} ${ry})` });
  g.appendChild(k(R(2, 2, rw - 4, rh - 4), '#d2d8d4', 1.8));
  // Rolling shutter box + slats (start below top label tab)
  g.appendChild(k(R(8, 12, rw - 16, rh - 22), '#b8c3be', 1.4));
  let slats = '';
  for (let sy = 26; sy < rh - 14; sy += 10) {
    slats += `M8 ${sy}h${rw - 16}`;
  }
  g.appendChild(l(slats, '#8f9e98', 1.4));
  // Bottom sill
  g.appendChild(f(R(2, rh - 10, rw - 4, 8), '#e9e1cf'));
  g.appendChild(l(`M2 ${rh - 10}h${rw - 4}`, INK, 1.2));

  // Tilted -3 deg paper sign "ว่างให้เช่า"
  const cx = rw / 2;
  const cy = rh / 2 + 4;
  const signW = Math.min(114, rw - 24);
  const signG = el('g', { transform: `rotate(-3 ${cx} ${cy})` });
  signG.appendChild(hardShadow(cx - signW / 2 + 2, cy - 16, signW, 32, 0.2, 3));
  signG.appendChild(rect(cx - signW / 2, cy - 18, signW, 32, '#fff6e2', '#843023', 1.6, 3));
  signG.appendChild(thaiLabel(cx, cy + 4, 'ว่างให้เช่า', { size: 15, fill: '#843023', weight: 800 }));
  g.appendChild(signG);

  // Solid cream paper tab behind "Lv.x · ว่าง" above rolling shutter slats & tilted sign
  const tabW = Math.min(rw - 16, 88);
  const tabH = 19;
  const tabX = cx - tabW / 2;
  const tabY = 4;
  g.appendChild(rect(tabX, tabY, tabW, tabH, '#fffdf7', '#5c4a3d', 1.4, 4));
  g.appendChild(thaiLabel(cx, tabY + 14, `Lv.${roomLevel} · ว่าง`, {
    size: 12,
    fill: '#5c4a3d',
    weight: 800,
    className: 'room-header-label',
  }));

  rg.appendChild(g);
}

/**
 * Occupied residential room (Lv.1-3, width = rw, height = 96) with non-overlapping furniture
 * coordinates and distinct sec_cctv vs sec_deadbolt artwork.
 */
export function drawOccupiedRoomScene(rg, roomObj, rx, ry, rw, rh, memberCount) {
  const g = el('g', { class: 'room-occupied', transform: `translate(${rx} ${ry})` });

  // 1. Papercut interior backdrop (2-tone wall + wainscoting + perspective wooden floor)
  g.appendChild(room('#fffaf0', '#efe2c8', '#d9b98c', '#b69062', rw, rh, {
    wallClass: 'room-wall',
    occupied: true,
  }));

  // 2. Center window(s): x 64..102, y 28..56 (multi-slot rooms space 2-3 windows cleanly)
  const winCount = Math.max(1, Math.min(3, roomObj.width || 1));
  const winXs = winCount === 1
    ? [64]
    : winCount === 2
      ? [72, rw - 116]
      : [72, Math.round(rw / 2 - 19), rw - 116];
  for (const wx of winXs) {
    const winG = el('g', { class: 'room-window' });
    winG.appendChild(hardShadow(wx + 2, 30, 38, 28, 0.14, 1));
    const pane = rect(wx, 28, 38, 28, '#cde6ea', INK, 1.4, 1);
    pane.setAttribute('class', 'room-window-pane');
    winG.appendChild(pane);
    winG.appendChild(l(`M${wx + 19} 28v28M${wx} 42h38`, '#8a6b4f', 1.3));
    winG.appendChild(l(`M${wx + 5} 50L${wx + 15} 33M${wx + 24} 50L${wx + 33} 34`, CREAM, 1.4, { opacity: 0.45 }));
    g.appendChild(winG);
  }

  // 3. Right room door (x: rw-24..rw-5, y: 40..90)
  const doorX = rw - 24;
  g.appendChild(k(R(doorX, 40, 19, 50), '#a87248', 1.4));
  g.appendChild(rect(doorX + 3, 44, 13, 18, '#936039', INK, 0.9, 1));
  g.appendChild(rect(doorX + 3, 66, 13, 20, '#936039', INK, 0.9, 1));
  g.appendChild(circle(doorX + 4.5, 65, 1.8, GOLD, INK, 0.8));

  // 4. Non-overlapping furniture (8 types)
  const furn = roomObj.furniture || {};

  // 4a. sec_cctv: top-left ceiling (x: 6..26, y: 22..32, clear of top header band)
  if (furn.security === 'sec_cctv') {
    const cctv = el('g', { class: 'furn-item', 'data-furn': 'sec_cctv' });
    cctv.appendChild(l('M6 22h6v5', '#384659', 2));
    cctv.appendChild(k('M10 23l14 3-2 6-13-3z', '#eef3f5', 1.2));
    cctv.appendChild(k('M22 26l4 1-1 4-4-1z', '#2c3640', 1));
    cctv.appendChild(circle(15, 26.5, 1.4, '#d93829'));
    g.appendChild(cctv);
  }

  // 4b. sec_deadbolt: digital keypad lock mounted on right door (x: rw-21..rw-12, y: 59..72)
  if (furn.security === 'sec_deadbolt') {
    const bolt = el('g', { class: 'furn-item', 'data-furn': 'sec_deadbolt' });
    const bx = rw - 21;
    bolt.appendChild(rect(bx, 59, 9, 13, '#2f3a45', INK, 1.1, 1.5));
    bolt.appendChild(rect(bx + 1.8, 61, 5.4, 4, '#5fd08a', 'none', 0, 0.5));
    bolt.appendChild(circle(bx + 3.2, 67.5, 0.9, '#e6a930'));
    bolt.appendChild(circle(bx + 5.8, 67.5, 0.9, '#e6a930'));
    bolt.appendChild(circle(bx + 4.5, 69.8, 0.9, CREAM));
    g.appendChild(bolt);
  }

  // 4c. bed_basic (x: 8..56, y: 70..91) / bed_bunk (x: 8..56, y: 40..91 with ladder)
  if (furn.bed === 'bed_basic') {
    const bed = el('g', { class: 'furn-item', 'data-furn': 'bed_basic' });
    bed.appendChild(k(R(8, 70, 5, 21), '#7d4a2d', 1.3));
    bed.appendChild(k(R(51, 76, 5, 15), '#7d4a2d', 1.3));
    bed.appendChild(k(R(12, 76, 40, 12), '#c77a58', 1.3));
    bed.appendChild(k(R(13, 72, 13, 6), CREAM, 1.1));
    bed.appendChild(f(R(25, 76, 26, 9), '#b84a39'));
    g.appendChild(bed);
  } else if (furn.bed === 'bed_bunk') {
    const bunk = el('g', { class: 'furn-item', 'data-furn': 'bed_bunk' });
    // Tall posts
    bunk.appendChild(k(R(8, 40, 4.5, 51), '#6e4026', 1.2));
    bunk.appendChild(k(R(51.5, 40, 4.5, 51), '#6e4026', 1.2));
    // Upper bunk (y: 44..56)
    bunk.appendChild(k(R(12, 47, 40, 9), '#a35b3a', 1.2));
    bunk.appendChild(k(R(13, 43, 12, 5), CREAM, 1));
    bunk.appendChild(f(R(24, 47, 27, 6), '#2f6b57'));
    // Lower bunk (y: 74..88)
    bunk.appendChild(k(R(12, 76, 40, 11), '#c77a58', 1.2));
    bunk.appendChild(k(R(13, 72, 12, 5), CREAM, 1));
    bunk.appendChild(f(R(24, 76, 27, 8), '#b84a39'));
    // Ladder on right side of bunk
    bunk.appendChild(l('M44 46v44M50 46v44M44 54h6M44 63h6M44 72h6M44 81h6', '#d9a26a', 1.4));
    g.appendChild(bunk);
  }

  // 4d. decor_plant: under window (x: 62..82, y: 64..91)
  if (furn.decor === 'decor_plant') {
    const pl = el('g', { class: 'furn-item', 'data-furn': 'decor_plant' });
    pl.appendChild(plant(72, 91));
    g.appendChild(pl);
  }

  // 4e. decor_amulet: beside right door above fan (x: rw-40..rw-26, y: 34..50)
  if (furn.decor === 'decor_amulet') {
    const am = el('g', { class: 'furn-item', 'data-furn': 'decor_amulet' });
    const ax = rw - 40;
    am.appendChild(hardShadow(ax + 1.5, 35.5, 14, 16, 0.16, 1));
    am.appendChild(rect(ax, 34, 14, 16, '#e6a930', INK, 1.2, 1));
    am.appendChild(rect(ax + 2.5, 36.5, 9, 11, '#b84a39', '#843023', 0.9, 1));
    am.appendChild(l(`M${ax + 7} 38.5v7M${ax + 4.5} 42h5`, '#fff3c4', 1.1));
    g.appendChild(am);
  }

  // 4f. cool_ac: upper right (x: rw-50..rw-8, y: 22..32, clear of top .night-clue-badge & decor_amulet)
  if (furn.cooling === 'cool_ac') {
    const ac = el('g', { class: 'furn-item', 'data-furn': 'cool_ac' });
    const acX = rw - 50;
    ac.appendChild(hardShadow(acX + 2, 24, 42, 10, 0.16, 2));
    ac.appendChild(rect(acX, 22, 42, 10, CREAM, INK, 1.4, 2));
    ac.appendChild(l(`M${acX + 4} 28.5h34`, '#2f6b57', 2));
    ac.appendChild(circle(acX + 37, 25.2, 1.2, '#5fd08a'));
    g.appendChild(ac);
  }

  // 4g. cool_fan: standing fan between plant and door (x: rw-52..rw-28, y: 56..91)
  if (furn.cooling === 'cool_fan') {
    const fan = el('g', { class: 'furn-item', 'data-furn': 'cool_fan' });
    const fx = rw - 40;
    fan.appendChild(k(`M${fx - 8} 88h16v3h-16z`, '#495259', 1.1));
    fan.appendChild(l(`M${fx} 74v14`, '#50585c', 2.2));
    fan.appendChild(circle(fx, 66, 9.5, '#dce8e6', INK, 1.3));
    fan.appendChild(l(`M${fx - 6} 66h12M${fx} 60v12`, '#7e9ba0', 1.1));
    fan.appendChild(circle(fx, 66, 2.6, '#2f6b57', INK, 0.9));
    g.appendChild(fan);
  }

  // Subtle glass reflection across room front
  g.appendChild(glass(rw, rh));

  // Crisp outer room frame
  g.appendChild(rect(2, 2, rw - 4, rh - 4, 'none', INK, 2, 2));

  // Header label left-aligned inside top band (y: 4..19, clear of right-side .night-clue-badge & heads)
  g.appendChild(thaiLabel(7, 15, `Lv.${roomObj.level} · ${memberCount} คน`, {
    size: 12,
    fill: INK,
    anchor: 'start',
    weight: 800,
    stroke: CREAM,
    className: 'room-header-label',
  }));

  rg.appendChild(g);
}

/**
 * Full-slot F1 Social Hub scenes (148x96) for all 3 amenities:
 * coin_laundry, vending_noodle, parcel_desk.
 */
export function drawF1AmenityScene(hit, amenityId, ax, fy, slotW, floorH) {
  const w = slotW;
  const h = floorH - 8;
  const g = el('g', { class: `f1-scene f1-${amenityId}`, transform: `translate(${ax} ${fy})` });

  if (amenityId === 'coin_laundry') {
    g.appendChild(room('#dff0ec', '#b7d7d0', '#dfd5c3', '#bfb29c', w, h));
    // Mint tile lines
    let tileD = '';
    for (let tx = 22; tx < w - 10; tx += 22) tileD += `M${tx} 26v40`;
    g.appendChild(l(tileD, '#a8ccc4', 0.9));
    // Two front-loading washing machines
    [22, 68].forEach((mx) => {
      g.appendChild(hardShadow(mx + 2, 48, 38, 40, 0.16, 3));
      g.appendChild(rect(mx, 46, 38, 40, CREAM, INK, 1.5, 3));
      g.appendChild(f(R(mx + 2, 48, 34, 8), '#e6eef0'));
      g.appendChild(circle(mx + 30, 52, 1.8, '#2f6b57'));
      g.appendChild(circle(mx + 19, 71, 11.5, '#7eb7c4', INK, 1.5));
      g.appendChild(f(`M${mx + 9} 73q5-4 10 0t10 0a10 10 0 0 1-20 0z`, '#4d92a6'));
      g.appendChild(circle(mx + 15, 67, 2.2, CREAM, null, 0));
    });
    // Laundry basket on right
    g.appendChild(k('M114 70h22l-3 17h-16z', '#d99a4e', 1.3));
    g.appendChild(f('M116 70q4-6 9-3 6-4 9 3z', '#f3a9bb'));
    // Rising steam wisps
    g.appendChild(smoke(36, 44, 2, '#fffdf7'));
    // Striped awning + posts + crisp solid signboard matching vending_noodle
    g.appendChild(posts('#2f6b57', w, h));
    g.appendChild(awning('#2f6b57', '#fff6e2', '#e6a930', w));
    g.appendChild(rect(22, 6, 104, 20, '#fffdf7', INK, 1.5, 3));
    g.appendChild(rect(25, 9, 98, 14, '#fffdf7', '#2f6b57', 1.1, 2));
    g.appendChild(thaiLabel(74, 20, 'ซักอบ 24 ชม.', { size: 12, fill: '#1f4b3c', weight: 800 }));
  } else if (amenityId === 'vending_noodle') {
    g.appendChild(room('#f6e6cf', '#dfc29e', '#d6c7b0', '#b5a48b', w, h));
    // Lightbox header "24 ชม."
    g.appendChild(rect(22, 6, 104, 20, '#843023', INK, 1.5, 3));
    g.appendChild(rect(25, 9, 98, 14, '#fff3c4', '#e6a930', 1.1, 2));
    g.appendChild(thaiLabel(74, 20, '24 ชม. · บะหมี่', { size: 12, fill: '#843023', weight: 800 }));
    // Vending machine (left-center)
    g.appendChild(hardShadow(18, 34, 62, 54, 0.18, 3));
    g.appendChild(rect(16, 32, 62, 54, '#b84a39', INK, 1.6, 3));
    g.appendChild(rect(21, 37, 38, 30, CREAM, INK, 1.3, 2));
    // Rows of noodle packs / cups
    [43, 52, 61].forEach((ry, rowIdx) => {
      g.appendChild(l(`M22 ${ry + 4}h36`, '#cbb796', 1.2));
      for (let c = 0; c < 4; c += 1) {
        const col = ['#e6a930', '#d95d47', '#2f6b57', '#5b8fa8'][(rowIdx + c) % 4];
        g.appendChild(rect(24 + c * 8.5, ry - 2, 6.5, 6, col, INK, 0.8, 1));
      }
    });
    // Coin slot + dispenser chute
    g.appendChild(rect(63, 44, 10, 14, '#e6a930', INK, 1.1, 1));
    g.appendChild(rect(22, 72, 36, 10, '#384659', INK, 1.2, 1));
    // Hot-water prep counter beside machine
    g.appendChild(k(R(86, 60, 50, 26), '#a87248', 1.4));
    g.appendChild(k(R(84, 56, 54, 5), '#e8c494', 1.2));
    // Electric kettle + noodle cup + steam
    g.appendChild(rect(92, 42, 16, 14, '#d9e0e3', INK, 1.2, 2));
    g.appendChild(k('M116 46h12l-2 10h-8z', '#fffdf7', 1.2));
    g.appendChild(f(R(116, 49, 11, 3), '#b84a39'));
    g.appendChild(smoke(114, 43, 2, '#fff6e6'));
    g.appendChild(posts('#843023', w, h));
  } else if (amenityId === 'parcel_desk') {
    g.appendChild(room('#f4ead6', '#d8c5a3', '#d4bfa0', '#b39b78', w, h));
    // Back storage shelves full of taped cardboard boxes
    [36, 52].forEach((sy) => {
      g.appendChild(sh(R(14, sy + 3, 120, 3), 0.16));
      g.appendChild(k(R(14, sy, 120, 3), '#8a5a3c', 1));
    });
    const shelfBoxes = [
      [18, 26, 18, 10], [40, 25, 22, 11], [68, 26, 16, 10], [92, 25, 24, 11],
      [22, 41, 20, 11], [48, 42, 16, 10], [72, 40, 22, 12], [100, 41, 18, 11],
    ];
    shelfBoxes.forEach(([bx, by, bw, bh], i) => {
      g.appendChild(rect(bx, by, bw, bh, i % 2 ? '#d9b27c' : '#e6c590', INK, 1.1, 1));
      g.appendChild(l(`M${bx + bw / 2} ${by}v${bh}`, '#c48f4d', 1.4));
    });
    // Wooden reception counter with "พัสดุ" sign
    g.appendChild(hardShadow(16, 66, 78, 22, 0.18, 2));
    g.appendChild(k(R(14, 64, 78, 23), '#a87248', 1.5));
    g.appendChild(k(R(12, 60, 82, 5), '#d9a26a', 1.3));
    g.appendChild(rect(32, 69, 42, 15, '#fffdf7', '#843023', 1.2, 2));
    g.appendChild(thaiLabel(53, 81, 'พัสดุ', { size: 12, fill: '#843023', weight: 800 }));
    // Stacked parcel pile beside desk
    g.appendChild(rect(100, 72, 28, 15, '#d9b27c', INK, 1.3, 1));
    g.appendChild(l('M114 72v15', '#b57b3b', 1.6));
    g.appendChild(rect(104, 59, 20, 13, '#e6c590', INK, 1.3, 1));
    g.appendChild(l('M114 59v13', '#b57b3b', 1.5));
    g.appendChild(posts('#7d5234', w, h));
    // Solid header signboard matching coin_laundry & vending_noodle (compensated y for Thai lower vowel ุ)
    g.appendChild(rect(22, 6, 104, 20, '#fffdf7', INK, 1.5, 3));
    g.appendChild(rect(25, 9, 98, 14, '#fffdf7', '#b84a39', 1.1, 2));
    g.appendChild(thaiLabel(74, 19, 'รับฝากพัสดุ', { size: 12, fill: '#843023', weight: 800 }));
  }

  g.appendChild(rect(1, 1, w - 2, h - 2, 'none', INK, 1.8, 2));
  hit.appendChild(g);
}
