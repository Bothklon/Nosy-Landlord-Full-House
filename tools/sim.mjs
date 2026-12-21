import { loadDataInNode } from '../src/data-store.js';
import {
  initGameData,
  createInitialState,
  buildFloor,
  buildStairs,
  buildF1Amenity,
  buildRoom,
  upgradeRoom,
  buyFurniture,
  acceptApplicant,
  resolveBubble,
  resolveArcChoice,
  pickRandomBubble,
  tickWeek,
  hasAnyNaN,
} from '../src/engine.js';
import { createRand } from '../src/rng.js';

const data = await loadDataInNode();
initGameData(data);

const RUNS = 1000;
const WEEKS_PER_RUN = 60;

let nanRuns = 0;
let softlockRuns = 0;
let totalClean = 0;
let totalDirty = 0;
let totalRooms = 0;
let totalFloors = 0;
let totalMarriages = 0;
let totalBirths = 0;
let totalArcs = 0;
let totalBubbles = 0;
let maxHeatSum = 0;

for (let i = 0; i < RUNS; i += 1) {
  const botRng = createRand(10000 + i * 31);
  const shadyBias = 0.2 + botRng.next() * 0.6;
  let s = createInitialState(50000 + i * 17);
  let peakHeat = 0;

  for (let w = 0; w < WEEKS_PER_RUN; w += 1) {
    // Resolve pending arc
    if (s.pendingEvent?.type === 'arc') {
      const choices = s.pendingEvent.episode?.choices || [];
      const pickIdx = botRng.next() < shadyBias ? 0 : Math.min(1, choices.length - 1);
      const res = resolveArcChoice(s, pickIdx);
      if (res.ok) s = res.state;
    }

    // Occasionally trigger & resolve a room bubble
    if (Object.keys(s.households).length > 0 && botRng.chance(0.2)) {
      const bub = pickRandomBubble(s, botRng);
      if (bub) {
        const res = resolveBubble(s, bub.id, botRng.int(0, bub.choices.length - 1));
        if (res.ok) s = res.state;
      }
    }

    // Build stairs on residential floors without stairs
    for (const f of s.floors) {
      if (f.kind === 'residential' && !f.hasStairs && s.cleanCash >= 2400) {
        const res = buildStairs(s, f.floor);
        if (res.ok) s = res.state;
      }
    }

    // Build F1 amenities
    const f1 = s.floors[0];
    const emptyF1 = f1.amenities.findIndex((a) => !a);
    if (emptyF1 !== -1 && s.cleanCash >= 4200 && botRng.chance(0.35)) {
      const am = data.catalog.F1_AMENITIES[emptyF1 % data.catalog.F1_AMENITIES.length];
      const res = buildF1Amenity(s, emptyF1, am.id);
      if (res.ok) s = res.state;
    }

    // Build room on available floor
    for (const f of s.floors) {
      if (f.kind !== 'residential' || !f.hasStairs) continue;
      for (let slot = 0; slot < f.slots; slot += 1) {
        if (s.cleanCash >= 3600) {
          const res = buildRoom(s, f.floor, slot, 1);
          if (res.ok) {
            s = res.state;
            break;
          }
        }
      }
    }

    // Fill vacant rooms with applicants
    const vacant = Object.values(s.rooms).filter((r) => !r.householdId);
    for (const rm of vacant) {
      if (s.applicants.length > 0) {
        const res = acceptApplicant(s, s.applicants[0].id, rm.id);
        if (res.ok) s = res.state;
      }
    }

    // Buy furniture or upgrade rooms
    const roomList = Object.values(s.rooms);
    if (roomList.length > 0 && s.cleanCash >= 3500 && botRng.chance(0.4)) {
      const rm = botRng.pick(roomList);
      const furn = botRng.pick(data.catalog.FURNITURE);
      if (rm && furn) {
        const wallet = s.dirtyCash >= furn.cost && botRng.next() < shadyBias ? 'dirty' : 'clean';
        const res = buyFurniture(s, rm.id, furn.id, wallet);
        if (res.ok) s = res.state;
      }
    }

    if (roomList.length > 0 && s.cleanCash >= 7000 && botRng.chance(0.15)) {
      const rm = botRng.pick(roomList);
      if (rm && rm.level < 3) {
        const res = upgradeRoom(s, rm.id);
        if (res.ok) s = res.state;
      }
    }

    // Expand floor when wealthy
    if (s.cleanCash >= 11000 && s.floors.length < 5) {
      const res = buildFloor(s);
      if (res.ok) s = res.state;
    }

    const tick = tickWeek(s);
    s = tick.state;
    if (s.heat > peakHeat) peakHeat = s.heat;
  }

  if (hasAnyNaN(s)) nanRuns += 1;
  const totalCash = s.cleanCash + s.dirtyCash;
  if (totalCash < 1000 && Object.keys(s.households).length === 0) softlockRuns += 1;

  totalClean += s.cleanCash;
  totalDirty += s.dirtyCash;
  totalRooms += Object.keys(s.rooms).length;
  totalFloors += s.floors.length;
  totalMarriages += s.stats.marriages;
  totalBirths += s.stats.births;
  totalArcs += s.stats.arcsCompleted;
  totalBubbles += s.stats.bubblesResolved;
  maxHeatSum += peakHeat;
}

const nanPct = ((nanRuns / RUNS) * 100).toFixed(2);
const softlockPct = ((softlockRuns / RUNS) * 100).toFixed(2);

console.log(`=== Nosy Landlord: Full House v0.1 Balance Sim (${RUNS} runs × ${WEEKS_PER_RUN} weeks) ===`);
console.log(`NaN Rate:        ${nanPct}% (${nanRuns}/${RUNS})`);
console.log(`Softlock Rate:   ${softlockPct}% (${softlockRuns}/${RUNS})`);
console.log(`Avg Clean Cash:  ${Math.round(totalClean / RUNS).toLocaleString()}`);
console.log(`Avg Dirty Cash:  ${Math.round(totalDirty / RUNS).toLocaleString()}`);
console.log(`Avg Floors:      ${(totalFloors / RUNS).toFixed(2)}`);
console.log(`Avg Rooms:       ${(totalRooms / RUNS).toFixed(2)}`);
console.log(`Avg Peak Heat:   ${(maxHeatSum / RUNS).toFixed(1)}%`);
console.log(`Total Marriages: ${totalMarriages} | Total Births: ${totalBirths}`);
console.log(`Total Bubbles:   ${totalBubbles} | Total Arcs Completed: ${totalArcs}`);

if (nanRuns > 0 || softlockRuns > 0) {
  console.error('SIM FAILED: NaN or Softlock detected!');
  process.exit(1);
}
