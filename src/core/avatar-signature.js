/**
 * Signature props for recurring cast members (cap, headphones, mortar, cat ears, wrench ...).
 * Reusable: any look with `sig: '<key>'` gets a body layer (over the torso, under the right hand)
 * and a head layer (over the hair). Pure SVG nodes, no filters, no innerHTML.
 */

import { el, f, l, circle } from './scene-kit.js';

const CREAM_EDGE = '#FFF8EB';

function appendCap(root, crown, brim) {
  root.appendChild(f('M26 30Q26 5 50 5t24 25z', crown));
  root.appendChild(f('M24 28h52v5H24z', brim));
  root.appendChild(l('M32 16q18-7 36 0', CREAM_EDGE, 1.1, { opacity: 0.45 }));
}

function appendMoustache(root, color) {
  root.appendChild(f('M40 57q5-5 10-1q5-4 10 1q-5 3-10 1q-5 2-10-1z', color));
}

const SIGNATURES = Object.freeze({
  khem: {
    body(root) {
      root.appendChild(f('M31 118h38v7H31z', '#231a14'));
      root.appendChild(f('M46 117h8v9h-8z', '#c99a3b'));
      root.appendChild(f('M34 88h10v7H34z', '#e9dec2'));
    },
    head(root) {
      appendMoustache(root, '#231a14');
      appendCap(root, '#7c5a3a', '#5f4329');
    },
  },
  toi: {
    body(root) {
      root.appendChild(f('M82 104l6-17 4 1-6 17z', '#c08a55'));
      root.appendChild(f('M72 106h17l-3 17H75z', '#8a5a34'));
      root.appendChild(f('M70 104h21v4H70z', '#6b4023'));
    },
    head(root) {
      root.appendChild(circle(57, 3, 3, '#c93b32'));
    },
  },
  beam: {
    body(root) {
      root.appendChild(el('rect', { x: 69, y: 110, width: 25, height: 12, rx: 5, fill: '#26263c' }));
      root.appendChild(circle(76, 116, 2, '#e5a93c'));
      root.appendChild(circle(87, 116, 2, '#d95d47'));
    },
    head(root) {
      root.appendChild(l('M24 42Q20 3 50 3t26 39', '#2f8f86', 5.5));
      root.appendChild(el('rect', { x: 18, y: 38, width: 10, height: 20, rx: 5, fill: '#236e68' }));
      root.appendChild(el('rect', { x: 72, y: 38, width: 10, height: 20, rx: 5, fill: '#236e68' }));
    },
  },
  noey: {
    body(root) {
      root.appendChild(f('M69 102l5 5h9l5-5 2 15q-1 9-11 9t-11-9z', '#f3cf98'));
      root.appendChild(l('M75 114v2M83 114v2M77 119q2 2 4 0', '#4b3428', 1.6));
    },
    head(root) {
      root.appendChild(f('M29 17L31-3L44 8zM71 17L69-3L56 8z', '#e5a93c'));
      root.appendChild(f('M33 11l1-8 6 5zM67 11l-1-8-6 5z', '#f6d9a0'));
    },
  },
  somchai: {
    body(root) {
      root.appendChild(f('M41 98h18v14H41z', '#8574a0'));
      root.appendChild(f('M75 124l9-22 4 2-9 22z', '#9cb2bc'));
      root.appendChild(f('M82 102l1-8 4 4 5-2-2 8-5 2z', '#cfd8d8'));
    },
    head(root) {
      appendMoustache(root, '#b9b4ac');
      appendCap(root, '#c99a3b', '#a87a28');
    },
  },
});

export const AVATAR_SIGNATURE_KEYS = Object.freeze(Object.keys(SIGNATURES));

export function appendSignatureBody(root, sig) {
  if (typeof sig === 'string' && Object.hasOwn(SIGNATURES, sig)) SIGNATURES[sig].body(root);
}

export function appendSignatureHead(root, sig) {
  if (typeof sig === 'string' && Object.hasOwn(SIGNATURES, sig)) SIGNATURES[sig].head(root);
}
