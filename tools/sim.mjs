import { loadDataInNode } from '../src/data-store.js';
import {
  initGameData,
  createInitialState,
  buildFloor,
  buildStairs,
  buildF1Amenity,
  upgradeF1Amenity,
  buildCommunalAmenity,
  getUnlockStatus,
  getCommunalZoneSummary,
  buildRoom,
  upgradeRoom,
  buyFurniture,
  buyRoomUpgrade,
  buyFloorKeycard,
  buyFloorElevator,
  buildFamilyTrees,
  inspectRoom,
  decideShadyResident,
  cancelShadyDeal,
  isShadySecret,
  acceptApplicant,
  resolveBubble,
  resolveArcChoice,
  resolvePoliceRaid,
  resolvePageExpose,
  resolveDepositDrama,
  resolveBuildingEvent,
  resolveAnnualAward,
  resolveCurbDrama,
  resolveRentDeferChat,
  replyJuristicChat,
  resolveMajorEvent,
  hireStaff,
  manageMapReview,
  getCollectionProgress,
  getBuildingThemesCatalog,
  getPrestigePropsCatalog,
  buyOrSelectTheme,
  buyPrestigeProp,
  equipRelic,
  acceptTenantQuest,
  hostBigEvent,
  getMilestonesStatus,
  claimMilestone,
  pickRandomBubble,
  evaluateEnding,
  continueEndlessMode,
  computeNetWorth,
  WEEKS_PER_YEAR,
  ENDING_TARGET_WEEK,
  VALID_MUTATORS,
  tickWeek,
  hasAnyNaN,
} from '../src/engine.js';
import { normalizeState } from '../src/save.js';
import { createRand } from '../src/rng.js';

const data = await loadDataInNode();
initGameData(data);

const PLAYER_PROFILES = Object.freeze(['balanced', 'family', 'mu', 'shady', 'viral']);

function runSuite(label, runs, weeksPerRun, seedOffset, opts = {}) {
  const forcedMutator = opts.forcedMutator !== undefined ? opts.forcedMutator : undefined;
  const profiles = Array.isArray(opts.profiles) && opts.profiles.length > 0 ? opts.profiles : null;
  let nanRuns = 0;
  let softlockRuns = 0;
  let totalCash = 0;
  let totalNetWorth = 0;
  let totalBribeCollected = 0;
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
  let elevatorsBuilt = 0;
  let communalBuilt = 0;
  let totalFamilyTrees = 0;
  let maxFamilyGenSum = 0;
  let runsWithMaxGen3 = 0;
  let familyCycleRuns = 0;
  let zoneDramaCount = 0;
  let legacyDramaCount = 0;
  let chatInvestigateCount = 0;
  let majorEventsTriggered = 0;
  let staffHired = 0;
  let molesCaught = 0;
  let mapRatingSum = 0;
  let themesBought = 0;
  let propsBought = 0;
  let collectionPctSum = 0;
  let maxSaveJsonBytes = 0;
  let decadeMilestonesHit = 0;
  let earlyGoodEndings = 0;
  const makeEndingBucket = () => ({
    shutdown_bad: 0,
    mu_empire: 0,
    shady_tycoon: 0,
    grand_family: 0,
    viral_legend: 0,
    dream_dorm: 0,
  });
  const endingCounts = makeEndingBucket();
  const profileStats = {};
  for (const pf of profiles || ['default']) {
    profileStats[pf] = {
      runs: 0,
      endings: makeEndingBucket(),
      maxGenSum: 0,
      maxGen3Count: 0,
      netWorthSum: 0,
      viralWinsSum: 0,
      multiGenTreesSum: 0,
      activeTenantsSum: 0,
      birthsSum: 0,
      marriagesSum: 0,
      mapRatingSum: 0,
      legacyResolvedSum: 0,
      shadyActionsSum: 0,
      collectionPctSum: 0,
    };
  }
  const mutatorRuns = { normal: 0, permanent_flood: 0, haunted_dorm: 0, press_x2: 0 };

  function hasFamilyCycle(stateObj, famResult) {
    const persons = stateObj.persons || {};
    for (const p of Object.values(persons)) {
      if (!p || !Array.isArray(p.parentIds) || p.parentIds.length === 0) continue;
      const visited = new Set([p.id]);
      const stack = [...p.parentIds];
      while (stack.length > 0) {
        const curId = stack.pop();
        if (!curId) continue;
        if (visited.has(curId)) return true;
        visited.add(curId);
        const cur = persons[curId];
        if (cur && Array.isArray(cur.parentIds)) {
          for (const pid of cur.parentIds) stack.push(pid);
        }
      }
    }
    for (const tree of famResult.trees || []) {
      const seen = new Set();
      for (const gen of tree.generations || []) {
        for (const m of gen) {
          if (seen.has(m.id)) return true;
          seen.add(m.id);
        }
      }
    }
    return false;
  }

  for (let i = 0; i < runs; i += 1) {
    const botRng = createRand(seedOffset + i * 31);
    const profile = profiles ? profiles[i % profiles.length] : 'balanced';
    const shadyBias = profile === 'shady'
      ? (0.65 + botRng.next() * 0.25)
      : (profile === 'mu'
        ? botRng.next() * 0.10
        : (profile === 'balanced' ? botRng.next() * 0.15 : 0));
    const mod10 = i % 10;
    const runMutator = forcedMutator !== undefined
      ? forcedMutator
      : (mod10 >= 7 ? VALID_MUTATORS[mod10 - 7] : null);
    mutatorRuns[runMutator || 'normal'] += 1;
    let s = createInitialState({ seed: seedOffset + 50000 + i * 17, mutator: runMutator });
    let peakHeat = 0;
    let recordedEnding = false;
    let runEndingId = null;

    for (let w = 0; w < weeksPerRun; w += 1) {
      // Resolve pending events (police_raid, page_expose, deposit_drama, arc)
      if (s.pendingEvent?.type === 'police_raid') {
        const res = resolvePoliceRaid(s, s.cash >= 4000 ? 0 : 1);
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'page_expose') {
        const res = resolvePageExpose(s, s.cash >= 2500 ? 0 : 1);
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'deposit_drama') {
        const res = resolveDepositDrama(s, s.pendingEvent.hasEvidence ? 1 : (s.cash >= 2500 ? 0 : 1));
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'building_event') {
        const res = resolveBuildingEvent(s, s.cash >= 2500 ? 0 : 1);
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'curb_drama') {
        const res = resolveCurbDrama(s, i % 2);
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'annual_award') {
        const res = resolveAnnualAward(s);
        if (res.ok) s = res.state;
      } else if (s.pendingEvent?.type === 'arc') {
        const choices = s.pendingEvent.episode?.choices || [];
        const pickIdx = botRng.next() < shadyBias ? 0 : Math.min(1, choices.length - 1);
        const res = resolveArcChoice(s, pickIdx);
        if (res.ok) s = res.state;
      }

      // Resolve v0.2.9 Major Multi-Week Event if pendingChoice
      if (s.majorEvent && s.majorEvent.pendingChoice) {
        const eid = s.majorEvent.id;
        let pickChoice = 'skip';
        if (eid === 'flood_soi9') {
          const pumpCost = s.staff?.tech ? 1200 : 2500;
          pickChoice = s.cash >= pumpCost ? 'pump' : 'evacuate';
        } else if (eid === 'youtuber_raid') {
          if (profile === 'shady') {
            pickChoice = s.cash >= 3000 ? 'hush' : 'decline';
          } else if (profile === 'viral') {
            pickChoice = s.heat < 35 ? 'welcome' : 'decline';
          } else {
            pickChoice = s.heat < 30 ? 'welcome' : 'decline';
          }
        } else if (eid === 'rooftop_festival') {
          pickChoice = s.cash >= 8000 ? 'grand' : (s.cash >= 2500 ? 'budget' : 'skip');
        } else if (eid === 'rival_dorm') {
          if (profile === 'shady') {
            pickChoice = s.cash >= 1200 ? 'spy' : 'discount';
          } else {
            pickChoice = s.cash >= 4000 ? 'promo' : 'discount';
          }
        }
        const mRes = resolveMajorEvent(s, pickChoice);
        if (mRes.ok) s = mRes.state;
      }

      // Hire building staff when cash is healthy (Money Sink)
      if (s.cash >= 16000 && botRng.chance(0.15)) {
        const nextRole = ['guard', 'maid', 'tech'].find((role) => !s.staff?.[role]);
        if (nextRole) {
          const hRes = hireStaff(s, nextRole);
          if (hRes.ok) s = hRes.state;
        }
      }

      // Manage map rating
      const ratingThreshold = profile === 'viral' ? 4.85 : (profile === 'shady' ? 4.4 : 3.8);
      if ((s.mapRating || 4.2) < ratingThreshold && s.cash >= 6000 && botRng.chance(profile === 'shady' ? 0.35 : 0.25)) {
        const reviewMode = profile === 'shady'
          ? 'boost'
          : (profile === 'viral' || profile === 'family' || profile === 'mu' ? 'apologize' : (botRng.chance(0.85) ? 'apologize' : 'boost'));
        const mrRes = manageMapReview(s, reviewMode);
        if (mrRes.ok) s = mrRes.state;
      }

      // v0.3.0: Equip unlocked relics into ตู้โชว์นิติ when slots are open
      const colProgNow = getCollectionProgress(s);
      if ((s.equippedRelics || []).length < colProgNow.maxRelicSlots) {
        const unlockedRelicIds = Object.keys(s.collection?.relics || {})
          .filter((rid) => !(s.equippedRelics || []).includes(rid));
        if (unlockedRelicIds.length > 0) {
          const eqRes = equipRelic(s, unlockedRelicIds[0]);
          if (eqRes.ok) s = eqRes.state;
        }
      }

      // v0.3.0: Buy Prestige Props & Building Themes when cash is healthy
      if (s.cash >= 65000 && botRng.chance(0.2)) {
        const nextProp = getPrestigePropsCatalog().find((pr) => !s.prestigeProps?.[pr.id] && s.cash >= pr.cost + 15000);
        if (nextProp) {
          const pRes = buyPrestigeProp(s, nextProp.id);
          if (pRes.ok) s = pRes.state;
        }
      }
      if (s.cash >= 100000 && botRng.chance(0.2)) {
        const allThemes = getBuildingThemesCatalog();
        if (profile === 'mu') {
          const muTheme = allThemes.find((th) => th.id === 'mu_gold');
          if (muTheme && !(s.unlockedThemes || []).includes('mu_gold') && s.cash >= muTheme.cost + 15000) {
            const tRes = buyOrSelectTheme(s, 'mu_gold');
            if (tRes.ok) s = tRes.state;
          } else if ((s.unlockedThemes || []).includes('mu_gold') && s.buildingTheme !== 'mu_gold') {
            const tRes = buyOrSelectTheme(s, 'mu_gold');
            if (tRes.ok) s = tRes.state;
          }
        } else {
          const nextTheme = allThemes.find((th) => th.cost > 0 && th.id !== 'mu_gold' && !(s.unlockedThemes || []).includes(th.id) && s.cash >= th.cost + 20000);
          if (nextTheme) {
            const tRes = buyOrSelectTheme(s, nextTheme.id);
            if (tRes.ok) s = tRes.state;
          }
        }
      }

      // Reply to pending rent_defer, quest, mole clues, and interactive juristic chats
      for (const chat of s.chats || []) {
        if (chat.kind === 'rent_defer' && chat.actionState === 'pending') {
          const rRes = resolveRentDeferChat(s, chat.id, botRng.chance(0.6) ? 'defer' : 'fine');
          if (rRes.ok) s = rRes.state;
          break;
        }
        if (chat.kind === 'quest' && chat.actionState === 'pending') {
          const qRes = acceptTenantQuest(s, chat.id);
          if (qRes.ok) s = qRes.state;
          break;
        }
        if (chat.meta?.moleClue && chat.threadStatus !== 'resolved' && s.cash >= 150) {
          const mChatRes = replyJuristicChat(s, chat.id, 'investigate');
          if (mChatRes.ok) s = mChatRes.state;
          break;
        }
        if (['zone_drama', 'legacy_drama', 'complaint'].includes(chat.kind) && chat.threadStatus !== 'resolved' && (chat.replyTurns || 0) < 3) {
          const act = (s.cash >= 150 && botRng.chance(0.35))
            ? 'investigate'
            : (botRng.chance(0.55) ? 'mediate' : 'warn');
          const cRes = replyJuristicChat(s, chat.id, act);
          if (cRes.ok) s = cRes.state;
          break;
        }
      }

      // Claim completed milestones monthly
      if (w % 4 === 0) {
        const ms = getMilestonesStatus(s);
        for (const item of ms.items) {
          if (item.claimable) {
            const cRes = claimMilestone(s, item.id);
            if (cRes.ok) s = cRes.state;
          }
        }
      }

      // Occasionally trigger & resolve a room bubble
      if (Object.keys(s.households).length > 0 && botRng.chance(0.18)) {
        const bub = pickRandomBubble(s, botRng);
        if (bub) {
          const res = resolveBubble(s, bub.id, botRng.int(0, bub.choices.length - 1));
          if (res.ok) s = res.state;
        }
      }

      // Inspect suspicious rooms, decide shady/rule-breaker deals, and cancel bribe if heat is high
      for (const rm of Object.values(s.rooms)) {
        if (!rm.householdId) continue;
        const hh = s.households[rm.householdId];
        if (!hh) continue;
        if (rm.lastClueWeek > 0 && (rm.lastInspectedWeek || 0) < s.week && botRng.chance(0.5)) {
          const insp = inspectRoom(s, rm.id);
          if (insp.ok) s = insp.state;
        }
        const revealedPerson = hh.memberIds
          .map((pid) => s.persons[pid])
          .find((p) => p && p.status === 'active' && p.secretTrait && p.hiddenRevealed);
        if (revealedPerson && isShadySecret(revealedPerson.secretTrait)) {
          if (hh.shadyDealActive && s.heat >= 68 && botRng.chance(0.5)) {
            const cRes = cancelShadyDeal(s, rm.id);
            if (cRes.ok) s = cRes.state;
          } else if (!hh.shadyDealActive) {
            const act = (s.heat < 65 && botRng.next() < shadyBias)
              ? 'extort'
              : (botRng.chance(0.5) ? 'report' : 'evict');
            const dec = decideShadyResident(s, rm.id, act);
            if (dec.ok) s = dec.state;
          }
        } else if (revealedPerson) {
          const dec = decideShadyResident(s, rm.id, 'fine');
          if (dec.ok) s = dec.state;
        }
      }

      // Build stairs on residential floors without stairs
      for (const f of s.floors) {
        if (f.kind === 'residential' && !f.hasStairs && s.cash >= 2600) {
          const res = buildStairs(s, f.floor);
          if (res.ok) s = res.state;
        }
      }

      // Build or upgrade F1 amenities (Lv.1 -> Lv.2 -> Lv.3)
      const f1 = s.floors[0];
      const emptyF1 = f1.amenities.findIndex((a) => !a);
      if (emptyF1 !== -1 && s.cash >= 4500 && botRng.chance(0.35)) {
        const am = data.catalog.F1_AMENITIES[emptyF1 % data.catalog.F1_AMENITIES.length];
        const res = buildF1Amenity(s, emptyF1, am.id);
        if (res.ok) s = res.state;
      } else if (s.cash >= 7500 && botRng.chance(0.25)) {
        const upSlot = f1.amenities.findIndex((a, idx) => a && (f1.amenityLevels?.[idx] || 1) < 3);
        if (upSlot !== -1) {
          const res = upgradeF1Amenity(s, upSlot);
          if (res.ok) s = res.state;
        }
      }

      // Progressive Communal Amenities (B1: parking 3 -> storage 1 -> waste 1; R: drying_deck 2 -> rooftop_garden 2 -> shrine 1)
      if (s.cash >= 7500 && botRng.chance(0.25)) {
        const b1Sum = getCommunalZoneSummary(s, 'B1');
        if (b1Sum.unlocked && b1Sum.freeSlots > 0) {
          const b1Order = ['parking', 'storage', 'waste'];
          const nextB1 = b1Order.find((id) => !b1Sum.items.some((it) => it.id === id) && getUnlockStatus(s, id).unlocked);
          if (nextB1) {
            const cRes = buildCommunalAmenity(s, 'B1', nextB1);
            if (cRes.ok) { s = cRes.state; communalBuilt += 1; }
          }
        }
        const rSum = getCommunalZoneSummary(s, 'R');
        if (rSum.unlocked && rSum.freeSlots > 0) {
          const rOrder = ['drying_deck', 'rooftop_garden', 'shrine'];
          const nextR = rOrder.find((id) => !rSum.items.some((it) => it.id === id) && getUnlockStatus(s, id).unlocked);
          if (nextR) {
            const cRes = buildCommunalAmenity(s, 'R', nextR);
            if (cRes.ok) { s = cRes.state; communalBuilt += 1; }
          }
        }
      }

      // Build room on available floor
      for (const f of s.floors) {
        if (f.kind !== 'residential' || !f.hasStairs) continue;
        for (let slot = 0; slot < f.slots; slot += 1) {
          if (s.cash >= 3800) {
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
      if (roomList.length > 0 && s.cash >= 4200 && botRng.chance(0.3)) {
        const rm = botRng.pick(roomList);
        const furn = botRng.pick(data.catalog.FURNITURE);
        if (rm && furn) {
          const res = buyFurniture(s, rm.id, furn.id);
          if (res.ok) s = res.state;
        }
      }

      if (roomList.length > 0 && s.cash >= 4500 && botRng.chance(0.35)) {
        const rm = botRng.pick(roomList);
        const upId = botRng.pick(['thick_wall', 'seal_door', 'sound_floor']);
        if (rm && upId && !rm.upgrades?.[upId]) {
          const res = buyRoomUpgrade(s, rm.id, upId);
          if (res.ok) s = res.state;
        }
      }

      if (s.cash >= 6500 && botRng.chance(0.2)) {
        const fl = s.floors.find((f) => f.kind === 'residential' && !f.hasKeycard);
        if (fl) {
          const res = buyFloorKeycard(s, fl.floor);
          if (res.ok) s = res.state;
        }
      }

      if (s.cash >= 8500 && botRng.chance(0.22)) {
        const fl = s.floors.find((f) => f.kind === 'residential' && f.hasStairs && !f.hasElevator);
        if (fl) {
          const res = buyFloorElevator(s, fl.floor);
          if (res.ok) {
            s = res.state;
            elevatorsBuilt += 1;
          }
        }
      }

      if (s.cash >= 10000 && w > 0 && w % 48 === 24 && botRng.chance(0.3)) {
        const evRes = hostBigEvent(s, botRng.pick(['merit', 'mookata', 'repaint']));
        if (evRes.ok) s = evRes.state;
      }

      const upgradeChance = profile === 'family' ? 0.45 : 0.12;
      if (roomList.length > 0 && s.cash >= 8500 && botRng.chance(upgradeChance)) {
        const rm = botRng.pick(roomList);
        if (rm && rm.level < 3) {
          const res = upgradeRoom(s, rm.id);
          if (res.ok) s = res.state;
        }
      }

      // Expand floor when wealthy
      if (s.cash >= 13000 && s.floors.length < 5) {
        const res = buildFloor(s);
        if (res.ok) s = res.state;
      }

      const tick = tickWeek(s);
      s = tick.state;
      if (s.endingReached && !recordedEnding) {
        recordedEnding = true;
        const eid = s.endingReached.id;
        runEndingId = eid;
        if (eid !== 'shutdown_bad' && s.week < ENDING_TARGET_WEEK) {
          earlyGoodEndings += 1;
        }
        if (endingCounts[eid] !== undefined) endingCounts[eid] += 1;
        if (eid !== 'shutdown_bad') {
          const cont = continueEndlessMode(s);
          if (cont.ok) s = cont.state;
        } else {
          s.endlessMode = true;
          s.endingReached = null;
        }
      }
      if (s.heat > peakHeat) peakHeat = s.heat;
    }

    if (hasAnyNaN(s)) nanRuns += 1;
    if (s.cash < 1000 && Object.keys(s.households).length === 0) softlockRuns += 1;
    decadeMilestonesHit += (s.decadeMilestonesSeen || []).length;
    const fam = buildFamilyTrees(s);
    const runMaxGen = (fam.trees || []).reduce((mx, t) => Math.max(mx, t.generationCount || 0), 0);
    maxFamilyGenSum += runMaxGen;
    if (runMaxGen >= 3) runsWithMaxGen3 += 1;
    const pfKey = profiles ? profile : 'default';
    if (profileStats[pfKey]) {
      const multiGenCount = (fam.trees || []).filter((t) => (t.generationCount || 0) >= 2).length;
      const activeCount = Object.values(s.persons || {}).filter((p) => p && p.status === 'active').length;
      profileStats[pfKey].runs += 1;
      profileStats[pfKey].maxGenSum += runMaxGen;
      if (runMaxGen >= 3) profileStats[pfKey].maxGen3Count += 1;
      profileStats[pfKey].netWorthSum += computeNetWorth(s);
      profileStats[pfKey].viralWinsSum += s.stats.viralEventsWon || 0;
      profileStats[pfKey].multiGenTreesSum += multiGenCount;
      profileStats[pfKey].activeTenantsSum += activeCount;
      profileStats[pfKey].birthsSum += s.stats.births || 0;
      profileStats[pfKey].marriagesSum += s.stats.marriages || 0;
      profileStats[pfKey].mapRatingSum += (s.mapRating ?? 4.2);
      profileStats[pfKey].legacyResolvedSum += s.stats.legacyEventsResolved || 0;
      profileStats[pfKey].shadyActionsSum += s.stats.shadyActionsCount || 0;
      profileStats[pfKey].collectionPctSum += getCollectionProgress(s).pct;
      if (runEndingId && profileStats[pfKey].endings[runEndingId] !== undefined) {
        profileStats[pfKey].endings[runEndingId] += 1;
      }
    }
    if (weeksPerRun >= 240) {
      totalFamilyTrees += (fam.trees || []).length;
      if (!Array.isArray(fam.trees) || hasFamilyCycle(s, fam)) {
        familyCycleRuns += 1;
      }
      const bytes = Buffer.byteLength(JSON.stringify(normalizeState(s)), 'utf8');
      if (bytes > maxSaveJsonBytes) maxSaveJsonBytes = bytes;
    }

    totalCash += s.cash;
    totalNetWorth += computeNetWorth(s);
    totalBribeCollected += s.stats.totalBribeCollected || 0;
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
    zoneDramaCount += s.stats.zoneDramaCount || 0;
    legacyDramaCount += s.stats.legacyDramaCount || 0;
    chatInvestigateCount += s.stats.chatInvestigateCount || 0;
    majorEventsTriggered += s.stats.majorEventsTriggered || 0;
    staffHired += s.stats.staffHired || 0;
    molesCaught += s.stats.molesCaught || 0;
    mapRatingSum += (s.mapRating ?? 4.2);
    themesBought += s.stats.themesBought || 0;
    propsBought += s.stats.propsBought || 0;
    collectionPctSum += getCollectionProgress(s).pct;
    maxHeatSum += peakHeat;
  }

  const monthsPerRun = Math.max(1, weeksPerRun / 4);
  const avgMapRating = Number((mapRatingSum / runs).toFixed(2));
  const avgCollectionPct = Number((collectionPctSum / runs).toFixed(2));
  const avgMaxFamilyGen = Number((maxFamilyGenSum / runs).toFixed(2));
  const avgNetWorth = Math.round(totalNetWorth / runs);
  console.log(`\n=== ${label} (${runs} runs × ${weeksPerRun} weeks / ${Math.round(weeksPerRun / WEEKS_PER_YEAR)} in-game years) ===`);
  console.log(`NaN Rate:        ${((nanRuns / runs) * 100).toFixed(2)}% (${nanRuns}/${runs})`);
  console.log(`Softlock Rate:   ${((softlockRuns / runs) * 100).toFixed(2)}% (${softlockRuns}/${runs})`);
  console.log(`Avg Cash:        ${Math.round(totalCash / runs).toLocaleString()} | Avg NetWorth: ${avgNetWorth.toLocaleString()} | Avg Bribe/mo: ${Math.round(totalBribeCollected / runs / monthsPerRun).toLocaleString()}`);
  console.log(`Avg Floors:      ${(totalFloors / runs).toFixed(2)} | Avg Rooms: ${(totalRooms / runs).toFixed(2)} | Avg Peak Heat: ${(maxHeatSum / runs).toFixed(1)}%`);
  console.log(`Risk Events:     policeRaids=${totalPoliceRaids} | pageExposes=${totalPageExposes} | shadyReveals=${totalShadyReveals}`);
  console.log(`Life Cycle:      marriages=${totalMarriages} (${(totalMarriages / runs).toFixed(2)}/run) | births=${totalBirths} (${(totalBirths / runs).toFixed(2)}/run) | avgMaxFamilyGen=${avgMaxFamilyGen}`);
  console.log(`Age 20 / 70:     age20 stay=${totalAge20Stay} / rent_local=${totalAge20Rent} / queued=${totalAge20Queued} / move_out=${totalAge20Out} | passedAway(70)=${totalPassed70}`);
  console.log(`Elevators/Trees: elevatorsBuilt=${elevatorsBuilt} | communalBuilt=${communalBuilt}${weeksPerRun >= 240 ? ` | familyTrees=${totalFamilyTrees} | familyCycles=${familyCycleRuns}` : ''}`);
  console.log(`v0.2.8 Events:   zoneDramaCount=${zoneDramaCount} | legacyDramaCount=${legacyDramaCount} | chatInvestigateCount=${chatInvestigateCount}`);
  console.log(`v0.2.9 Systems:  majorEventsTriggered=${majorEventsTriggered} | staffHired=${staffHired} | molesCaught=${molesCaught} | avgMapRating=${avgMapRating.toFixed(2)}`);
  console.log(`v0.3.0 Systems:  themesBought=${themesBought} | propsBought=${propsBought} | avgCollectionPct=${avgCollectionPct.toFixed(2)}%`);
  const endSummary = Object.entries(endingCounts)
    .map(([k, v]) => `${k}=${v} (${((v / runs) * 100).toFixed(1)}%)`)
    .join(', ');
  const pctMaxGen3 = ((runsWithMaxGen3 / runs) * 100).toFixed(1);
  console.log(`v0.3.4 Endings:  ${endSummary}`);
  console.log(`v0.3.4 Family:   avgMaxFamilyGen=${avgMaxFamilyGen} | maxGen>=3=${runsWithMaxGen3}/${runs} (${pctMaxGen3}%)`);
  console.log(`v0.3.4 Guard:    decadeMilestones=${decadeMilestonesHit} | earlyGoodEndings=${earlyGoodEndings}${weeksPerRun >= 240 ? ` | maxSaveJsonBytes=${maxSaveJsonBytes.toLocaleString()}` : ''}`);
  console.log(`v0.3.4 Mutators: normal=${mutatorRuns.normal}, permanent_flood=${mutatorRuns.permanent_flood}, haunted_dorm=${mutatorRuns.haunted_dorm}, press_x2=${mutatorRuns.press_x2}`);
  if (profiles) {
    console.log(`--- Per-Profile Raw Metrics & Ending Breakdown (${runs / profiles.length} runs each) ---`);
    for (const pf of profiles) {
      const ps = profileStats[pf];
      const pfEnds = Object.entries(ps.endings)
        .map(([k, v]) => `${k}=${v}(${((v / ps.runs) * 100).toFixed(0)}%)`)
        .join(', ');
      console.log(
        `  [${pf.padEnd(8)}] avgGen=${(ps.maxGenSum / ps.runs).toFixed(2)} | gen>=3=${((ps.maxGen3Count / ps.runs) * 100).toFixed(1)}% | avgNW=${Math.round(ps.netWorthSum / ps.runs).toLocaleString()} | ` +
        `viralW=${(ps.viralWinsSum / ps.runs).toFixed(2)} | mgTrees=${(ps.multiGenTreesSum / ps.runs).toFixed(2)} | actTen=${(ps.activeTenantsSum / ps.runs).toFixed(2)} | ` +
        `births=${(ps.birthsSum / ps.runs).toFixed(2)} | mar=${(ps.marriagesSum / ps.runs).toFixed(2)} | map=${(ps.mapRatingSum / ps.runs).toFixed(2)} | ` +
        `leg=${(ps.legacyResolvedSum / ps.runs).toFixed(2)} | shady=${(ps.shadyActionsSum / ps.runs).toFixed(2)} | col=${(ps.collectionPctSum / ps.runs).toFixed(1)}%`
      );
      console.log(`             endings: ${pfEnds}`);
    }
  }

  return { nanRuns, softlockRuns, elevatorsBuilt, communalBuilt, totalFamilyTrees, familyCycleRuns, avgMaxFamilyGen, avgNetWorth, maxSaveJsonBytes, decadeMilestonesHit, earlyGoodEndings, endingCounts };
}

function runArchetypeSanityCheck() {
  const results = {};
  const archetypes = ['shutdown_bad', 'mu_empire', 'shady_tycoon', 'grand_family', 'viral_legend', 'dream_dorm'];
  for (const arch of archetypes) {
    let hits = 0;
    for (let i = 0; i < 12; i += 1) {
      let s = createInitialState(770000 + archetypes.indexOf(arch) * 100 + i);
      s.week = ENDING_TARGET_WEEK;
      if (arch === 'shutdown_bad') {
        s.week = 24 + i * 4;
        s.heat = 100;
      } else if (arch === 'mu_empire') {
        s.communal.R = [{ id: 'shrine', startSlot: 0, slots: 1, level: 1 }];
        s.buildingTheme = 'mu_gold';
      } else if (arch === 'shady_tycoon') {
        s.cash = 1050000 + i * 10000;
        s.heat = 35;
        s.pageRisk = 20;
        s.stats.shadyActionsCount = 8;
      } else if (arch === 'grand_family') {
        s.stats.births = 18;
        s.persons = {
          g1a: { id: 'g1a', name: 'ปู่ หนึ่ง', age: 66, status: 'active', mood: 80, partnerId: 'g1b', parentIds: [] },
          g1b: { id: 'g1b', name: 'ย่า หนึ่ง', age: 64, status: 'active', mood: 80, partnerId: 'g1a', parentIds: [] },
          g2a: { id: 'g2a', name: 'พ่อ หนึ่ง', age: 42, status: 'active', mood: 80, partnerId: null, parentIds: ['g1a', 'g1b'] },
          g3a: { id: 'g3a', name: 'หลาน หนึ่ง', age: 16, status: 'active', mood: 80, partnerId: null, parentIds: ['g2a'] },
        };
        for (let k = 2; k <= 14; k += 1) {
          const pId = `f${k}a`;
          const cId = `f${k}b`;
          s.persons[pId] = { id: pId, name: `แม่ ${k}`, age: 40, status: 'active', mood: 80, partnerId: null, parentIds: [] };
          s.persons[cId] = { id: cId, name: `ลูก ${k}`, age: 18, status: 'active', mood: 80, partnerId: null, parentIds: [pId] };
        }
      } else if (arch === 'viral_legend') {
        s.mapRating = 4.85;
        s.heat = 10;
        s.pageRisk = 5;
        s.stats.viralEventsWon = 5;
      } else if (arch === 'dream_dorm') {
        s.cash = 120000;
        s.heat = 10;
        s.pageRisk = 10;
        s.mapRating = 4.5;
      }
      const ev = evaluateEnding(s);
      if (ev?.id === arch) hits += 1;
    }
    results[arch] = `${hits}/12`;
    if (hits !== 12) {
      console.error(`ARCHETYPE FAILED: ${arch} only hit ${hits}/12`);
      process.exit(1);
    }
  }
  console.log(`\n=== Archetype Reachability Sanity Check (6 Endings × 12 runs) ===`);
  console.log(Object.entries(results).map(([k, v]) => `${k}=${v}`).join(' | '));
  return results;
}

const s60 = runSuite('Mid-Game Suite (60 Weeks / Year 15)', 500, 60, 10000);
const s240 = runSuite('Year-60 Full Horizon Suite (240 Weeks / 60 Years — 5 Profiles × 60)', 300, 240, 90000, { profiles: PLAYER_PROFILES });
const s320 = runSuite('Year-80 Endless Soak Suite (320 Weeks / 80 Years)', 100, 320, 190000);
const mFlood = runSuite('Mutator Suite: permanent_flood (240w × 60)', 60, 240, 310000, { forcedMutator: 'permanent_flood' });
const mHaunt = runSuite('Mutator Suite: haunted_dorm (240w × 60)', 60, 240, 320000, { forcedMutator: 'haunted_dorm' });
const mPress = runSuite('Mutator Suite: press_x2 (240w × 60)', 60, 240, 330000, { forcedMutator: 'press_x2' });
runArchetypeSanityCheck();

if (
  s60.nanRuns > 0 || s60.softlockRuns > 0 || s60.earlyGoodEndings > 0 || s60.decadeMilestonesHit <= 0 ||
  s240.nanRuns > 0 || s240.softlockRuns > 0 || s240.familyCycleRuns > 0 ||
  s320.nanRuns > 0 || s320.softlockRuns > 0 || s320.familyCycleRuns > 0 ||
  mFlood.nanRuns > 0 || mFlood.softlockRuns > 0 ||
  mHaunt.nanRuns > 0 || mHaunt.softlockRuns > 0 ||
  mPress.nanRuns > 0 || mPress.softlockRuns > 0 ||
  s60.elevatorsBuilt <= 0 || s240.elevatorsBuilt <= 0 ||
  s60.communalBuilt <= 0 || s240.communalBuilt <= 0
) {
  console.error('SIM FAILED: NaN, Softlock, early good ending, missing milestones/elevators/communal, or Family Tree cycle detected!');
  process.exit(1);
}
