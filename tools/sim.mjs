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
  inspectRoom,
  decideShadyResident,
  acceptApplicant,
  resolveBubble,
  resolveArcChoice,
  resolvePoliceRaid,
  resolvePageExpose,
  pickRandomBubble,
  tickWeek,
  hasAnyNaN,
} from '../src/engine.js';
import { createRand } from '../src/rng.js';

const data = await loadDataInNode();
initGameData(data);

function runSuite(label, runs, weeksPerRun, seedOffset) {
  let nanRuns = 0;
  let softlockRuns = 0;
  let totalClean = 0;
  let totalDirty = 0;
  let totalRooms = 0;
  let totalFloors = 0;
  let totalMarriages = 0;
  let totalBirths = 0;
  let totalAge20Stay = 0;
  let totalAge20Rent = 0;
  let totalAge20Queued = 0;
  let totalAge20Out = 0;
  let totalPassed70 = 0;
  let totalPoliceRaids = 0;
  let totalPageExposes = 0;
  let totalShadyReveals = 0;
  let maxHeatSum = 0;

  for (let i = 0; i < runs; i += 1) {
    const botRng = createRand(seedOffset + i * 31);
    const shadyBias = 0.25 + botRng.next() * 0.55;
    let s = createInitialState(seedOffset + 50000 + i * 17);
    let peakHeat = 0;

    for (let w = 0; w < weeksPerRun; w += 1) {
      // Resolve pending events (police_raid, page_expose, arc)
      if (s.pendingEvent?.type === 'police_raid') {
        const res = resolvePoliceRaid(s, s.cleanCash >= 4000 ? 0 : 1);
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'page_expose') {
        const res = resolvePageExpose(s, s.cleanCash >= 2500 ? 0 : 1);
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'arc') {
        const choices = s.pendingEvent.episode?.choices || [];
        const pickIdx = botRng.next() < shadyBias ? 0 : Math.min(1, choices.length - 1);
        const res = resolveArcChoice(s, pickIdx);
        if (res.ok) s = res.state;
      }

      // Occasionally trigger & resolve a room bubble
      if (Object.keys(s.households).length > 0 && botRng.chance(0.18)) {
        const bub = pickRandomBubble(s, botRng);
        if (bub) {
          const res = resolveBubble(s, bub.id, botRng.int(0, bub.choices.length - 1));
          if (res.ok) s = res.state;
        }
      }

      // Inspect suspicious rooms & decide shady deals
      for (const rm of Object.values(s.rooms)) {
        if (!rm.householdId) continue;
        const hh = s.households[rm.householdId];
        if (!hh) continue;
        if (rm.lastClueWeek > 0 && (rm.lastInspectedWeek || 0) < s.week && botRng.chance(0.5)) {
          const insp = inspectRoom(s, rm.id);
          if (insp.ok) s = insp.state;
        }
        const revealed = hh.memberIds.some((pid) => s.persons[pid]?.secretTrait && s.persons[pid]?.hiddenRevealed);
        if (revealed && !hh.shadyDealActive) {
          const act = botRng.next() < shadyBias ? 'extort' : (botRng.chance(0.5) ? 'report' : 'evict');
          const dec = decideShadyResident(s, rm.id, act);
          if (dec.ok) s = dec.state;
        }
      }

      // Build stairs on residential floors without stairs
      for (const f of s.floors) {
        if (f.kind === 'residential' && !f.hasStairs && s.cleanCash >= 2600) {
          const res = buildStairs(s, f.floor);
          if (res.ok) s = res.state;
        }
      }

      // Build F1 amenities
      const f1 = s.floors[0];
      const emptyF1 = f1.amenities.findIndex((a) => !a);
      if (emptyF1 !== -1 && s.cleanCash >= 4500 && botRng.chance(0.3)) {
        const am = data.catalog.F1_AMENITIES[emptyF1 % data.catalog.F1_AMENITIES.length];
        const res = buildF1Amenity(s, emptyF1, am.id);
        if (res.ok) s = res.state;
      }

      // Build room on available floor
      for (const f of s.floors) {
        if (f.kind !== 'residential' || !f.hasStairs) continue;
        for (let slot = 0; slot < f.slots; slot += 1) {
          if (s.cleanCash >= 3800) {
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
      if (roomList.length > 0 && s.cleanCash >= 4200 && botRng.chance(0.3)) {
        const rm = botRng.pick(roomList);
        const furn = botRng.pick(data.catalog.FURNITURE);
        if (rm && furn) {
          const wallet = s.dirtyCash >= furn.cost && botRng.next() < shadyBias ? 'dirty' : 'clean';
          const res = buyFurniture(s, rm.id, furn.id, wallet);
          if (res.ok) s = res.state;
        }
      }

      if (roomList.length > 0 && s.cleanCash >= 8500 && botRng.chance(0.12)) {
        const rm = botRng.pick(roomList);
        if (rm && rm.level < 3) {
          const res = upgradeRoom(s, rm.id);
          if (res.ok) s = res.state;
        }
      }

      // Expand floor when wealthy
      if (s.cleanCash >= 13000 && s.floors.length < 5) {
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
    totalAge20Stay += s.stats.age20Stayed;
    totalAge20Rent += s.stats.age20RentedLocal;
    totalAge20Queued += s.stats.age20QueuedLocal || 0;
    totalAge20Out += s.stats.age20MovedOut;
    totalPassed70 += s.stats.passedAway;
    totalPoliceRaids += s.stats.policeRaids;
    totalPageExposes += s.stats.pageExposes;
    totalShadyReveals += s.stats.shadyReveals;
    maxHeatSum += peakHeat;
  }

  console.log(`\n=== ${label} (${runs} runs × ${weeksPerRun} weeks / ${Math.round(weeksPerRun / 4)} in-game years) ===`);
  console.log(`NaN Rate:        ${((nanRuns / runs) * 100).toFixed(2)}% (${nanRuns}/${runs})`);
  console.log(`Softlock Rate:   ${((softlockRuns / runs) * 100).toFixed(2)}% (${softlockRuns}/${runs})`);
  console.log(`Avg Clean Cash:  ${Math.round(totalClean / runs).toLocaleString()} | Avg Dirty Cash: ${Math.round(totalDirty / runs).toLocaleString()}`);
  console.log(`Avg Floors:      ${(totalFloors / runs).toFixed(2)} | Avg Rooms: ${(totalRooms / runs).toFixed(2)} | Avg Peak Heat: ${(maxHeatSum / runs).toFixed(1)}%`);
  console.log(`Risk Events:     policeRaids=${totalPoliceRaids} | pageExposes=${totalPageExposes} | shadyReveals=${totalShadyReveals}`);
  console.log(`Life Cycle:      marriages=${totalMarriages} (${(totalMarriages / runs).toFixed(2)}/run) | births=${totalBirths} (${(totalBirths / runs).toFixed(2)}/run)`);
  console.log(`Age 20 / 70:     age20 stay=${totalAge20Stay} / rent_local=${totalAge20Rent} / queued=${totalAge20Queued} / move_out=${totalAge20Out} | passedAway(70)=${totalPassed70}`);

  return { nanRuns, softlockRuns };
}

const s60 = runSuite('Standard Suite (60 Weeks)', 500, 60, 10000);
const s240 = runSuite('Long-Term Lifecycle Suite (240 Weeks / 60 Years)', 200, 240, 90000);

if (s60.nanRuns > 0 || s60.softlockRuns > 0 || s240.nanRuns > 0 || s240.softlockRuns > 0) {
  console.error('SIM FAILED: NaN or Softlock detected!');
  process.exit(1);
}
