/**
 * Soi 9 content rules (pure JS): guest tenants from the first game + branching story arcs.
 * Everything here is read-only over the game state and draws no random numbers; engine.js applies the results.
 */

export const GUEST_FIRST_WEEK = 6;
export const GUEST_VIP_TAG = 'ลูกบ้านรับเชิญ';
export const GUEST_CHAT_EVERY_WEEKS = 14;
export const SOI_ARC_REPEAT_WEEKS = 40;

const num = (v, fb = 0) => (Number.isFinite(Number(v)) ? Number(v) : fb);

export function isGuestId(id) {
  return typeof id === 'string' && id.startsWith('guest_');
}

export function getGuestList(soi) {
  return Array.isArray(soi?.guests) ? soi.guests : [];
}

export function getSoiArcs(soi) {
  return Array.isArray(soi?.arcs) ? soi.arcs : [];
}

/** Next guest to knock on the door, or null. `hash` keeps the pick stable without touching the RNG streams. */
export function pickNextGuest(state, soi, hash) {
  if (num(state?.week, 1) < num(state?.nextGuestWeek, GUEST_FIRST_WEEK)) return null;
  if ((state?.applicants || []).some((a) => isGuestId(a?.vipId))) return null;
  const met = state?.guestsMet || {};
  const waiting = getGuestList(soi).filter((g) => !met[g.id]);
  if (waiting.length === 0) return null;
  const fresh = waiting.filter((g) => g.id !== state?.lastGuestId);
  const pool = fresh.length > 0 ? fresh : waiting;
  return pool[hash % pool.length];
}

export function buildGuestApplicant(guest, week) {
  return {
    id: `app_${guest.id}_${week}`,
    name: guest.name,
    gender: guest.gender,
    age: guest.age,
    jobId: guest.jobId,
    shift: guest.shift,
    vehicleType: guest.vehicleType || null,
    look: { ...guest.look, gender: guest.gender },
    traits: [...guest.traits],
    revealedTraits: [guest.traits[0]],
    secretTrait: guest.secretTrait || null,
    firstImpression: guest.text?.firstImpression || '',
    publicHint: '',
    referredBy: null,
    vipId: guest.id,
    vipTag: GUEST_VIP_TAG,
    vipRentBonus: num(guest.rentBonus, 0),
    patience: 3,
    askedTopics: [],
    interviewLog: [],
    interviewNotes: [],
    lastTell: null,
    negotiatedDeposit: false,
    depositOffer: num(guest.depositOffer, 1200),
    expiresWeek: week + 5,
  };
}

/** The guest's chat line for this week, or null. */
export function getGuestChatLine(guest, person, week) {
  const lines = Array.isArray(guest?.text?.chat) ? guest.text.chat : [];
  const stayed = week - num(person?.moveInWeek, week);
  if (lines.length === 0 || stayed <= 0 || stayed % GUEST_CHAT_EVERY_WEEKS !== 4) return null;
  return lines[Math.floor(stayed / GUEST_CHAT_EVERY_WEEKS) % lines.length];
}

// ---------------------------------------------------------------------------
// Casting for branching arcs
// ---------------------------------------------------------------------------

function roomOf(state, person) {
  const hh = person?.householdId ? state.households?.[person.householdId] : null;
  return hh?.roomId ? state.rooms?.[hh.roomId] || null : null;
}

function headOf(state, room) {
  const hh = room?.householdId ? state.households?.[room.householdId] : null;
  if (!hh) return null;
  const members = (hh.memberIds || []).map((id) => state.persons?.[id]).filter((p) => p && p.status === 'active' && num(p.age) >= 20);
  return members.find((p) => p.relationToHead === 'head') || members[0] || null;
}

function areRelated(a, b) {
  const pa = a.parentIds || [];
  const pb = b.parentIds || [];
  return pa.includes(b.id) || pb.includes(a.id) || pa.some((id) => pb.includes(id));
}

function areNeighbours(a, b) {
  return a.floor === b.floor && (a.slot + (a.width || 1) === b.slot || b.slot + (b.width || 1) === a.slot);
}

const CAST_RULES = {
  /** a lives with partner c; b lives on another floor. */
  affair: {
    options(state, adults) {
      const out = [];
      for (const a of adults) {
        const c = a.partnerId ? state.persons?.[a.partnerId] : null;
        if (!c) continue;
        for (const b of adults) {
          const cast = { aId: a.id, bId: b.id, cId: c.id };
          if (CAST_RULES.affair.valid(state, cast)) out.push(cast);
        }
      }
      return out;
    },
    valid(state, { aId, bId, cId }) {
      const [a, b, c] = [aId, bId, cId].map((id) => state.persons?.[id]);
      if (![a, b, c].every((p) => p && p.status === 'active' && num(p.age) >= 20)) return false;
      if (a.partnerId !== c.id || a.householdId !== c.householdId || b.id === c.id) return false;
      const ra = roomOf(state, a);
      const rb = roomOf(state, b);
      return Boolean(ra && rb && ra.floor !== rb.floor && !areRelated(a, b) && !areRelated(b, c));
    },
  },
  /** a and b head two rooms that share a thin wall. */
  wallwar: {
    options(state) {
      const rooms = Object.values(state.rooms || {}).filter((r) => r?.householdId);
      const out = [];
      for (const ra of rooms) {
        for (const rb of rooms) {
          const cast = { aId: headOf(state, ra)?.id, bId: headOf(state, rb)?.id };
          if (ra !== rb && cast.aId && cast.bId && CAST_RULES.wallwar.valid(state, cast)) out.push(cast);
        }
      }
      return out.filter((c) => !isRoomSoundproof(state, c.aId) && !isRoomSoundproof(state, c.bId));
    },
    valid(state, { aId, bId }) {
      const a = state.persons?.[aId];
      const b = state.persons?.[bId];
      if (a?.status !== 'active' || b?.status !== 'active') return false;
      const ra = roomOf(state, a);
      const rb = roomOf(state, b);
      return Boolean(ra && rb && areNeighbours(ra, rb));
    },
  },
  /** a owns the vehicle; b saw it from another room. */
  crash: {
    options(state, adults) {
      const out = [];
      for (const a of adults) {
        for (const b of adults) {
          const cast = { aId: a.id, bId: b.id };
          if (CAST_RULES.crash.valid(state, cast)) out.push(cast);
        }
      }
      return out;
    },
    valid(state, { aId, bId }) {
      const a = state.persons?.[aId];
      const b = state.persons?.[bId];
      if (a?.status !== 'active' || b?.status !== 'active' || !a.vehicleType) return false;
      const ra = roomOf(state, a);
      const rb = roomOf(state, b);
      return Boolean(ra && rb && ra !== rb);
    },
  },
};

function isRoomSoundproof(state, personId) {
  return Boolean(roomOf(state, state.persons?.[personId])?.upgrades?.thick_wall);
}

export function castSoiArc(state, arc, hash) {
  const rule = CAST_RULES[arc.cast];
  if (!rule) return {};
  const adults = Object.values(state.persons || {})
    .filter((p) => p && p.status === 'active' && p.householdId && num(p.age) >= 20)
    .sort((x, y) => String(x.id).localeCompare(String(y.id)));
  const options = rule.options(state, adults);
  return options.length > 0 ? options[hash % options.length] : null;
}

export function isSoiCastIntact(state, arc, cast) {
  const rule = CAST_RULES[arc.cast];
  return rule ? rule.valid(state, cast || {}) : true;
}

/** Arcs that may start this week, each with a ready cast. */
export function listStartableSoiArcs(state, soi, { hash, isRainy }) {
  const out = [];
  for (const arc of getSoiArcs(soi)) {
    if (num(state.week, 1) < num(arc.minWeek, 1)) continue;
    if (arc.season === 'rainy' && !isRainy) continue;
    if (num(arc.minFloors, 0) > (state.floors || []).length) continue;
    const last = num(state.soiArcWeeks?.[arc.id], 0);
    if (last > 0 && state.week - last < SOI_ARC_REPEAT_WEEKS) continue;
    const cast = castSoiArc(state, arc, hash);
    if (cast) out.push({ arc, cast });
  }
  return out;
}

export function getSoiCastRooms(state, cast) {
  return {
    roomA: roomOf(state, state.persons?.[cast?.aId]),
    roomB: roomOf(state, state.persons?.[cast?.bId]),
  };
}

export function fillSoiText(text, state, cast, formatRoom) {
  const name = (id) => String(state.persons?.[id]?.name || 'ลูกบ้าน').split(/\s+/)[0];
  const { roomA, roomB } = getSoiCastRooms(state, cast);
  const vars = {
    a: name(cast?.aId),
    b: name(cast?.bId),
    c: name(cast?.cId),
    roomA: roomA ? formatRoom(roomA) : '',
    roomB: roomB ? formatRoom(roomB) : '',
  };
  return String(text || '').replace(/\{(a|b|c|roomA|roomB)\}/g, (_m, k) => vars[k]);
}

const signed = (n) => `${n > 0 ? '+' : '-'}${Math.abs(n).toLocaleString()}`;

/** Player-facing summary built from the real effect numbers, so text and rules cannot drift apart. */
export function describeSoiChoice(choice) {
  const parts = [];
  const cash = num(choice.cash) + num(choice.dirtyCash);
  if (cash) parts.push(`${signed(cash)} บาท`);
  if (choice.installThickWall) parts.push('ได้ผนังปูนหนา');
  if (choice.wearTop === 'clear') parts.push('ชั้นบนหายโทรม');
  else if (num(choice.wearTop) < 0) parts.push('ชั้นบนโทรมน้อยลง');
  if (num(choice.mood)) parts.push(`อารมณ์ทั้งหอ ${signed(choice.mood)}`);
  if (num(choice.moodCast)) parts.push(`อารมณ์คนในเรื่อง ${signed(choice.moodCast)}`);
  if (num(choice.pageRisk)) parts.push(`เพจแฉ ${signed(choice.pageRisk)}%`);
  if (num(choice.heat)) parts.push(`เพ่งเล็ง ${signed(choice.heat)}%`);
  if (choice.castEnd === 'breakup' || choice.castEnd === 'evictB') parts.push('มีคนย้ายออก');
  return parts.length > 0 ? `(${parts.join(' · ')})` : '(ยังไม่มีผลทันที)';
}

export function buildSoiEpisode(state, arc, epId, cast, formatRoom) {
  const ep = arc.episodes.find((e) => e.id === epId);
  if (!ep) return null;
  const fill = (t) => fillSoiText(t, state, cast, formatRoom);
  return {
    id: ep.id,
    title: fill(ep.title),
    text: fill(ep.text),
    choices: ep.choices.map((c) => {
      const title = fill(c.label);
      return { ...c, label: title, title, subLabel: describeSoiChoice(c) };
    }),
  };
}
