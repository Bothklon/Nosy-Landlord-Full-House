/**
 * Small text packer (reusable ES module, no dependencies): text -> shorter base64 text -> the same text.
 * It works at once, without waiting: a page that is closing has no time for the browser's own async packer.
 * Format: repeated [literal count, literals, match length - 4, distance (2 bytes)] like LZ4, then base64.
 * Counts of 255 continue in the next byte. The last block has literals only.
 */
const MIN_MATCH = 4;
const MAX_DISTANCE = 65535;
const HASH_BITS = 16;
const MAX_TRIES = 48;
const CHUNK = 0x8000;

function toBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(bin);
}

function fromBase64(text) {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function packText(text) {
  const src = new TextEncoder().encode(String(text));
  const size = src.length;
  const out = new Uint8Array(size + Math.ceil(size / 255) + 16);
  const head = new Int32Array(1 << HASH_BITS).fill(-1);
  const prev = new Int32Array(size);
  const hashAt = (i) => Math.imul(src[i] | (src[i + 1] << 8) | (src[i + 2] << 16) | (src[i + 3] << 24), 2654435761) >>> (32 - HASH_BITS);
  let o = 0;
  let from = 0; // first literal that is not written yet
  let i = 0;
  const writeCount = (n) => {
    let rest = n;
    for (; rest >= 255; rest -= 255) out[o++] = 255;
    out[o++] = rest;
  };
  const writeLiterals = (to) => {
    writeCount(to - from);
    out.set(src.subarray(from, to), o);
    o += to - from;
  };
  const remember = (at) => {
    if (at + MIN_MATCH > size) return;
    const key = hashAt(at);
    prev[at] = head[key];
    head[key] = at;
  };
  const findMatch = (at) => {
    let bestLen = 0;
    let bestAt = -1;
    if (at + MIN_MATCH > size) return { len: 0, at: -1 };
    let cand = head[hashAt(at)];
    for (let tries = MAX_TRIES; cand >= 0 && at - cand <= MAX_DISTANCE && tries > 0; tries -= 1) {
      if (src[cand + bestLen] === src[at + bestLen]) {
        let len = 0;
        while (at + len < size && src[cand + len] === src[at + len]) len += 1;
        if (len > bestLen) {
          bestLen = len;
          bestAt = cand;
        }
      }
      cand = prev[cand];
    }
    return { len: bestLen, at: bestAt };
  };
  while (i < size) {
    const match = findMatch(i);
    remember(i);
    // One step of patience: a longer match may start at the next byte
    if (match.len < MIN_MATCH + 1 || (match.len < 64 && findMatch(i + 1).len > match.len + 1)) {
      i += 1;
      continue;
    }
    writeLiterals(i);
    writeCount(match.len - MIN_MATCH);
    const distance = i - match.at;
    out[o++] = distance & 255;
    out[o++] = distance >> 8;
    const end = i + match.len;
    for (i += 1; i < end; i += 1) remember(i);
    from = end;
  }
  writeLiterals(size);
  return toBase64(out.subarray(0, o));
}

/** Throws on damaged input, so the caller can keep what it already has. */
export function unpackText(packed, maxBytes = 16e6) {
  const src = fromBase64(packed);
  let out = new Uint8Array(Math.max(1024, src.length * 6));
  let i = 0;
  let o = 0;
  const readCount = () => {
    let n = 0;
    let byte;
    do {
      if (i >= src.length) throw new Error('PACK_DAMAGED');
      byte = src[i++];
      n += byte;
    } while (byte === 255);
    return n;
  };
  const reserve = (n) => {
    if (o + n > maxBytes) throw new Error('PACK_TOO_BIG');
    if (o + n <= out.length) return;
    const bigger = new Uint8Array(Math.max(out.length * 2, o + n));
    bigger.set(out.subarray(0, o));
    out = bigger;
  };
  while (i < src.length) {
    const literals = readCount();
    if (i + literals > src.length) throw new Error('PACK_DAMAGED');
    reserve(literals);
    out.set(src.subarray(i, i + literals), o);
    i += literals;
    o += literals;
    if (i >= src.length) break;
    const len = readCount() + MIN_MATCH;
    const distance = src[i] | (src[i + 1] << 8);
    i += 2;
    if (i > src.length || distance < 1 || distance > o) throw new Error('PACK_DAMAGED');
    reserve(len);
    for (let k = 0; k < len; k += 1, o += 1) out[o] = out[o - distance];
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(out.subarray(0, o));
}
