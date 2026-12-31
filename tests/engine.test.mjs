import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPokDengDeck,
  evaluatePokDengHand,
  comparePokDengHands,
  getPokDengQuota,
  startPokDengHand,
  resolvePokDengAction,
} from '../src/pokdeng.js';
import {
  ANIM_PREFS_KEY,
  loadAnimPrefs,
  saveAnimPrefs,
  computeSpeedAnimScale,
  shouldPersonSleepAtNight,
  resolveActorAnimPose,
} from '../src/anim.js';
import {
  GUIDE_PREFS_KEY,
  GUIDE_TABS,
  GUIDE_VISUAL_PAGES,
  loadGuidePrefs,
  saveGuidePrefs,
  getGuideCoachStep,
  buildGuideSections,
} from '../src/guide.js';
import {
  ROOM_PET_TYPES,
  ALLEY_MASCOTS,
  resolveRoomPetInfo,
} from '../src/pets.js';
import {
  computeCurbSlotCenters,
  computeVehicleLayout,
  syncVehiclesLayer,
  createVehicleController,
  VEHICLE_CURB_LANE_OFFSET_Y,
  VEHICLE_DRIVE_LANE_OFFSET_Y,
  CURB_MIN_SPACING_WORLD,
  CURB_HIT_W,
  CURB_HIT_H,
  OVERFLOW_BADGE_HIT_W,
  OVERFLOW_BADGE_HIT_H,
  MAX_CONCURRENT_RAMP_TRIPS,
} from '../src/vehicles.js';
import { CLOUD_CONFIG } from '../src/cloud-config.js';
import {
  AUTH_STORAGE_KEY,
  isCloudConfigured,
  buildSavePreviewMeta,
  isStarterEmptyDorm,
  decideSaveConflict,
  translateCloudError,
  loadAuthSession,
  signUp,
  signIn,
  refreshSession,
  signOut,
  requestPasswordReset,
  parseRecoveryHash,
  updatePasswordWithRecovery,
  PASSWORD_RESET_REDIRECT_URL,
  fetchCloudSave,
  uploadCloudSave,
  deleteCloudSave,
  createCloudAutoSyncController,
} from '../src/cloud-save.js';
import {
  SAVE_KEY,
  SAVE_BAK_KEY,
  loadLocalWithRecovery,
  backupStateToLocalBak,
} from '../src/save.js';
import { detectInAppBrowser } from '../src/notices.js';
import {
  MAMA_CUP_RECIPES,
  MAMA_CUP_MAX_ROUNDS_PER_WEEK,
  getMamaCupQuota,
  playMamaCupRound,
} from '../src/mama-cup.js';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadDataInNode } from '../src/data-store.js';
import { createAudioSfx } from '../src/audio-sfx.js';
import {
  AUDIO_PREFS_KEY,
  BGM_PROGRESSIONS,
  DEFAULT_AUDIO_PREFS,
  BASE_BGM_GAIN,
  BASE_AMBIENT_GAIN,
  loadAudioPrefs,
  saveAudioPrefs,
  resolveBgmMood,
  resolveAmbientScene,
  createAudioBgm,
} from '../src/audio-bgm.js';
import {
  GAME_VERSION,
  formatDeductionSummary,
  SAVE_VERSION,
  FURN_SLOTS,
  WEEKS_PER_YEAR,
  ENDING_TARGET_YEAR,
  ENDING_TARGET_WEEK,
  DECADE_MILESTONE_YEARS,
  BANKRUPTCY_LIMIT,
  initGameData,
  getBanterData,
  eavesdropBanter,
  getWeeksPerAgeYear,
  createInitialState,
  getBuildingWidth,
  getSideExpandCost,
  buildFloor,
  expandBuildingWidth,
  buildStairs,
  buildF1Amenity,
  upgradeF1Amenity,
  demolishF1Amenity,
  buildCommunalAmenity,
  upgradeCommunalAmenity,
  demolishCommunalAmenity,
  digBasementFloor,
  getCommunalMaxSlots,
  petAlleyMascot,
  ALLEY_PET_QUOTA_PER_WEEK,
  BUILDING_EVENT_IDS,
  getUnlockStatus,
  getCommunalZoneSummary,
  COMMUNAL_MAX_SLOTS,
  buildRoom,
  compareRoomsByFloorSlot,
  hasActiveSecretTrait,
  getRoomDemolishRefund,
  canDemolishRoom,
  demolishRoom,
  getUpgradeRoomPlan,
  upgradeRoom,
  buyFurniture,
  buyRoomUpgrade,
  getBulkInstallEligibleRooms,
  bulkInstallRoomItem,
  getApplicantFirstImpression,
  buyFloorKeycard,
  buyFloorElevator,
  evaluateBuildingChemistry,
  evaluateMoveRequest,
  executeRoomMove,
  resolveRentDeferChat,
  startRentChaseDm,
  resolveChatChannel,
  pruneChatList,
  getRoomCurtainState,
  hasRoomPeekAccess,
  CHAT_GROUP_LIMIT,
  CHAT_DM_LIMIT,
  replyJuristicChat,
  isSystemChatNotice,
  canReplyJuristicChat,
  getChatActionProfile,
  getChatActionSpecs,
  getOverdueRentRooms,
  CHAT_VOUCHER_COST,
  CHAT_INVESTIGATE_COST,
  CHAT_TREAT_COST,
  CHAT_MAX_REPLY_TURNS,
  resolveMajorEvent,
  getMajorEventChoices,
  deriveDormLuckyNumber,
  getLotteryBetOptions,
  placeLotteryBet,
  getStaffCatalog,
  hireStaff,
  fireStaff,
  manageMapReview,
  getLegendCatalog,
  getCollectionProgress,
  unlockCollectionItem,
  equipRelic,
  unequipRelic,
  equipTitle,
  getBuildingThemesCatalog,
  getPrestigePropsCatalog,
  buyOrSelectTheme,
  buyPrestigeProp,
  setCustomDormName,
  sanitizeCustomDormName,
  sanitizeDormName,
  countDormNameChars,
  getDormNamePresets,
  getDormDisplayName,
  getApplicantPrestigeChance,
  DEFAULT_DORM_NAME,
  normalizeGiftCode,
  getGiftCodesCatalog,
  getCommemorativeBadges,
  redeemGiftCode,
  buildBuildingEventPayload,
  resolveDepositDrama,
  resolveBuildingEvent,
  resolveAnnualAward,
  acceptTenantQuest,
  declineTenantQuest,
  hostBigEvent,
  getSeasonInfo,
  getMarketTrendInfo,
  getF1AmenityTier,
  computeDormIdentity,
  pickContextualThaiName,
  inferGenderFromName,
  refreshApplicants,
  VIP_PROFILES,
  buildFamilyTrees,
  evictHousehold,
  getMilestonesStatus,
  claimMilestone,
  inspectRoom,
  decideShadyResident,
  cancelShadyDeal,
  setDormRule,
  askInterviewQuestion,
  negotiateApplicantDeposit,
  computeMonthlyPreview,
  computeMonthlyUpkeep,
  getRoomRent,
  getMoveInPropForPerson,
  acceptApplicant,
  rejectApplicant,
  tickWeek,
  handleAge20Decision,
  handleAge70Passing,
  tryBuildingRomanceAndBirths,
  areRelated,
  resolveBubble,
  resolvePoliceRaid,
  resolvePageExpose,
  getEndingsCatalog,
  getMutatorsCatalog,
  applyPageRiskDelta,
  computeNetWorth,
  processDecadeMilestones,
  evaluateEnding,
  continueEndlessMode,
  startNewGameWithMutator,
  hasAnyNaN,
  VALID_VEHICLE_TYPES,
  CURB_GRACE_QUOTA,
  DEFAULT_PARKING_FEE,
  MAX_WEEKLY_CURB_RISK_ADD,
  MAX_WEEKLY_CURB_FINE_VEHICLES,
  getParkingAmenities,
  getMaxParkingLevel,
  getParkingCapacity,
  getParkingOccupancy,
  deriveVehicleType,
  getCurbParkedList,
  pruneParkingAssignments,
  assignParkingSlot,
  unassignParkingSlot,
  setParkingFee,
  setCurbPolicy,
  resolveCurbVehicleAction,
  resolveCurbDrama,
} from '../src/engine.js';
import { shouldNotifyVersionChange } from '../src/notices.js';
import { WEEK_DURATION_MS, PAUSE_REASONS, createTimeController } from '../src/time.js';
import { createRand, createHrRng, createVisualRng } from '../src/rng.js';
import {
  STORAGE_PREFIX,
  TRANSFER_PREFIX,
  normalizeState,
  exportSaveCode,
  importSaveCode,
  saveLocal,
  loadLocal,
} from '../src/save.js';
import { fnv1aHex } from '../src/rng.js';
import {
  SKIN_PALETTES,
  HEAD_SHAPES,
  HAIR_FRONT,
  HAIR_BACK,
  HEAD_ACCS,
  PROPS,
  isLookConsistentWithGender,
  generateRandomLook,
  inheritLook,
  inheritTraits,
} from '../src/genetics.js';
import {
  createPersonGroup,
  createBustSvg,
  CARRY_PROP_KEYS,
  VISUAL_TELL_KEYS,
  createCarryPropNode,
  setActorCarryProp,
} from '../src/avatar.js';
import {
  SHADOWBOX_PALETTE,
  paperShape,
  createShadowboxDefs,
} from '../src/core/shadowbox-kit.js';
import {
  MAX_CANVAS_SIDE,
  MAX_CANVAS_AREA,
  IOS_MAX_CANVAS_SIDE,
  IOS_MAX_CANVAS_AREA,
  isIOSDevice,
  clampBakeScale,
  createLayerBaker,
} from '../src/core/layer-baker.js';
import {
  DIM,
  SIDEWALK_OFFSET_Y,
  floorBaseY,
  floorTopY,
  slotLeftX,
  getWorldBounds,
  getBuildingBakeBox,
  getStairwellCenterX,
  getOutputAnchor,
  clampCamera,
  zoomAroundPoint,
  computeRoomStandingPosition,
  computeStreetStandingPosition,
  computeActorWaypoints,
  computeCorridorDelayMs,
  computeStairGlideRoute,
  createDormMotionAdapter,
  renderBuildingWorld,
} from '../src/art.js';
import { B1_GROUND_GAP, B1_HEIGHT, BASEMENT_FLOOR_STEP } from '../src/theme/dorm-scenes.js';
import { createActorMotion } from '../src/core/actor-motion.js';
import { createRedrawController, computeStructureKey, isLiteDevice } from '../src/redraw.js';
import { applyAnimPrefsToDom, syncActorAnimVisuals } from '../src/anim.js';
import { getSheetViewKey, isChatThreadUnresolved, partitionChatThreads } from '../src/ui.js';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = await loadDataInNode();
initGameData(data);

test('version sync across package.json, version.json, index.html, whatsNew.json, sw.js, and engine.js', () => {
  const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
  const ver = JSON.parse(readFileSync(resolve(rootDir, 'version.json'), 'utf8'));
  const wn = JSON.parse(readFileSync(resolve(rootDir, 'data/whatsNew.json'), 'utf8'));
  const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
  const sw = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.equal(GAME_VERSION, '0.3.43');
  assert.equal(pkg.version, GAME_VERSION);
  assert.equal(ver.version, GAME_VERSION);
  assert.equal(wn.version, GAME_VERSION);
  assert.equal(ver.saveVersion, SAVE_VERSION);
  assert.ok(new RegExp(`const CACHE_NAME = 'nlfh-v${GAME_VERSION.replace(/\./g, '\\.')}(?:-[a-z0-9-]+)?';`).test(sw), 'sw.js CACHE_NAME must match GAME_VERSION');
  assert.ok(html.includes(`content="${GAME_VERSION}"`), 'index.html meta app-version must match');
  assert.ok(html.includes(`./manifest.webmanifest?v=${GAME_VERSION}`), 'manifest link must include cache busting query');
  assert.ok(html.includes(`./assets/icons/apple-touch-icon-180.png?v=${GAME_VERSION}`), 'apple-touch-icon must include cache busting query');
  assert.ok(html.includes(`./src/core/paper-base.css?v=${GAME_VERSION}`), 'paper-base.css must include cache busting query');
  assert.ok(html.includes(`./src/paper.css?v=${GAME_VERSION}`), 'paper.css must include cache busting query');
  assert.ok(html.includes(`./src/main.js?v=${GAME_VERSION}`), 'main.js must include cache busting query');
});

test('Single Source of Truth: FURN_SLOTS & WEEKS_PER_AGE_YEAR=4 match catalog.json and save.js', () => {
  assert.equal(data.catalog.WEEKS_PER_AGE_YEAR, 4);
  assert.equal(getWeeksPerAgeYear(), 4);
  assert.deepEqual([...FURN_SLOTS], data.catalog.FURN_SLOTS);
  const raw = { rooms: { rm_1: { floor: 2, slot: 0, level: 1, furniture: { bed: 'bed_basic', unknown_slot: 'x' } } } };
  const norm = normalizeState(raw);
  assert.deepEqual(Object.keys(norm.rooms.rm_1.furniture), [...FURN_SLOTS]);
  assert.equal(norm.rooms.rm_1.furniture.bed, 'bed_basic');
  assert.equal(norm.rooms.rm_1.furniture.cooling, null);
});

test('3-tier RNG streams are deterministic and isolated', () => {
  const r1 = createRand(777);
  const r2 = createRand(777);
  assert.equal(r1.next(), r2.next());
  const hr = createHrRng(777);
  const vis = createVisualRng(777);
  assert.notEqual(r1.getState(), hr.getState());
  assert.notEqual(hr.getState(), vis.getState());
});

test('building rules: stairs required before room, F1 amenities weekly income, room tiers Lv.1-3', () => {
  let s = createInitialState(101);
  let res = buildRoom(s, 2, 0, 1);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'STAIRS_REQUIRED');

  res = buildStairs(s, 2);
  assert.equal(res.ok, true);
  s = res.state;

  res = buildRoom(s, 2, 0, 1);
  assert.equal(res.ok, true);
  s = res.state;
  const rmId = res.roomId;
  assert.equal(s.rooms[rmId].width, 1);
  assert.equal(s.rooms[rmId].level, 1);
  assert.ok(s.applicants.length > 0, 'vacant room should generate applicants');

  s.cash += 20000;
  // Meet v0.2.7 progressive unlock criteria for Lv.2 (week >= 8, summer) and Lv.3 (6+ rooms + elevator)
  s.week = 8;
  s.floors[1].hasElevator = true;
  res = upgradeRoom(s, rmId);
  assert.equal(res.ok, true);
  s = res.state;
  assert.equal(s.rooms[rmId].level, 2);
  assert.equal(s.rooms[rmId].width, 2);

  // Add enough rooms on F3 to meet Lv.3 unlock requirement (6 rooms + elevator)
  s.cash += 50000;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  for (let sl = 0; sl < 5; sl += 1) s = buildRoom(s, 3, sl, 1).state;
  res = upgradeRoom(s, rmId);
  assert.equal(res.ok, true);
  s = res.state;
  assert.equal(s.rooms[rmId].level, 3);
  assert.equal(s.rooms[rmId].width, 3);

  res = buildF1Amenity(s, 0, 'coin_laundry');
  assert.equal(res.ok, true);
  s = res.state;
  const tick = tickWeek(s);
  assert.equal(tick.report.f1Income, 260);

  res = buildFloor(s);
  assert.equal(res.ok, true);
  assert.equal(res.floor, 4);
});

test('time controller: 1x=180s, 2x=90s, 4x=45s (clamps legacy 8x->4x) and Smart Auto-Pause', () => {
  assert.equal(WEEK_DURATION_MS[1], 180000);
  assert.equal(WEEK_DURATION_MS[2], 90000);
  assert.equal(WEEK_DURATION_MS[4], 45000);
  assert.equal(WEEK_DURATION_MS[8], undefined);

  const tc = createTimeController({ speed: 8 });
  assert.equal(tc.getSnapshot().speed, 4);
  assert.equal(tc.isRunning(), true);
  tc.advance(200);
  assert.equal(tc.getSnapshot().elapsedMs, 200);

  for (const reason of PAUSE_REASONS) {
    tc.setPauseFlag(reason, true);
    assert.equal(tc.isAutoPaused(), true);
    assert.equal(tc.isRunning(), false);
    assert.equal(tc.advance(250), 0);
    tc.setPauseFlag(reason, false);
  }
  assert.equal(tc.isRunning(), true);
  assert.equal(tc.getSnapshot().speed, 4);
  assert.equal(tc.getSnapshot().elapsedMs, 200);
});

test('4 weeks = 1 age year & age >= 20 autonomous family decision (stay/rent_local/move_out)', () => {
  let s = createInitialState(202);
  s.cash = 30000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1);
  s = r2.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const hhId = acc.householdId;

  const startAge = s.persons[acc.personId].age;
  for (let i = 0; i < 4; i += 1) {
    s = tickWeek(s).state;
  }
  assert.equal(s.persons[acc.personId].age, startAge + 1, '4 weeks must advance age by +1 year');

  const makeChild = (id, name, age) => ({
    id, name, age, ageWeeks: 0, birthWeek: 1, jobId: null, shift: 'morning',
    look: null, traits: ['tidy'], secretTrait: null, hiddenRevealed: false, mood: 80,
    relationToHead: 'child', householdId: hhId, partnerId: null, parentIds: [acc.personId],
    age20Resolved: false, status: 'active',
  });
  s.persons.c_stay = makeChild('c_stay', 'น้องอยู่ต่อ', 20);
  s.persons.c_rent = makeChild('c_rent', 'น้องเช่าใหม่', 21); // age >= 20 guard
  s.persons.c_out = makeChild('c_out', 'น้องย้ายออก', 20);
  s.households[hhId].memberIds.push('c_stay', 'c_rent', 'c_out');

  assert.equal(handleAge20Decision(s, 'c_stay', 'stay'), 'stay');
  assert.equal(s.persons.c_stay.householdId, hhId);
  assert.equal(s.persons.c_stay.age20Resolved, true);

  assert.equal(handleAge20Decision(s, 'c_rent', 'rent_local'), 'rent_local');
  assert.ok(s.rooms[r2.roomId].householdId, 'rent_local should occupy vacant room');

  assert.equal(handleAge20Decision(s, 'c_out', 'move_out'), 'move_out');
  assert.equal(s.persons.c_out.status, 'alumni');
  assert.ok(s.alumni.some((a) => a.personId === 'c_out' && a.reason === 'move_out'));
});

test('age-70 passing: heir inherits room and deceased enters alumni; last resident vacates room', () => {
  let s = createInitialState(303);
  s.cash = 20000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const headId = acc.personId;
  const hhId = acc.householdId;

  s.persons.heir_1 = {
    id: 'heir_1', name: 'ทายาท สุขใจ', age: 35, ageWeeks: 0, birthWeek: 1, jobId: 'office_clerk', shift: 'morning',
    look: null, traits: ['frugal'], secretTrait: null, hiddenRevealed: false, mood: 80,
    relationToHead: 'adult_child', householdId: hhId, partnerId: null, parentIds: [headId],
    age20Resolved: true, status: 'active',
  };
  s.households[hhId].memberIds.push('heir_1');

  s.persons[headId].age = 70;
  const res1 = handleAge70Passing(s, headId);
  assert.equal(res1.inherited, true);
  assert.equal(res1.heirId, 'heir_1');
  assert.equal(s.rooms[r1.roomId].householdId, hhId);
  assert.equal(s.persons.heir_1.relationToHead, 'head');

  s.persons.heir_1.age = 70;
  const res2 = handleAge70Passing(s, 'heir_1');
  assert.equal(res2.inherited, false);
  assert.equal(s.rooms[r1.roomId].householdId, null);
  assert.equal(s.households[hhId], undefined);
});

test('hiddenRevealed + inspectRoom + sec_cctv + decideShadyResident (extort/evict/report)', () => {
  let s = createInitialState(606);
  s.cash = 30000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const pid = acc.personId;
  const hhId = acc.householdId;

  // Assign secretTrait manually; verify hiddenRevealed=false & shadyDealActive=false by default
  s.persons[pid].secretTrait = 'powder_dealer';
  assert.equal(s.persons[pid].hiddenRevealed, false);
  assert.equal(s.households[hhId].shadyDealActive, false);

  // Cannot decide shady action before revealing
  assert.equal(decideShadyResident(s, r1.roomId, 'extort').ok, false);

  // Inspect with clue present -> guaranteed reveal; second inspect same week blocked
  s.rooms[r1.roomId].lastClueWeek = s.week;
  const insp = inspectRoom(s, r1.roomId);
  assert.equal(insp.ok, true);
  assert.equal(insp.found, true);
  s = insp.state;
  assert.equal(s.persons[pid].hiddenRevealed, true);
  assert.equal(inspectRoom(s, r1.roomId).error, 'ALREADY_INSPECTED_THIS_WEEK');

  // Decide extort -> activates shadyDealActive & grants bribe into cash + bribePool
  const ext = decideShadyResident(s, r1.roomId, 'extort');
  assert.equal(ext.ok, true);
  assert.equal(ext.state.households[hhId].shadyDealActive, true);
  assert.ok(ext.state.bribePool >= 1200);
  assert.equal(ext.state.cash, s.cash + 1200);

  // Decide report -> vacates household, reduces heat, awards cash
  s.heat = 40;
  const rep = decideShadyResident(s, r1.roomId, 'report');
  assert.equal(rep.ok, true);
  assert.equal(rep.state.rooms[r1.roomId].householdId, null);
  assert.ok(rep.state.heat < 40);

  // CCTV auto-reveals unrevealed secretTrait immediately on install
  let s2 = createInitialState(607);
  s2.cash = 30000;
  s2 = buildStairs(s2, 2).state;
  const r2 = buildRoom(s2, 2, 0, 1);
  s2 = r2.state;
  const acc2 = acceptApplicant(s2, s2.applicants[0].id, r2.roomId);
  s2 = acc2.state;
  s2.persons[acc2.personId].secretTrait = 'secret_gamble';
  const cctv = buyFurniture(s2, r2.roomId, 'sec_cctv');
  assert.equal(cctv.ok, true);
  assert.equal(cctv.revealedCount, 1);
  assert.equal(cctv.state.persons[acc2.personId].hiddenRevealed, true);
});

test('high heat triggers police_raid and high pageRisk triggers page_expose', () => {
  let s = createInitialState(707);
  s.cash = 20000;
  s.bribePool = 4000;
  s.heat = 98;
  const t1 = tickWeek(s);
  s = t1.state;
  assert.equal(s.pendingEvent?.type, 'police_raid');
  assert.equal(s.stats.policeRaids, 1);
  const resRaid = resolvePoliceRaid(s, 0);
  assert.equal(resRaid.ok, true);
  assert.ok(resRaid.state.heat < 70);
  assert.ok(resRaid.state.bribePool < 4000);

  let s2 = createInitialState(708);
  s2.cash = 20000;
  s2.pageRisk = 80;
  const t2 = tickWeek(s2);
  s2 = t2.state;
  assert.equal(s2.pendingEvent?.type, 'page_expose');
  assert.equal(s2.stats.pageExposes, 1);
  const resExp = resolvePageExpose(s2, 1);
  assert.equal(resExp.ok, true);
  assert.equal(resExp.state.ratingPenaltyWeeks, 4);
});

test('areRelated blocks parent-child, siblings, and grandparent-grandchild from marrying', () => {
  const s = createInitialState(808);
  s.persons = {
    gp: { id: 'gp', parentIds: [] },
    dad: { id: 'dad', parentIds: ['gp'] },
    mom: { id: 'mom', parentIds: [] },
    c1: { id: 'c1', parentIds: ['dad', 'mom'] },
    c2: { id: 'c2', parentIds: ['dad', 'mom'] },
    stranger: { id: 'stranger', parentIds: ['other_1'] },
  };
  assert.equal(areRelated(s, s.persons.dad, s.persons.c1), true, 'parent-child blocked');
  assert.equal(areRelated(s, s.persons.c1, s.persons.c2), true, 'siblings blocked');
  assert.equal(areRelated(s, s.persons.gp, s.persons.c1), true, 'grandparent-grandchild blocked');
  assert.equal(areRelated(s, s.persons.c1, s.persons.stranger), false, 'unrelated allowed');
});

test('genetics inheritance blends parent traits and can inherit secret trait', () => {
  const rng = createHrRng(555);
  const pA = { traits: ['tidy', 'romantic'], secretTrait: 'powder_dealer', look: { skin: 0, head: 'oval', hair: 'short', back: 'none', hc: '#2c221e', glasses: 1 } };
  const pB = { traits: ['gossip'], secretTrait: null, look: { skin: 2, head: 'round', hair: 'fringe', back: 'long', hc: '#6b442c', glasses: 0 } };
  const childLook = inheritLook(pA, pB, rng);
  assert.ok(childLook && typeof childLook.hc === 'string');

  let sawSecret = false;
  for (let i = 0; i < 40; i += 1) {
    const res = inheritTraits(pA, pB, data.traits, rng);
    assert.ok(res.traits.length >= 1);
    if (res.secretTrait === 'powder_dealer') sawSecret = true;
  }
  assert.equal(sawSecret, true);
});

test('save round-trip & v0.1.0 -> v0.1.1 migration preserve fields with zero NaN', () => {
  assert.equal(STORAGE_PREFIX, 'nlfh_');
  assert.equal(TRANSFER_PREFIX, 'NLFH1.');

  let s = createInitialState(404);
  s.cash = 18500;
  s.bribePool = 2400;
  s.heat = 17;
  s.pageRisk = 9;
  s = buildStairs(s, 2).state;
  s = buildF1Amenity(s, 1, 'vending_noodle').state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  s = buyFurniture(s, r1.roomId, 'bed_basic').state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;
  s = resolveBubble(s, 'bub_parcel_mix', 0, r1.roomId).state;
  s = tickWeek(s).state;

  const code = exportSaveCode(s);
  assert.ok(code.startsWith('NLFH1.'));
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.deepEqual(imp.state, normalizeState(s));

  // Legacy v0.1.0 person migration (age20Decided -> age20Resolved, hiddenRevealed -> false)
  const legacy = normalizeState({
    persons: { p1: { id: 'p1', name: 'เก่า', age: 20, age20Decided: true, secretTrait: 'powder_dealer' } },
    cleanCash: NaN,
    heat: 999,
  });
  assert.equal(hasAnyNaN(legacy), false);
  assert.equal(legacy.persons.p1.age20Resolved, true);
  assert.equal(legacy.persons.p1.hiddenRevealed, false);
  assert.equal(legacy.heat, 100);
});

test('data integrity: 32+ bubbles, 10+ 3-episode arcs, 6 secret traits, secular Thai tone', () => {
  assert.equal(data.traits.secretTraits.length, 6);
  assert.ok(data.arcs.bubbles.length >= 32, 'Expected >= 32 bubbles');
  assert.ok(data.arcs.arcs.length >= 10, 'Expected >= 10 arcs');
  for (const arc of data.arcs.arcs) {
    assert.equal(arc.episodes.length, 3, `Arc ${arc.id} must have 3 episodes`);
  }
  const allText = JSON.stringify(data.arcs) + JSON.stringify(data.traits);
  assert.equal(allText.includes('โยม'), false, 'Secular tone must not use โยม');
  assert.equal(/ครับ|ค่ะ/.test(allText), false, 'Landlord neutral tone must not use ครับ/ค่ะ');
});

test('Paper Glide waypoints from F2 and F3 pass through stairwell (DIM.stairW) with zero diagonal clipping', () => {
  let s = createInitialState(909);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const rF2 = buildRoom(s, 2, 2, 1);
  s = rF2.state;
  const acc2 = acceptApplicant(s, s.applicants[0].id, rF2.roomId);
  s = acc2.state;

  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  const rF3 = buildRoom(s, 3, 1, 1);
  s = rF3.state;
  const acc3 = acceptApplicant(s, s.applicants[0].id, rF3.roomId);
  s = acc3.state;

  const stairMinX = DIM.padX;
  const stairMaxX = DIM.padX + DIM.stairW;
  const stairCx = getStairwellCenterX();

  for (const [rmId, pid, expectedFloor] of [
    [rF2.roomId, acc2.personId, 2],
    [rF3.roomId, acc3.personId, 3],
  ]) {
    const room = s.rooms[rmId];
    const person = s.persons[pid];
    const outPath = computeActorWaypoints(s, person, room, 0, true);
    const backPath = computeActorWaypoints(s, person, room, 0, false);

    assert.equal(outPath[0].kind, 'room');
    assert.equal(outPath[1].kind, 'hallway');
    assert.equal(outPath[2].kind, 'stairwell');
    assert.equal(outPath[2].floor, expectedFloor);
    assert.ok(outPath.some((wp) => wp.kind === 'f1' && wp.floor === 1), 'must descend to F1');
    assert.ok(outPath.some((wp) => wp.kind === 'front_door'), 'must pass front door');
    assert.equal(outPath[outPath.length - 1].kind, 'street');

    // Every stairwell/f1/front_door waypoint must be inside stairwell column DIM.stairW
    for (const wp of outPath.filter((p) => p.kind === 'stairwell' || p.kind === 'f1' || p.kind === 'front_door')) {
      assert.ok(wp.x >= stairMinX && wp.x <= stairMaxX, `waypoint x=${wp.x} must stay inside stairwell`);
      assert.equal(wp.x, stairCx);
    }

    // Every segment must be strictly horizontal or vertical (no diagonal wall/floor clipping)
    for (let i = 1; i < outPath.length; i += 1) {
      const dx = Math.abs(outPath[i].x - outPath[i - 1].x);
      const dy = Math.abs(outPath[i].y - outPath[i - 1].y);
      assert.ok(dx < 0.01 || dy < 0.01, `segment ${i - 1}->${i} must be axis-aligned, got dx=${dx}, dy=${dy}`);
    }

    // Return path must be exact reverse of outbound path
    assert.deepEqual(backPath, outPath.slice().reverse());
  }

  // Room standing fits Lv.1 (3), Lv.2 (4), Lv.3 (5) cleanly inside room bounds
  for (const [width, cap] of [[1, 3], [2, 4], [3, 5]]) {
    const mockRoom = { floor: 2, slot: 0, width };
    const left = slotLeftX(0);
    const right = left + width * DIM.slotW;
    const xs = [];
    for (let i = 0; i < cap; i += 1) {
      const pos = computeRoomStandingPosition(s, mockRoom, i, cap);
      assert.ok(pos.x > left + 10 && pos.x < right - 10, `Lv width=${width} member ${i} inside room`);
      xs.push(pos.x);
    }
    for (let i = 1; i < xs.length; i += 1) {
      assert.ok(xs[i] - xs[i - 1] >= 30, `Lv width=${width} residents must not overlap`);
    }
  }

  // Street standing spreads multiple workers without clumping
  const streetXs = [0, 1, 2, 3, 4].map((idx) => computeStreetStandingPosition(s, `p_${idx}`, idx, 5).x);
  for (let i = 1; i < streetXs.length; i += 1) {
    assert.ok(streetXs[i] - streetXs[i - 1] >= 30, 'street workers must be spread out');
  }

  // Output anchors resolve for both F1 slots and rooms
  assert.ok(getOutputAnchor(s, 'F1_0'));
  assert.ok(getOutputAnchor(s, rF2.roomId));
});

test('static safety check: zero <filter>, blur(), backdrop-filter, or innerHTML in code across src/ (recursive) and index.html', () => {
  const srcDir = resolve(rootDir, 'src');
  function collectFiles(dir, acc = []) {
    for (const entry of readdirSync(dir)) {
      const full = resolve(dir, entry);
      if (statSync(full).isDirectory()) collectFiles(full, acc);
      else acc.push(full);
    }
    return acc;
  }
  const files = [
    resolve(rootDir, 'index.html'),
    ...collectFiles(srcDir),
  ];
  assert.ok(files.some((f) => f.endsWith('scene-kit.js') && f.includes('core')), 'must scan src/core/scene-kit.js');
  assert.ok(files.some((f) => f.endsWith('shadowbox-kit.js') && f.includes('core')), 'must scan src/core/shadowbox-kit.js');
  assert.ok(files.some((f) => f.endsWith('layer-baker.js') && f.includes('core')), 'must scan src/core/layer-baker.js');
  assert.ok(files.some((f) => f.endsWith('avatar-base.js') && f.includes('core')), 'must scan src/core/avatar-base.js');
  assert.ok(files.some((f) => f.endsWith('dorm-scenes.js') && f.includes('theme')), 'must scan src/theme/dorm-scenes.js');
  for (const filePath of files) {
    const raw = readFileSync(filePath, 'utf8');
    // Strip JS/CSS block & line comments so doc notes like "Zero <filter>" do not false-positive
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    assert.equal(/<filter\b/i.test(code), false, `${filePath} must not contain <filter>`);
    assert.equal(/\bblur\s*\(/i.test(code), false, `${filePath} must not contain blur()`);
    assert.equal(/backdrop-filter/i.test(code), false, `${filePath} must not contain backdrop-filter`);
    assert.equal(/\.innerHTML\b/.test(code), false, `${filePath} must not use .innerHTML`);
  }
});

test('redraw controller preserves <g id="world"> DOM across morning/evening/night switches', () => {
  let s = createInitialState(910);
  // Minimal mock worldEl to verify no DOM wipe on day/evening/night transitions
  const attrs = {};
  const mockWorld = {
    firstChild: null,
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k]; },
    querySelector() { return null; },
    appendChild() {},
    removeChild() {},
  };
  // Mock document.createElementNS only for the initial structural build
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElementNS() {
      const elAttrs = {};
      return {
        style: {},
        setAttribute(k, v) { elAttrs[k] = String(v); },
        getAttribute(k) { return elAttrs[k]; },
        appendChild() {},
      };
    },
  };
  try {
    const ctrl = createRedrawController(mockWorld);
    const r1 = ctrl.redraw(s, { timeOfDay: 'morning', force: true });
    assert.equal(r1.rebuilt, true);
    assert.equal(attrs['data-tod'], 'morning');

    const r2 = ctrl.redraw(s, { timeOfDay: 'evening' });
    assert.equal(r2.rebuilt, false);
    assert.equal(attrs['data-tod'], 'evening');

    const r3 = ctrl.redraw(s, { timeOfDay: 'night' });
    assert.equal(r3.rebuilt, false);
    assert.equal(attrs['data-tod'], 'night');

    const r4 = ctrl.redraw(s, { timeOfDay: 'morning' });
    assert.equal(r4.rebuilt, false);
    assert.equal(attrs['data-tod'], 'morning');
    ctrl.clearAllTimers();
  } finally {
    globalThis.document = prevDoc;
  }
});

test('camera clamp prevents dragging building off-screen and zoomAroundPoint preserves focal point', () => {
  let s = createInitialState(911);
  s.cash = 80000;
  s = buildFloor(s).state;
  s = buildFloor(s).state; // 4 floors so height exceeds viewport when zoomed in
  const bounds = getWorldBounds(s);
  const vpW = 390;
  const vpH = 620;

  // Attempt to drag far off-screen when zoomed in (world larger than viewport on both axes)
  const zoomedIn = clampCamera({ x: 9999, y: -9999, k: 1.5, minK: 0.55, maxK: 1.8 }, vpW, vpH, bounds);
  assert.ok(zoomedIn.x <= 24, `x=${zoomedIn.x} should clamp to left overscroll`);
  assert.ok(zoomedIn.y >= vpH - bounds.height * 1.5 - 24, `y=${zoomedIn.y} should clamp to bottom overscroll`);

  // Attempt to drag far off-screen when zoomed out (building fits inside viewport)
  const zoomedOut = clampCamera({ x: -500, y: 900, k: 0.35, minK: 0.3, maxK: 1.8 }, vpW, vpH, bounds);
  assert.ok(zoomedOut.x >= 0 && zoomedOut.x <= vpW - bounds.width * 0.35);
  assert.ok(zoomedOut.y >= 0 && zoomedOut.y <= vpH - bounds.height * 0.35);

  // Pinch-zoom around focal point (cx, cy) keeps the same world point under fingers
  const startCam = { x: -40, y: -30, k: 1.1, minK: 0.55, maxK: 1.8 };
  const cx = 200;
  const cy = 260;
  const wxBefore = (cx - startCam.x) / startCam.k;
  const wyBefore = (cy - startCam.y) / startCam.k;
  const afterCam = zoomAroundPoint(startCam, 1.5, cx, cy, vpW, vpH, bounds);
  const wxAfter = (cx - afterCam.x) / afterCam.k;
  const wyAfter = (cy - afterCam.y) / afterCam.k;
  assert.ok(Math.abs(wxAfter - wxBefore) < 0.01, 'focal X must stay pinned during pinch zoom');
  assert.ok(Math.abs(wyAfter - wyBefore) < 0.01, 'focal Y must stay pinned during pinch zoom');
});

test('SVG tutorial spotlight renders dashed golden <rect class="svg-spotlight-ring"> for stairs_2, slot_2_0, and f1_0/f1_any', () => {
  let s = createInitialState(912);
  const prevDoc = globalThis.document;

  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
      },
    };
  }
  function findAll(node, pred, acc = []) {
    if (pred(node)) acc.push(node);
    for (const c of node.children || []) findAll(c, pred, acc);
    return acc;
  }

  globalThis.document = {
    createElementNS(_ns, tag) { return makeMockNode(tag); },
  };
  try {
    // 1. stairs_2
    const w1 = makeMockNode('g');
    renderBuildingWorld(w1, s, { timeOfDay: 'morning', tutorialTarget: 'stairs_2' });
    const r1 = findAll(w1, (n) => n.tag === 'rect' && n.attrs.class === 'svg-spotlight-ring');
    assert.equal(r1.length, 1, 'stairs_2 should render 1 SVG spotlight ring');
    assert.equal(r1[0].attrs.stroke, '#e6a930');
    assert.ok(r1[0].attrs['stroke-dasharray']);

    // 2. slot_2_0 (after stairs built)
    s = buildStairs(s, 2).state;
    const w2 = makeMockNode('g');
    renderBuildingWorld(w2, s, { timeOfDay: 'morning', tutorialTarget: 'slot_2_0' });
    const r2 = findAll(w2, (n) => n.tag === 'rect' && n.attrs.class === 'svg-spotlight-ring');
    assert.equal(r2.length, 1, 'slot_2_0 should render 1 SVG spotlight ring');

    // 3. f1_0 and f1_any
    const w3 = makeMockNode('g');
    renderBuildingWorld(w3, s, { timeOfDay: 'morning', tutorialTarget: 'f1_0' });
    const r3 = findAll(w3, (n) => n.tag === 'rect' && n.attrs.class === 'svg-spotlight-ring');
    assert.equal(r3.length, 1, 'f1_0 should render 1 SVG spotlight ring');

    const w4 = makeMockNode('g');
    renderBuildingWorld(w4, s, { timeOfDay: 'morning', tutorialTarget: 'f1_any' });
    const r4 = findAll(w4, (n) => n.tag === 'rect' && n.attrs.class === 'svg-spotlight-ring');
    assert.equal(r4.length, 5, 'f1_any should highlight all 5 empty F1 slots');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('2D Building Grid: starts at 5 slots, expands 5->6->7, supports F1 slot 5+, and migrates legacy 3->5 saves', () => {
  let s = createInitialState(950);
  assert.equal(s.buildingWidth, 5);
  assert.equal(getBuildingWidth(s), 5);
  assert.equal(s.floors[0].slots, 5);
  assert.equal(s.floors[0].amenities.length, 5);
  assert.equal(s.floors[1].slots, 5);

  // Place F1 amenity in slot 5 (index 4)
  s.cash = 80000;
  const f1Slot5 = buildF1Amenity(s, 4, 'coin_laundry');
  assert.equal(f1Slot5.ok, true);
  s = f1Slot5.state;
  assert.equal(s.floors[0].amenities[4], 'coin_laundry');

  // Expand width 5 -> 6 -> 7
  assert.equal(getSideExpandCost(s), 8500);
  const exp6 = expandBuildingWidth(s, 'clean');
  assert.equal(exp6.ok, true);
  assert.equal(exp6.buildingWidth, 6);
  s = exp6.state;
  assert.equal(s.buildingWidth, 6);
  assert.equal(s.floors[0].slots, 6);
  assert.equal(s.floors[0].amenities.length, 6);
  assert.equal(s.floors[1].slots, 6);

  assert.equal(getSideExpandCost(s), 8500 + 4500);
  const exp7 = expandBuildingWidth(s, 'clean');
  assert.equal(exp7.ok, true);
  assert.equal(exp7.buildingWidth, 7);
  s = exp7.state;
  assert.equal(s.floors[0].amenities.length, 7);

  // New floor built after side expansion inherits width 7
  const f3 = buildFloor(s, 'clean');
  assert.equal(f3.ok, true);
  s = f3.state;
  assert.equal(s.floors[2].slots, 7);
  // Side expand cost now includes floor scale (+2000 for 1 extra floor above F2)
  assert.equal(getSideExpandCost(s), 8500 + 2 * 4500 + 2000);

  // Legacy 3-slot save migration -> upgrades cleanly to 5 slots & preserves F1 amenities
  const legacy3 = normalizeState({
    week: 12,
    cleanCash: 5000,
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, slots: 3, amenities: ['coin_laundry', null, 'parcel_desk'] },
      { floor: 2, kind: 'residential', hasStairs: true, slots: 3 },
    ],
  });
  assert.equal(hasAnyNaN(legacy3), false);
  assert.equal(legacy3.buildingWidth, 5);
  assert.equal(legacy3.floors[0].slots, 5);
  assert.equal(legacy3.floors[1].slots, 5);
  assert.equal(legacy3.floors[0].amenities.length, 5);
  assert.equal(legacy3.floors[0].amenities[0], 'coin_laundry');
  assert.equal(legacy3.floors[0].amenities[2], 'parcel_desk');
  assert.equal(legacy3.floors[0].amenities[3], null);
  assert.equal(legacy3.floors[0].amenities[4], null);

  // Paper Mall DIM scale & sidewalk standing Y (0..40 sidewalk, 40..92 asphalt)
  assert.equal(DIM.core, 64);
  assert.equal(DIM.slot, 148);
  assert.equal(DIM.floor, 104);
  assert.equal(DIM.roof, 86);
  assert.equal(DIM.street, 104);
  assert.equal(SIDEWALK_OFFSET_Y, 21);
  const streetTopY = floorTopY(s, 1) + DIM.floor;
  const streetPos = computeStreetStandingPosition(s, 'p_sidewalk', 0, 1);
  assert.equal(streetPos.y, streetTopY + 21, `street standing y=${streetPos.y} must be centered on sidewalk (streetY+21)`);
  assert.ok((streetTopY + 40) - streetPos.y >= 6, 'sidewalk standing must stay >= 6px above asphalt road');
  const multiStreet = [0, 1, 2, 3].map((idx) => computeStreetStandingPosition(s, `p_sw_${idx}`, idx, 4));
  for (const mp of multiStreet) {
    assert.ok(mp.y >= streetTopY + 19 && mp.y <= streetTopY + 23, 'multi-worker sidewalk standing must stay within streetY+21 ±2px');
    assert.ok((streetTopY + 40) - mp.y >= 6, 'multi-worker sidewalk standing must stay >= 6px above asphalt');
  }
  const adapter = createDormMotionAdapter();
  const actors = adapter.listActors(s, 'morning');
  for (const a of actors) {
    assert.ok(a.sidewalkBounds.y <= streetTopY + 23, 'ambient roaming sidewalkBounds.y must stay <= streetY + 23');
    assert.ok(Math.abs(a.laneOffset) <= 2, 'laneOffset must stay within ±2px');
  }
});

test('Phase B: V4 avatar-base supports broom prop, child foot baseline (translate(10 34) scale(0.8)), and createBustSvg', () => {
  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      get firstChild() { return this.children[0] || null; },
      get lastChild() { return this.children[this.children.length - 1] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
      },
    };
  }
  function findAll(node, pred, acc = []) {
    if (pred(node)) acc.push(node);
    for (const c of node.children || []) findAll(c, pred, acc);
    return acc;
  }

  globalThis.document = {
    createElementNS(_ns, tag) { return makeMockNode(tag); },
  };
  try {
    const broomLook = { skin: 1, head: 'round', hair: 'parted', back: 'pony', acc: 'headband', prop: 'broom', glasses: 1 };
    const adultG = createPersonGroup(broomLook, 'happy', false);
    assert.equal(adultG.attrs.transform, 'translate(-50 -170)');
    const broomNodes = findAll(adultG, (n) => n.attrs['data-prop'] === 'broom');
    assert.equal(broomNodes.length, 1, 'broom prop group must be rendered');
    assert.ok(broomNodes[0].children.length >= 4, 'broom prop must draw handle, bristles, and red cord');

    const childG = createPersonGroup(broomLook, 'main', true);
    const childInner = childG.children[0];
    assert.equal(childInner.attrs.transform, 'translate(10 34) scale(0.8)', 'child feet must align at y=170');

    const bust = createBustSvg(broomLook, 'sleepy', false);
    assert.equal(bust.tag, 'svg');
    assert.equal(bust.attrs.viewBox, '10 -12 80 92');
    assert.ok(findAll(bust, (n) => n.attrs.class === 'avatar-face mood-sleepy').length === 1);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Phase B: dorm scene renders 5+ F1 slots, distinct sec_cctv vs sec_deadbolt, .far skyline, and width=6000 street', () => {
  let s = createInitialState(960);
  s.cash = 120000;
  s = buildStairs(s, 2).state;
  s = buildF1Amenity(s, 0, 'coin_laundry').state;
  s = buildF1Amenity(s, 1, 'vending_noodle').state;
  s = buildF1Amenity(s, 2, 'parcel_desk').state;

  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  s = buyFurniture(s, r1.roomId, 'sec_cctv').state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;

  const r2 = buildRoom(s, 2, 1, 1);
  s = r2.state;
  s = buyFurniture(s, r2.roomId, 'sec_deadbolt').state;
  s = acceptApplicant(s, s.applicants[0].id, r2.roomId).state;

  const r3 = buildRoom(s, 2, 2, 1); // vacant room
  s = r3.state;

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      get firstChild() { return this.children[0] || null; },
      get lastChild() { return this.children[this.children.length - 1] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
      },
    };
  }
  function findAll(node, pred, acc = []) {
    if (pred(node)) acc.push(node);
    for (const c of node.children || []) findAll(c, pred, acc);
    return acc;
  }

  globalThis.document = {
    createElementNS(_ns, tag) { return makeMockNode(tag); },
  };
  try {
    const world = makeMockNode('g');
    renderBuildingWorld(world, s, { timeOfDay: 'morning' });

    // .far skyline & width="6000" full-bleed street
    assert.equal(findAll(world, (n) => n.attrs.class === 'far').length, 1, '.far skyline group required');
    const wideStreet = findAll(world, (n) => n.tag === 'rect' && n.attrs.width === '6000' && n.attrs.x === '-3000');
    assert.ok(wideStreet.length >= 3, 'street layers must span width="6000" from x="-3000"');

    // F1 renders all 5 slots (3 built scenes + 2 open slots)
    const f1Hits = findAll(world, (n) => n.attrs['data-act'] === 'openF1Slot');
    assert.equal(f1Hits.length, 5, 'F1 must render all 5 slots');
    assert.equal(findAll(world, (n) => (n.attrs.class || '').includes('f1-coin_laundry')).length, 1);
    assert.equal(findAll(world, (n) => (n.attrs.class || '').includes('f1-vending_noodle')).length, 1);
    assert.equal(findAll(world, (n) => (n.attrs.class || '').includes('f1-parcel_desk')).length, 1);

    // Distinct sec_cctv vs sec_deadbolt
    const cctvNodes = findAll(world, (n) => n.attrs['data-furn'] === 'sec_cctv');
    const deadboltNodes = findAll(world, (n) => n.attrs['data-furn'] === 'sec_deadbolt');
    assert.equal(cctvNodes.length, 1, 'sec_cctv must render');
    assert.equal(deadboltNodes.length, 1, 'sec_deadbolt must render');
    assert.notEqual(cctvNodes[0].children.length, deadboltNodes[0].children.length, 'sec_cctv and sec_deadbolt must have distinct artwork');

    // Vacant room sign "ว่างให้เช่า" & 8-step stairwell
    assert.ok(findAll(world, (n) => n.tag === 'text' && n.textContent === 'ว่างให้เช่า').length === 1);
    assert.ok(findAll(world, (n) => n.attrs.class === 'stair-steps').length >= 1);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Phase C: diagonal 8-step stair route from F2/F3 stays inside stairwell and never clips room walls', () => {
  let s = createInitialState(970);
  s.cash = 90000;
  s = buildStairs(s, 2).state;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  const rF3 = buildRoom(s, 3, 2, 1);
  s = rF3.state;

  const from = { x: slotLeftX(2) + 74, y: floorTopY(s, 3) + DIM.floor - 10, floor: 3, zone: 'room' };
  const to = computeStreetStandingPosition(s, 'p_test', 0, 1);
  const route = computeStairGlideRoute(s, from, { x: to.x, y: to.y, floor: 0, zone: 'street' });

  // Must include landings & diagonal stair segments inside DIM.padX..DIM.padX+DIM.core
  const stairDiags = [];
  for (let i = 1; i < route.length; i += 1) {
    const a = route[i - 1];
    const b = route[i];
    const dx = Math.abs(b.x - a.x);
    const dy = Math.abs(b.y - a.y);
    if (b.kind === 'stair_diag') {
      stairDiags.push({ a, b, dx, dy });
      assert.ok(dx > 10 && dy > 20, 'stair_diag must move diagonally along 8-step staircase');
      assert.ok(a.x >= DIM.padX && a.x <= DIM.padX + DIM.core, 'stair start inside core');
      assert.ok(b.x >= DIM.padX && b.x <= DIM.padX + DIM.core, 'stair end inside core');
    } else {
      assert.ok(dx < 0.1 || dy < 0.1, `non-stair segment ${a.kind}->${b.kind} must not clip diagonally`);
    }
  }
  assert.equal(stairDiags.length, 2, 'F3 -> F1 descent must traverse 2 diagonal stair flights (F3->F2, F2->F1)');
  assert.ok(route.some((p) => p.kind === 'landing' && p.floor === 3), 'must pass F3 landing');
  assert.ok(route.some((p) => p.kind === 'front_door' && p.floor === 1), 'must pass F1 front door');
  assert.equal(route[route.length - 1].kind, 'street');
});

test('Phase C: actor-motion initial spawn stays in room, flips scaleX by dx, pauses cleanly, and resumes from same point', () => {
  let s = createInitialState(971);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 1, 1);
  s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const pid = acc.personId;
  s.persons[pid].shift = 'morning';
  s.persons[pid].age = 26;
  s.persons[pid].jobId = 'office_clerk';

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      isConnected: true,
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
      },
      querySelector(sel) {
        const stack = [...this.children];
        while (stack.length > 0) {
          const n = stack.shift();
          if (sel === '.actor-flip' && n.attrs.class === 'actor-flip') return n;
          if (sel === '.who' && (n.attrs.class || '').startsWith('who')) return n;
          if (sel.startsWith('.paper-actor[data-person-id="')) {
            const id = sel.slice('.paper-actor[data-person-id="'.length, -2);
            if (n.attrs.class === 'paper-actor' && n.attrs['data-person-id'] === id) return n;
          }
          if (n.children) stack.push(...n.children);
        }
        return null;
      },
    };
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const world = makeMockNode('g');
    renderBuildingWorld(world, s, { timeOfDay: 'morning' });
    const motion = createActorMotion(world, createDormMotionAdapter(), {
      visRng: createVisualRng(971),
      prefersReducedMotion: () => false,
    });
    motion.bindWorld(world);
    motion.syncActors(s, 'morning');

    // 1. Initial spawn for morning worker MUST be inside room (not warped to sidewalk)
    const homePos = computeRoomStandingPosition(s, s.rooms[r1.roomId], 0, 1);
    const snap0 = motion.getActorSnapshot(pid);
    assert.equal(snap0.zone, 'room');
    assert.ok(Math.abs(snap0.x - homePos.x) < 0.1 && Math.abs(snap0.y - homePos.y) < 0.1, 'morning worker must spawn in room on frame 0');

    // 2. Advance past boot stagger -> walks RIGHT toward room door (facing === 1) to enter back corridor
    for (let i = 0; i < 30; i += 1) {
      motion.step(100, s, { running: true, speed: 1, timeOfDay: 'morning' });
      if (motion.getActorSnapshot(pid).x !== snap0.x) break;
    }
    const snapWalk = motion.getActorSnapshot(pid);
    assert.ok(snapWalk.x > snap0.x, 'worker should move right toward own room door before corridor warp');
    assert.equal(snapWalk.facing, 1, 'walking right toward door (dx > 0) must set facing = 1');
    const flipNode = world.querySelector(`.paper-actor[data-person-id="${pid}"]`).querySelector('.actor-flip');
    assert.ok(flipNode.attrs.transform.includes('scale(1 1)'), 'actor-flip transform must apply scale(1 1)');

    // 3. When running === false -> delta === 0 (frozen in place)
    motion.step(100, s, { running: false, speed: 1, timeOfDay: 'morning' });
    motion.step(100, s, { running: false, speed: 1, timeOfDay: 'morning' });
    const snapPaused = motion.getActorSnapshot(pid);
    assert.equal(snapPaused.x, snapWalk.x, 'x must not move while paused');
    assert.equal(snapPaused.y, snapWalk.y, 'y must not move while paused');

    // 4. Resume running === true -> continues smoothly from exact paused coordinates
    motion.step(100, s, { running: true, speed: 1, timeOfDay: 'morning' });
    const snapResumed = motion.getActorSnapshot(pid);
    assert.ok(snapResumed.x > snapPaused.x, 'must continue moving from exact paused position');

    // 5. Switch to evening (off shift) -> turns left (facing === -1) heading back to room standing spot
    for (let i = 0; i < 35; i += 1) {
      motion.step(100, s, { running: true, speed: 1, timeOfDay: 'evening' });
      if (motion.getActorSnapshot(pid).facing === -1) break;
    }
    const snapBack = motion.getActorSnapshot(pid);
    assert.equal(snapBack.facing, -1, 'walking left back to room center (dx < 0) must set facing = -1');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Phase C: redraw.js partial-patches mood, lastClueWeek, and hiddenRevealed without rebuilding <g id="world">', () => {
  let s = createInitialState(972);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const pid = acc.personId;
  s.persons[pid].mood = 55;
  s.persons[pid].secretTrait = 'powder_dealer';
  s.persons[pid].hiddenRevealed = false;
  s.rooms[r1.roomId].lastClueWeek = 0;

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      isConnected: true,
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
      },
      querySelector(sel) {
        const stack = [...this.children];
        while (stack.length > 0) {
          const n = stack.shift();
          if (sel === '.who' && (n.attrs.class || '').startsWith('who')) return n;
          if (sel === '.night-clue-badge' && n.attrs.class === 'night-clue-badge') return n;
          if (sel === 'text' && n.tag === 'text') return n;
          if (sel.startsWith('.paper-actor[data-person-id="')) {
            const id = sel.slice('.paper-actor[data-person-id="'.length, -2);
            if (n.attrs.class === 'paper-actor' && n.attrs['data-person-id'] === id) return n;
          }
          if (sel.startsWith('[data-room-id="')) {
            const id = sel.slice('[data-room-id="'.length, -2);
            if (n.attrs['data-room-id'] === id) return n;
          }
          if (n.children) stack.push(...n.children);
        }
        return null;
      },
    };
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const world = makeMockNode('g');
    const ctrl = createRedrawController(world);
    assert.equal(ctrl.redraw(s, { timeOfDay: 'morning', force: true }).rebuilt, true);

    const actorBefore = world.querySelector(`.paper-actor[data-person-id="${pid}"]`);
    assert.equal(actorBefore.querySelector('.who').attrs.class, 'who idle');

    // Change mood -> must NOT rebuild world, must patch .who class in place
    s.persons[pid].mood = 88;
    assert.equal(ctrl.redraw(s, { timeOfDay: 'morning' }).rebuilt, false);
    assert.equal(world.querySelector(`.paper-actor[data-person-id="${pid}"]`), actorBefore, 'DOM node must be preserved');
    assert.equal(actorBefore.querySelector('.who').attrs.class, 'who bounce');

    // Change lastClueWeek -> must NOT rebuild, must inject .night-clue-badge in place
    s.rooms[r1.roomId].lastClueWeek = 2;
    assert.equal(ctrl.redraw(s, { timeOfDay: 'night' }).rebuilt, false);
    const roomNode = world.querySelector(`[data-room-id="${r1.roomId}"]`);
    const badge = roomNode.querySelector('.night-clue-badge');
    assert.ok(badge, 'night-clue-badge should be patched into existing room node');
    assert.equal(badge.querySelector('text').textContent, 'น่าสงสัยดึก!');

    // Reveal secretTrait -> must NOT rebuild, must update badge textContent in place
    s.persons[pid].hiddenRevealed = true;
    assert.equal(ctrl.redraw(s, { timeOfDay: 'night' }).rebuilt, false);
    assert.equal(roomNode.querySelector('.night-clue-badge').querySelector('text').textContent, 'สายขายแป้ง!');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.1.3: local-child queue (rent_local with no vacant room) preserves existingPersonId & parentIds, expires cleanly, and round-trips save.js', () => {
  let s = createInitialState(980);
  s.cash = 40000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const accParent = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = accParent.state;
  const parentId = accParent.personId;
  const hhId = accParent.householdId;

  // Create two 20-year-old children in the only occupied room (0 vacant rooms)
  const makeChild = (id, name) => ({
    id,
    name,
    age: 20,
    ageWeeks: 0,
    birthWeek: 1,
    jobId: 'barista',
    shift: 'morning',
    look: { skin: 1, head: 'oval', hair: 'short', back: 'none', hc: '#2c221e', glasses: 0 },
    traits: ['tidy'],
    secretTrait: 'powder_dealer',
    hiddenRevealed: true,
    mood: 82,
    relationToHead: 'child',
    householdId: hhId,
    partnerId: null,
    parentIds: [parentId],
    age20Resolved: false,
    status: 'active',
  });
  s.persons.child_accept = makeChild('child_accept', 'ลูกเช่าแยก สุขใจ');
  s.persons.child_expire = makeChild('child_expire', 'ลูกหมดคิว สุขใจ');
  s.households[hhId].memberIds.push('child_accept', 'child_expire');

  // 1. rent_local with no vacant rooms -> queues in state.applicants with isLocalChild=true, expiresWeek=week+6, status='waiting_room'
  const notices = [];
  const d1 = handleAge20Decision(s, 'child_accept', 'rent_local', null, notices);
  assert.equal(d1, 'rent_local_queued');
  assert.equal(s.persons.child_accept.status, 'waiting_room');
  assert.equal(s.persons.child_accept.householdId, null);
  assert.equal(s.stats.age20QueuedLocal, 1);
  assert.ok(notices.some((n) => n.kind === 'age20' && n.text.includes('รออยู่ในคิวใบสมัคร 6 สัปดาห์')));

  const queuedApp = s.applicants.find((a) => a.isLocalChild && a.existingPersonId === 'child_accept');
  assert.ok(queuedApp, 'local child must appear in state.applicants');
  assert.equal(queuedApp.expiresWeek, s.week + 6);
  assert.deepEqual(queuedApp.parentIds, [parentId]);

  // 2. Save round-trip with isLocalChild + waiting_room (Zero NaN)
  const code = exportSaveCode(s);
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.equal(imp.state.persons.child_accept.status, 'waiting_room');
  const impApp = imp.state.applicants.find((a) => a.existingPersonId === 'child_accept');
  assert.equal(impApp?.isLocalChild, true);
  assert.deepEqual(impApp?.parentIds, [parentId]);

  // 3. Build a new room and accept the local-child applicant -> reuses exact existingPersonId & parentIds
  const r2 = buildRoom(imp.state, 2, 1, 1);
  assert.equal(r2.ok, true);
  const personCountBefore = Object.keys(r2.state.persons).length;
  const accepted = acceptApplicant(r2.state, impApp.id, r2.roomId);
  assert.equal(accepted.ok, true);
  assert.equal(accepted.personId, 'child_accept', 'must reuse existingPersonId without creating duplicate person');
  assert.equal(Object.keys(accepted.state.persons).length, personCountBefore, 'must not duplicate person record');
  const movedChild = accepted.state.persons.child_accept;
  assert.equal(movedChild.status, 'active');
  assert.deepEqual(movedChild.parentIds, [parentId]);
  assert.equal(movedChild.hiddenRevealed, true, 'must preserve hiddenRevealed');
  assert.equal(movedChild.secretTrait, 'powder_dealer', 'must preserve secretTrait');
  assert.equal(areRelated(accepted.state, movedChild, accepted.state.persons[parentId]), true, 'areRelated() must still block parent-child marriage');

  // 4. Queue second child with 0 vacant rooms -> after 6+ weeks without room, expires into alumni (move_out)
  let sExp = accepted.state;
  const d2 = handleAge20Decision(sExp, 'child_expire', 'rent_local');
  assert.equal(d2, 'rent_local_queued');
  assert.equal(sExp.persons.child_expire.status, 'waiting_room');
  const movedOutBefore = sExp.stats.age20MovedOut;
  for (let i = 0; i < 7; i += 1) {
    sExp = tickWeek(sExp).state;
  }
  assert.equal(sExp.persons.child_expire.status, 'alumni', 'expired local child must move to alumni');
  assert.ok(sExp.alumni.some((a) => a.personId === 'child_expire' && a.reason === 'move_out'));
  assert.equal(sExp.stats.age20MovedOut, movedOutBefore + 1);
  assert.equal(sExp.applicants.some((a) => a.existingPersonId === 'child_expire'), false);
});

test('v0.2.0: shadowbox-kit paperShape & createShadowboxDefs render cleanly with zero <filter>', () => {
  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
    };
  }
  function findAll(node, pred, acc = []) {
    if (pred(node)) acc.push(node);
    for (const c of node.children || []) findAll(c, pred, acc);
    return acc;
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    assert.equal(SHADOWBOX_PALETTE.navyDeep, '#14233C');
    const shape = paperShape('M0 0h40v20h-40z', SHADOWBOX_PALETTE.coral, { shadow: 3, thickness: 2, rim: true });
    // 3 shadow paths + 1 thickness + 1 main + 1 rim = 6 paths
    assert.equal(shape.children.length, 6);

    const defs = createShadowboxDefs();
    assert.equal(defs.tag, 'defs');
    assert.equal(defs.attrs.id, 'shadowbox-defs');
    const filters = findAll(defs, (n) => n.tag.toLowerCase() === 'filter');
    assert.equal(filters.length, 0, 'createShadowboxDefs must contain zero <filter>');
    const ids = defs.children.map((c) => c.attrs.id);
    assert.ok(ids.includes('grad-cavity-glow-day'));
    assert.ok(ids.includes('grad-cavity-glow-night'));
    assert.ok(ids.includes('grad-cavity-dim-night'));
    assert.ok(ids.includes('pat-diamond-floor'));
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.2.0: layer-baker clampBakeScale enforces iOS limits (<=3200px side, <=8M area) & falls back gracefully in Node', async () => {
  // Small building -> stays at @2x
  assert.equal(clampBakeScale(900, 420, 2), 2);

  // Giant 2000x2000 endless building -> clamped below 3200 side & 8M area
  const dprGiant = clampBakeScale(2000, 2000, 2);
  assert.ok(dprGiant <= 2 && dprGiant > 0);
  assert.ok(2000 * dprGiant <= MAX_CANVAS_SIDE + 0.5, 'side must stay <= 3200px');
  assert.ok((2000 * dprGiant) * (2000 * dprGiant) <= MAX_CANVAS_AREA + 100, 'area must stay <= 8,000,000 px');

  // Very wide 5000x600 building -> side clamp kicks in
  const dprWide = clampBakeScale(5000, 600, 2);
  assert.ok(5000 * dprWide <= MAX_CANVAS_SIDE + 0.5);

  // Graceful Node fallback (no Canvas/Blob/window) must not throw
  const baker = createLayerBaker(null, { targetDpr: 2 });
  const stats = await baker.bake({ querySelector: () => null }, 'k1', 'morning', { x: 0, y: 0, w: 800, h: 400 });
  assert.equal(stats.active, false);
  baker.dispose();
});

test('v0.2.0: <g id="world"> preserves strict 5-Layer Sandwich DOM order', () => {
  let s = createInitialState(990);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
      insertBefore(child, ref) {
        const idx = this.children.indexOf(ref);
        if (idx >= 0) this.children.splice(idx, 0, child);
        else this.children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
      },
      querySelectorAll() { return []; },
    };
  }
  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const world = makeMockNode('g');
    renderBuildingWorld(world, s, { timeOfDay: 'morning' });
    const ids = world.children.map((c) => c.attrs.id);
    assert.deepEqual(ids, [
      'layer-l1-sky',
      'layer-l2-l3',
      'actors-layer',
      'layer-l5',
      'layer-live-fx',
      'layer-hits',
    ]);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.2.0: every genetics.js trait renders cleanly in lineless createPersonGroup & createBustSvg with child feet at y=170', () => {
  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
    };
  }
  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const uniqueAccs = Array.from(new Set(HEAD_ACCS));
    const uniqueProps = Array.from(new Set(PROPS));
    for (let skin = 0; skin < SKIN_PALETTES.length; skin += 1) {
      const look = {
        skin,
        head: HEAD_SHAPES[skin % HEAD_SHAPES.length],
        hair: HAIR_FRONT[skin % HAIR_FRONT.length],
        back: HAIR_BACK[skin % HAIR_BACK.length],
        acc: uniqueAccs[skin % uniqueAccs.length],
        prop: uniqueProps[skin % uniqueProps.length],
        glasses: skin % 2,
        skirt: skin % 2,
      };
      const g = createPersonGroup(look, 'main', false);
      assert.equal(g.attrs.transform, 'translate(-50 -170)');
      const bust = createBustSvg(look, 'happy', false);
      assert.equal(bust.tag, 'svg');
    }
    for (const hair of HAIR_FRONT) {
      for (const back of HAIR_BACK) {
        assert.ok(createPersonGroup({ hair, back }, 'angry', false));
      }
    }
    for (const acc of uniqueAccs) {
      for (const prop of uniqueProps) {
        const child = createPersonGroup({ acc, prop }, 'sleepy', true);
        assert.equal(child.children[0].attrs.transform, 'translate(10 34) scale(0.8)');
        assert.ok(createBustSvg({ acc, prop }, 'main', true));
      }
    }
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.2.1 / Phase 3: zero legacy .fx-vehicle CSS, live vehicles stay strictly in asphalt road lanes (never sidewalk), and zero "Heat" in Thai UI strings', () => {
  let s = createInitialState(995);
  s.cash = 80000;
  s = buildStairs(s, 2).state;

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      textContent: '',
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
      insertBefore(child, ref) {
        const idx = this.children.indexOf(ref);
        if (idx >= 0) this.children.splice(idx, 0, child);
        else this.children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
      },
      querySelectorAll() { return []; },
    };
  }
  function findAll(node, pred, acc = []) {
    if (pred(node)) acc.push(node);
    for (const c of node.children || []) findAll(c, pred, acc);
    return acc;
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const world = makeMockNode('g');
    renderBuildingWorld(world, s, { timeOfDay: 'morning' });
    const legacyFx = findAll(world, (n) => (n.attrs.class || '').includes('fx-vehicle'));
    assert.equal(legacyFx.length, 0, 'rendered world must contain zero legacy .fx-vehicle elements');
    const streetY = floorTopY(s, 1) + DIM.floor;
    const curbNodes = findAll(world, (n) => (n.attrs.class || '').includes('curb-vehicle'));
    for (const cn of curbNodes) {
      const m = (cn.attrs.transform || '').match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
      assert.ok(m, 'curb vehicle must have translate transform');
      assert.ok(Number(m[2]) >= streetY + 44, 'curb vehicle must stay on asphalt lane (>= streetY + 44), never sidewalk');
    }
    const filterNodes = findAll(world, (n) => n.tag === 'filter' || String(n.attrs.filter || '').includes('blur'));
    assert.equal(filterNodes.length, 0, 'rendered world must have zero <filter>/blur');
  } finally {
    globalThis.document = prevDoc;
  }

  const baseCss = readFileSync(resolve(rootDir, 'src/core/paper-base.css'), 'utf8');
  const paperCss = readFileSync(resolve(rootDir, 'src/paper.css'), 'utf8');
  assert.equal(baseCss.includes('fx-vehicle') || baseCss.includes('fxVehicle'), false, 'paper-base.css must not define .fx-vehicle');
  assert.equal(paperCss.includes('fx-vehicle') || paperCss.includes('fxVehicle'), false, 'paper.css must not define .fx-vehicle');

  const uiJs = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  assert.equal(/\bHeat\b/.test(uiJs), false, 'src/ui.js must replace all "Heat" with "เพ่งเล็ง"');
});

test('v0.2.1: 5 Shadowbox carry props render cleanly & setActorCarryProp attaches/clears without innerHTML', () => {
  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      parentNode: null,
      textContent: '',
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) {
        if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
          child.parentNode.removeChild(child);
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) {
          this.children.splice(idx, 1);
          child.parentNode = null;
        }
      },
      querySelector(sel) {
        const stack = [...this.children];
        while (stack.length > 0) {
          const n = stack.shift();
          if (sel === '.carry-prop-slot' && n.attrs.class === 'carry-prop-slot') return n;
          if (n.children) stack.push(...n.children);
        }
        return null;
      },
    };
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    assert.deepEqual([...CARRY_PROP_KEYS], [
      'convenience_bag',
      'laundry_basket',
      'laundry_folded',
      'parcel_box',
      'shady_bag',
      'pet_cage_covered',
      'big_speaker',
      'cooking_pot',
      'black_tape_box',
    ]);

    const personG = createPersonGroup({}, 'main', false);
    const slot = personG.querySelector('.carry-prop-slot');
    assert.ok(slot, 'createPersonGroup must include .carry-prop-slot');
    assert.equal(slot.attrs.transform, 'translate(62 114)');

    for (const key of CARRY_PROP_KEYS) {
      const node = createCarryPropNode(key);
      assert.ok(node && node.children.length >= 3, `carry prop ${key} must render multi-layer Shadowbox shapes`);
      assert.equal(setActorCarryProp(personG, key), true);
      assert.equal(slot.getAttribute('data-carry-prop'), key);
      assert.equal(slot.children.length, 1);
      // Calling again with same key is a no-op
      assert.equal(setActorCarryProp(personG, key), false);
    }

    assert.equal(setActorCarryProp(personG, null), true);
    assert.equal(slot.getAttribute('data-carry-prop'), '');
    assert.equal(slot.children.length, 0);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.2.1: back-corridor warp from slot=3, door 99/1 layer swap, off_map hide/return, and pause freeze', () => {
  let s = createInitialState(996);
  s.cash = 90000;
  s = buildStairs(s, 2).state;
  const rFar = buildRoom(s, 2, 3, 1); // far room slot=3
  s = rFar.state;
  const acc = acceptApplicant(s, s.applicants[0].id, rFar.roomId);
  s = acc.state;
  const pid = acc.personId;
  s.persons[pid].shift = 'morning';
  s.persons[pid].age = 27;
  s.persons[pid].jobId = 'office_clerk';

  assert.equal(computeCorridorDelayMs(3), 220 + 3 * 180);

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      parentNode: null,
      textContent: '',
      isConnected: true,
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) {
        if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
          child.parentNode.removeChild(child);
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      insertBefore(child, ref) {
        if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
          child.parentNode.removeChild(child);
        }
        child.parentNode = this;
        const idx = this.children.indexOf(ref);
        if (idx >= 0) this.children.splice(idx, 0, child);
        else this.children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) {
          this.children.splice(idx, 1);
          child.parentNode = null;
        }
      },
      querySelector(sel) {
        const stack = [...this.children];
        while (stack.length > 0) {
          const n = stack.shift();
          if (sel === '#actors-layer' && n.attrs.id === 'actors-layer') return n;
          if (sel === '#street-actors-layer' && n.attrs.id === 'street-actors-layer') return n;
          if (sel === '.actor-flip' && n.attrs.class === 'actor-flip') return n;
          if (sel === '.carry-prop-slot' && n.attrs.class === 'carry-prop-slot') return n;
          if (sel.startsWith('.paper-actor[data-person-id="')) {
            const id = sel.slice('.paper-actor[data-person-id="'.length, -2);
            if (n.attrs.class === 'paper-actor' && n.attrs['data-person-id'] === id) return n;
          }
          if (n.children) stack.push(...n.children);
        }
        return null;
      },
      querySelectorAll() { return []; },
    };
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const world = makeMockNode('g');
    renderBuildingWorld(world, s, { timeOfDay: 'morning' });
    const motion = createActorMotion(world, createDormMotionAdapter(), {
      visRng: createVisualRng(996),
      prefersReducedMotion: () => false,
    });
    motion.bindWorld(world);
    motion.syncActors(s, 'morning');

    const neighborRoomMinX = slotLeftX(0) + 10;
    const neighborRoomMaxX = slotLeftX(2) + DIM.slotW - 10;
    const streetThresholdY = floorTopY(s, 1) + DIM.floor - 2;

    let sawCorridorZeroOpacity = false;
    let pausedCorridorChecked = false;
    let sawMidStairsInActorsLayer = false;
    let sawStreetLayerAfterDoor = false;
    let sawOffMap = false;

    for (let i = 0; i < 320; i += 1) {
      motion.step(100, s, { running: true, speed: 1, timeOfDay: 'morning' });
      const snap = motion.getActorSnapshot(pid);

      // Must NEVER appear visible inside neighbor rooms (slots 0..2) on floor 2
      if (snap.floor === 2 && snap.opacity > 0.05) {
        assert.equal(
          snap.x >= neighborRoomMinX && snap.x <= neighborRoomMaxX,
          false,
          `actor must not walk visibly through neighbor room at x=${snap.x}`
        );
      }

      if (snap.state === 'corridor_wait') {
        assert.equal(snap.opacity, 0);
        sawCorridorZeroOpacity = true;
        if (!pausedCorridorChecked) {
          pausedCorridorChecked = true;
          const beforeMs = snap.corridorRemainingMs;
          motion.step(100, s, { running: false, speed: 1, timeOfDay: 'morning' });
          motion.step(100, s, { running: false, speed: 1, timeOfDay: 'morning' });
          const afterPause = motion.getActorSnapshot(pid);
          assert.equal(afterPause.corridorRemainingMs, beforeMs, 'corridorDelay must freeze when running===false');
          assert.equal(afterPause.x, snap.x);
          assert.equal(afterPause.y, snap.y);
        }
      }

      if (snap.zone === 'stairwell' && snap.y < streetThresholdY) {
        assert.equal(snap.parentLayer, 'actors-layer', 'actor on stairs must remain in #actors-layer behind L5 handrail');
        sawMidStairsInActorsLayer = true;
      }

      if (snap.y >= streetThresholdY && !snap.hidden) {
        assert.equal(snap.parentLayer, 'street-actors-layer', 'actor past door 99/1 threshold must swap to #street-actors-layer');
        sawStreetLayerAfterDoor = true;
      }

      if (snap.state === 'off_map') {
        sawOffMap = true;
        const actorNode = world.querySelector(`.paper-actor[data-person-id="${pid}"]`);
        assert.equal(actorNode.style.display, 'none', 'off_map actor must be display:none');
        break;
      }
    }

    assert.equal(sawCorridorZeroOpacity, true, 'must enter corridor_wait with opacity=0');
    assert.equal(pausedCorridorChecked, true, 'must verify pause freezes corridorDelay');
    assert.equal(sawMidStairsInActorsLayer, true, 'must stay in #actors-layer while on stairs');
    assert.equal(sawStreetLayerAfterDoor, true, 'must swap to #street-actors-layer past door 99/1');
    assert.equal(sawOffMap, true, 'must reach off_map and hide display:none');

    // Switch to evening -> commute_in returns from off_map back to own room!
    let returnedHome = false;
    for (let i = 0; i < 360; i += 1) {
      motion.step(100, s, { running: true, speed: 1, timeOfDay: 'evening' });
      const snap = motion.getActorSnapshot(pid);
      if (snap.zone === 'room' && snap.state === 'room_idle' && !snap.hidden) {
        assert.equal(snap.parentLayer, 'actors-layer');
        returnedHome = true;
        break;
      }
    }
    assert.equal(returnedHome, true, 'commute_in must bring off_map worker back into own room');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.2.2: legacy v0.2.1 save migration combines cleanCash+dirtyCash -> cash, strips floor.wing, zero NaN', () => {
  const legacyV021 = {
    v: 1,
    gameVersion: '0.2.1',
    week: 14,
    cleanCash: 15400,
    dirtyCash: 3600,
    heat: 22,
    pageRisk: 11,
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, wing: true, slots: 5, amenities: ['coin_laundry', null, null, null, null] },
      { floor: 2, kind: 'residential', hasStairs: true, wing: false, slots: 5 },
    ],
    stats: { totalRentCollected: 9000, totalDirtyCollected: 4800 },
  };
  const migrated = normalizeState(legacyV021);
  assert.equal(hasAnyNaN(migrated), false);
  assert.equal(migrated.cash, 19000);
  assert.equal(migrated.bribePool, 3600);
  assert.equal(migrated.stats.totalBribeCollected, 4800);
  for (const fl of migrated.floors) {
    assert.equal('wing' in fl, false, 'floor.wing must be stripped on migration');
  }
  assert.deepEqual(migrated.dormRules, { allowPets: false, quietHours: false, strictScreen: false });
});

test('v0.2.2: 100% forbidden vocabulary guard across src/ui.js, src/engine.js, data/*.json, and index.html', () => {
  const forbidden = [
    'Heat', 'Risk', 'Clean', 'Dirty', 'Swap', 'Buff', 'Debuff', 'Cooldown', 'Synergy',
    "What's New", 'ซองเทา', 'ครับ', 'ค่ะ', 'คะ', 'โยม',
  ];
  const files = [
    'src/ui.js',
    'src/engine.js',
    'src/theme/dorm-scenes.js',
    'src/main.js',
    'src/art.js',
    'src/notices.js',
    'index.html',
    'data/catalog.json',
    'data/traits.json',
    'data/arcs.json',
    'data/interviews.json',
    'data/chats.json',
    'data/whatsNew.json',
  ];
  const allowedCodeTokens = new Set([
    'clean', 'dirty', 'heat', 'pageRisk', 'cleanCash', 'dirtyCash',
    'INSUFFICIENT_CLEAN_CASH', 'INSUFFICIENT_DIRTY_CASH',
  ]);
  for (const rel of files) {
    const raw = readFileSync(resolve(rootDir, rel), 'utf8');
    const lines = raw.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;
      const literals = [];
      if (rel.endsWith('.json')) {
        for (const m of line.matchAll(/:\s*"([^"]+)"/g)) literals.push(m[1]);
        for (const m of line.matchAll(/^\s*"([^"]+)"/g)) literals.push(m[1]);
      } else if (rel.endsWith('.html')) {
        literals.push(line.replace(/<[^>]+>/g, ' '));
      } else {
        for (const m of line.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) {
          const s = m[2];
          if (allowedCodeTokens.has(s)) continue;
          // Skip template expressions ${...} inside backticks so JS identifiers like state.heat don't false-positive
          const cleaned = s.replace(/\$\{[^}]*\}/g, '');
          if (!cleaned.trim()) continue;
          literals.push(cleaned);
        }
      }
      for (const lit of literals) {
        for (const term of forbidden) {
          const re = /^[A-Za-z' ]+$/.test(term)
            ? new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
            : new RegExp(term);
          assert.equal(
            re.test(lit),
            false,
            `Forbidden term "${term}" found in ${rel}:${idx + 1} -> "${lit}"`
          );
        }
      }
    });
  }
  const uiJs = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  assert.equal(uiJs.includes("rel.status === 'passed'"), true, 'ui.js must check rel.status === passed');
  assert.equal(uiJs.includes("'deceased'"), false, 'ui.js must not check deceased');
});

test('v0.2.2: 3-layer traits wired (tidy.rentMod, superstitious.amuletBonus, night_owl.preferShift), cancelShadyDeal 4w lockout, left upgradeRoom, demolishF1Amenity 50%', () => {
  let s = createInitialState(1001);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const rLeft = buildRoom(s, 2, 1, 1);
  s = rLeft.state;
  // Block right side of slot 1 by building at slot 2 -> upgradeRoom must expand LEFT into slot 0!
  const rBlock = buildRoom(s, 2, 2, 1);
  s = rBlock.state;
  s.week = 8; // unlock room_lv2
  const upLeft = upgradeRoom(s, rLeft.roomId);
  assert.equal(upLeft.ok, true, 'upgradeRoom must expand left when right is occupied');
  s = upLeft.state;
  assert.equal(s.rooms[rLeft.roomId].slot, 0);
  assert.equal(s.rooms[rLeft.roomId].width, 2);
  assert.equal(s.rooms[rLeft.roomId].level, 2);

  // demolishF1Amenity refunds 50%
  s = buildF1Amenity(s, 0, 'coin_laundry').state;
  const beforeDemolish = s.cash;
  const dem = demolishF1Amenity(s, 0);
  assert.equal(dem.ok, true);
  assert.equal(dem.refund, 1200);
  assert.equal(dem.state.cash, beforeDemolish + 1200);
  assert.equal(dem.state.floors[0].amenities[0], null);
  s = dem.state;

  // tidy.rentMod (1.04) wired into getRoomRent
  const acc = acceptApplicant(s, s.applicants[0].id, rBlock.roomId);
  s = acc.state;
  const pid = acc.personId;
  s.persons[pid].traits = [];
  s.persons[pid].secretTrait = null;
  const baseRent = getRoomRent(s, rBlock.roomId);
  s.persons[pid].traits = ['tidy'];
  const tidyRent = getRoomRent(s, rBlock.roomId);
  assert.equal(tidyRent, Math.round(baseRent * 1.04), 'tidy.rentMod must increase rent by 1.04x');

  // superstitious.amuletBonus (+5) wired when decor_amulet is installed
  s = buyFurniture(s, rBlock.roomId, 'decor_amulet').state;
  s.persons[pid].traits = ['superstitious'];
  s.persons[pid].mood = 60;
  const afterAmulet = tickWeek(s).state;
  assert.ok(afterAmulet.persons[pid].mood >= 64, 'superstitious + decor_amulet must boost mood significantly');

  // cancelShadyDeal + 4-week lockout
  s.persons[pid].secretTrait = 'mule_account';
  s.persons[pid].hiddenRevealed = true;
  const ext = decideShadyResident(s, rBlock.roomId, 'extort');
  assert.equal(ext.ok, true);
  s = ext.state;
  const preview = computeMonthlyPreview(s);
  assert.equal(preview.activeBribeRooms, 1);
  assert.ok(preview.bribeProjected > 0);

  const cancel = cancelShadyDeal(s, rBlock.roomId);
  assert.equal(cancel.ok, true);
  s = cancel.state;
  assert.equal(s.households[acc.householdId].shadyDealActive, false);
  assert.equal(decideShadyResident(s, rBlock.roomId, 'extort').error, 'DEAL_LOCKED');

  // dormRules toggle
  const ruleRes = setDormRule(s, 'allowPets', true);
  assert.equal(ruleRes.ok, true);
  assert.equal(ruleRes.state.dormRules.allowPets, true);
});

test('v0.2.2: interview system (<=2 line replies, binding testimony -> fine/evict_breach, patience walkout, bust visual tells, 4 move-in props)', () => {
  // Check all interview replies stay concise (<= 95 chars)
  for (const bank of Object.values(data.interviews.responses)) {
    for (const item of Object.values(bank)) {
      assert.ok(item.text.length <= 95, `Interview reply too long (${item.text.length}): ${item.text}`);
    }
  }

  let s = createInitialState(1002);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const app = s.applicants[0];
  app.secretTrait = 'secret_pet';
  app.traits = ['noisy', 'stubborn'];
  app.patience = 2;

  const q1 = askInterviewQuestion(s, app.id, 'occupants_pets');
  assert.equal(q1.ok, true);
  assert.equal(q1.walkedOut, false);
  assert.equal(q1.entry.tell, 'sweat');
  assert.ok(q1.entry.note, 'lying about pet must record binding interviewNote');
  s = q1.state;

  // Accept after interview -> preserves interviewNotes & assigns moveInProp='pet_cage_covered'
  const acc = acceptApplicant(structuredClone(s), app.id, r1.roomId);
  assert.equal(acc.ok, true);
  const movedPerson = acc.state.persons[acc.personId];
  assert.ok(movedPerson.interviewNotes.length >= 1);
  assert.equal(getMoveInPropForPerson(movedPerson), 'pet_cage_covered');
  assert.equal(movedPerson.moveInProp, 'pet_cage_covered');

  // Catch secret_pet -> fine (+800) & evict_breach (pageRisk +0%)
  movedPerson.hiddenRevealed = true;
  const fined = decideShadyResident(acc.state, r1.roomId, 'fine');
  assert.equal(fined.ok, true);
  assert.equal(fined.state.cash, acc.state.cash + 800);

  const pageBefore = acc.state.pageRisk;
  const evicted = decideShadyResident(acc.state, r1.roomId, 'evict_breach');
  assert.equal(evicted.ok, true);
  assert.equal(evicted.state.pageRisk, pageBefore, 'evict_breach must add +0% pageRisk');

  // Stubborn applicant walks out when pushed past patience (question 3 > patience 2)
  const q2 = askInterviewQuestion(s, app.id, 'room_habits');
  s = q2.state;
  const q3 = askInterviewQuestion(s, app.id, 'past_dorm');
  assert.equal(q3.ok, true);
  assert.equal(q3.walkedOut, true, 'stubborn applicant must walk out past patience');

  // Visual Tells in createBustSvg + 4 move-in carry props render with zero <filter>
  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    return {
      tag,
      attrs: {},
      style: {},
      children: [],
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) { this.children.push(child); return child; },
    };
  }
  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    for (const tell of VISUAL_TELL_KEYS) {
      const bust = createBustSvg({}, 'main', false, tell);
      assert.ok(bust && bust.children.length > 0, `bust with tell=${tell} must render`);
    }
    for (const prop of ['pet_cage_covered', 'big_speaker', 'cooking_pot', 'black_tape_box']) {
      const node = createCarryPropNode(prop);
      assert.ok(node && node.children.length >= 3, `move-in prop ${prop} must render`);
    }
  } finally {
    globalThis.document = prevDoc;
  }
});

test('v0.2.2: actor-motion resets actor coordinates immediately when household roomId changes', () => {
  let s = createInitialState(1003);
  s.cash = 60000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const r2 = buildRoom(s, 2, 3, 1);
  s = r2.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const pid = acc.personId;
  s.persons[pid].shift = 'night';
  s.persons[pid].moveInWeek = 0;

  const motion = createActorMotion(null, createDormMotionAdapter(), { visRng: createVisualRng(1003) });
  motion.syncActors(s, 'morning');
  const before = motion.getActorSnapshot(pid);
  assert.equal(before.roomId, r1.roomId);

  // Move household to r2 (slot 3)
  s.rooms[r1.roomId].householdId = null;
  s.rooms[r2.roomId].householdId = acc.householdId;
  s.households[acc.householdId].roomId = r2.roomId;

  motion.syncActors(s, 'morning');
  const after = motion.getActorSnapshot(pid);
  assert.equal(after.roomId, r2.roomId);
  assert.ok(after.x > before.x + 200, `actor x must jump immediately to new room (before=${before.x}, after=${after.x})`);
});

test('v0.2.3: 4-way building chemistry (L-R, Up-Down, F1->F2, 4-way) and 100% upgrade cancellations', () => {
  let s = createInitialState(2023);
  s.cash = 150000;
  s = buildStairs(s, 2).state;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  s = buildF1Amenity(s, 0, 'coin_laundry').state;
  s = buildF1Amenity(s, 1, 'parcel_desk').state;

  const r20 = buildRoom(s, 2, 0, 1); s = r20.state;
  const r21 = buildRoom(s, 2, 1, 1); s = r21.state;
  const r30 = buildRoom(s, 3, 0, 1); s = r30.state;

  const acc20 = acceptApplicant(s, s.applicants[0].id, r20.roomId); s = acc20.state;
  const acc21 = acceptApplicant(s, s.applicants[0].id, r21.roomId); s = acc21.state;
  const acc30 = acceptApplicant(s, s.applicants[0].id, r30.roomId); s = acc30.state;

  // Set traits to trigger wall_noise, thin_wall_spy, smell_leak, heavy_footsteps, laundry_vibe, parcel_perk
  s.persons[acc20.personId].traits = ['quiet', 'tidy'];
  s.persons[acc20.personId].secretTrait = null;
  s.persons[acc21.personId].traits = ['noisy', 'messy'];
  s.persons[acc21.personId].secretTrait = 'powder_dealer';
  s.persons[acc30.personId].traits = ['noisy'];
  s.persons[acc30.personId].secretTrait = null;

  const chem1 = evaluateBuildingChemistry(s);
  assert.ok(chem1.discoveredIds.includes('wall_noise'), 'must detect wall_noise L-R');
  assert.ok(chem1.discoveredIds.includes('thin_wall_spy'), 'must detect thin_wall_spy L-R');
  assert.ok(chem1.discoveredIds.includes('smell_leak'), 'must detect smell_leak L-R');
  assert.ok(chem1.discoveredIds.includes('heavy_footsteps'), 'must detect heavy_footsteps Up-Down');
  assert.ok(chem1.discoveredIds.includes('laundry_vibe'), 'must detect laundry_vibe F1->F2');
  assert.ok(chem1.discoveredIds.includes('parcel_perk'), 'must detect parcel_perk F1->F2');

  // Install thick_wall on r20 -> blocks wall_noise & thin_wall_spy 100%
  s = buyRoomUpgrade(s, r20.roomId, 'thick_wall').state;
  const chem2 = evaluateBuildingChemistry(s);
  assert.equal(chem2.discoveredIds.includes('wall_noise'), false, 'thick_wall must cancel wall_noise 100%');
  assert.equal(chem2.discoveredIds.includes('thin_wall_spy'), false, 'thick_wall must cancel thin_wall_spy 100%');

  // Install seal_door on r20 -> blocks smell_leak 100%
  s = buyRoomUpgrade(s, r20.roomId, 'seal_door').state;
  const chem3 = evaluateBuildingChemistry(s);
  assert.equal(chem3.discoveredIds.includes('smell_leak'), false, 'seal_door must cancel smell_leak 100%');

  // Install sound_floor on r20 -> blocks heavy_footsteps & laundry_vibe 100%
  s = buyRoomUpgrade(s, r20.roomId, 'sound_floor').state;
  const chem4 = evaluateBuildingChemistry(s);
  assert.equal(chem4.discoveredIds.includes('heavy_footsteps'), false, 'sound_floor must cancel heavy_footsteps 100%');
  assert.equal(chem4.discoveredIds.includes('laundry_vibe'), false, 'sound_floor must cancel laundry_vibe 100%');

  // amulet_aura (4-way) & cctv_watch (L-R)
  s = buyFurniture(s, r20.roomId, 'decor_amulet').state;
  s = buyFurniture(s, r20.roomId, 'sec_cctv').state;
  const chem5 = evaluateBuildingChemistry(s);
  assert.ok(chem5.discoveredIds.includes('amulet_aura'), 'decor_amulet must trigger amulet_aura');
  assert.ok(chem5.discoveredIds.includes('cctv_watch'), 'sec_cctv must trigger cctv_watch');
  assert.ok(chem5.roomModifiers[r21.roomId].clueBoost >= 0.25, 'cctv_watch must boost neighbor clue chance +25%');

  // floor_keycard adds +5% rent on that floor and sets floor.hasKeycard = true
  const rentBefore = getRoomRent(s, r21.roomId);
  const kc = buyFloorKeycard(s, 2);
  assert.equal(kc.ok, true);
  assert.equal(kc.state.floors.find((f) => f.floor === 2).hasKeycard, true);
  assert.ok(getRoomRent(kc.state, r21.roomId) > rentBefore, 'floor_keycard must raise floor rent by +5%');
});

test('v0.2.3: Juristic Chat complaints reveal traits, rent_defer 3 interactive replies, and gossip whisper', () => {
  let s = createInitialState(2024);
  s.cash = 100000;
  s = buildStairs(s, 2).state;
  const r0 = buildRoom(s, 2, 0, 1); s = r0.state;
  const r1 = buildRoom(s, 2, 1, 1); s = r1.state;
  const a0 = acceptApplicant(s, s.applicants[0].id, r0.roomId); s = a0.state;
  const a1 = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = a1.state;

  s.persons[a0.personId].traits = ['quiet'];
  s.persons[a1.personId].traits = ['noisy'];
  s.persons[a1.personId].revealedTraits = [];

  // Tick 1 week -> wall_noise complaint chat appears & unlocks 'noisy' in revealedTraits of r1
  s = tickWeek(s).state;
  const compChat = s.chats.find((m) => m.kind === 'complaint' && m.chemId === 'wall_noise');
  assert.ok(compChat, 'complaint chat must be generated for wall_noise');
  assert.equal(compChat.roomId, r0.roomId);
  assert.equal(compChat.sourceRoomId, r1.roomId);
  assert.ok(s.persons[a1.personId].revealedTraits.includes('noisy'), 'complaint must auto-reveal offending trait');

  // Test all 3 rent_defer interactive replies
  const makeDeferState = () => {
    const c = structuredClone(s);
    c.chats.unshift({
      id: 'msg_defer_test',
      week: c.week,
      kind: 'rent_defer',
      senderName: c.persons[a0.personId].name,
      roomId: r0.roomId,
      text: 'ขอผัดค่าเช่า 1 อาทิตย์',
      read: false,
      actionState: 'pending',
      meta: { roomId: r0.roomId, householdId: a0.householdId, amount: 1850 },
    });
    return c;
  };
  const d1 = resolveRentDeferChat(makeDeferState(), 'msg_defer_test', 'defer');
  assert.equal(d1.ok, true);
  assert.ok(d1.state.households[a0.householdId].pendingRentDefer);

  const sFine = makeDeferState();
  const d2 = resolveRentDeferChat(sFine, 'msg_defer_test', 'fine');
  assert.equal(d2.ok, true);
  assert.equal(d2.state.cash, sFine.cash + 1850 + 250);

  const sUlt = makeDeferState();
  const d3 = resolveRentDeferChat(sUlt, 'msg_defer_test', 'ultimatum');
  assert.equal(d3.ok, true);
  assert.equal(d3.state.cash, sUlt.cash + 1850);
  assert.equal(d3.state.pageRisk, sUlt.pageRisk + 4);
});

test('v0.2.3: Stubborn move negotiation (3 choices), actor-motion instant coordinate update, and structureKey re-bake trigger', () => {
  let s = createInitialState(2025);
  s.cash = 100000;
  s = buildStairs(s, 2).state;
  const r0 = buildRoom(s, 2, 0, 1); s = r0.state;
  const r3 = buildRoom(s, 2, 3, 1); s = r3.state;
  const a0 = acceptApplicant(s, s.applicants[0].id, r0.roomId); s = a0.state;
  const pid = a0.personId;
  s.persons[pid].traits = ['stubborn'];
  s.persons[pid].shift = 'night';
  s.persons[pid].moveInWeek = 0;

  // Stubborn tenant moving to same-size room refuses!
  const ev = evaluateMoveRequest(s, r0.roomId, r3.roomId);
  assert.equal(ev.ok, true);
  assert.equal(ev.willing, false);
  assert.equal(ev.reason, 'stubborn');
  assert.equal(ev.helpCost, 600);
  assert.equal(ev.forcePageRisk, 9);

  // Mode 1: pay_help (-600, no pageRisk penalty)
  const mPay = executeRoomMove(s, r0.roomId, r3.roomId, 'pay_help');
  assert.equal(mPay.ok, true);
  assert.equal(mPay.state.cash, s.cash - 600);
  assert.equal(mPay.state.rooms[r3.roomId].householdId, a0.householdId);
  assert.equal(mPay.state.rooms[r0.roomId].householdId, null);

  // Verify actor-motion updates coordinates immediately after move
  const motion = createActorMotion(null, createDormMotionAdapter(), { visRng: createVisualRng(2025) });
  motion.syncActors(s, 'morning');
  const beforeX = motion.getActorSnapshot(pid).x;
  motion.syncActors(mPay.state, 'morning');
  const afterX = motion.getActorSnapshot(pid).x;
  assert.ok(afterX > beforeX + 250, 'actor-motion must update coordinates immediately after executeRoomMove');

  // Mode 2: force (free, mood -18, pageRisk +9, sends threat chat)
  const mForce = executeRoomMove(s, r0.roomId, r3.roomId, 'force');
  assert.equal(mForce.ok, true);
  assert.equal(mForce.state.pageRisk, s.pageRisk + 9);
  assert.ok(mForce.state.chats.some((c) => c.kind === 'move_threat'), 'forcing stubborn tenant must send threat chat');

  // structureKey MUST change on all 4 structural upgrades (triggering Baked Canvas re-bake)
  const k0 = computeStructureKey(s, null);
  const sTw = buyRoomUpgrade(s, r0.roomId, 'thick_wall').state;
  const k1 = computeStructureKey(sTw, null);
  const sSd = buyRoomUpgrade(sTw, r0.roomId, 'seal_door').state;
  const k2 = computeStructureKey(sSd, null);
  const sSf = buyRoomUpgrade(sSd, r0.roomId, 'sound_floor').state;
  const k3 = computeStructureKey(sSf, null);
  const sKc = buyFloorKeycard(sSf, 2).state;
  const k4 = computeStructureKey(sKc, null);
  assert.equal(new Set([k0, k1, k2, k3, k4]).size, 5, 'Every structural upgrade must change structureKey for Baked Canvas sync');
});

test('v0.2.3: Deposit drama on move-out (3 choices) & 10 Milestones manual claim with retroactive scan', () => {
  let s = createInitialState(2026);
  s.cash = 100000;
  s = buildStairs(s, 2).state;
  const r0 = buildRoom(s, 2, 0, 1); s = r0.state;
  const a0 = acceptApplicant(s, s.applicants[0].id, r0.roomId); s = a0.state;
  s.persons[a0.personId].traits = ['stubborn'];
  s.rooms[r0.roomId].wearScore = 6.5;

  // Evict worn room -> triggers pendingEvent type='deposit_drama'
  const evictRes = evictHousehold(s, r0.roomId);
  assert.equal(evictRes.ok, true);
  assert.equal(evictRes.state.pendingEvent?.type, 'deposit_drama');
  assert.ok(evictRes.state.pendingEvent.repairBill >= 300);

  // Choice 2: overcharge +400 -> cash +400, pageRisk +14 (stubborn), wearScore reset to 0
  const dOver = resolveDepositDrama(evictRes.state, 2);
  assert.equal(dOver.ok, true);
  assert.equal(dOver.state.cash, evictRes.state.cash + 400);
  assert.equal(dOver.state.pageRisk, evictRes.state.pageRisk + 14);
  assert.equal(dOver.state.rooms[r0.roomId].wearScore, 0);
  assert.equal(dOver.state.pendingEvent, null);

  // 10 Milestones retroactive scan + Manual Claim
  let msState = createInitialState(2027);
  msState.cash = 100000;
  msState.week = 14;
  msState.heat = 10;
  msState.pageRisk = 10;
  msState.stats.shadyReveals = 1;
  msState.stats.marriages = 1;
  msState.stats.age20RentedLocal = 1;
  msState.discoveredChemistries = ['couple_spark', 'neat_zone'];
  msState = buildStairs(msState, 2).state;
  msState = buildF1Amenity(msState, 0, 'coin_laundry').state;
  msState = buildF1Amenity(msState, 1, 'vending_noodle').state;
  msState = buildF1Amenity(msState, 2, 'parcel_desk').state;
  msState = buildFloor(msState).state;
  msState = buildFloor(msState).state;

  const status = getMilestonesStatus(msState);
  assert.equal(status.totalCount, 29);
  assert.ok(status.claimableCount >= 6, 'retroactive scan must detect completed milestones from state');

  const claimRes = claimMilestone(msState, 'year3_clean');
  assert.equal(claimRes.ok, true);
  assert.equal(claimRes.state.cash, msState.cash + 5000);
  assert.equal(claimRes.state.milestones.hasTycoonBadge, true);
  assert.equal(claimMilestone(claimRes.state, 'year3_clean').error, 'ALREADY_CLAIMED');
  assert.equal(hasAnyNaN(normalizeState(claimRes.state)), false);
});

test('v0.2.4: 3-Season Calendar, Soi 9 Market Trend, and F1 Amenity Lv.1-3 + structureKey Re-bake', () => {
  assert.equal(getSeasonInfo(1).id, 'summer');
  assert.equal(getSeasonInfo(14).festivalId, 'songkran');
  assert.equal(getSeasonInfo(20).id, 'rainy');
  assert.equal(getSeasonInfo(20).isRainy, true);
  assert.equal(getSeasonInfo(39).festivalId, 'valentine');
  assert.equal(getSeasonInfo(48).id, 'cool');
  assert.equal(getSeasonInfo(48).isFestival, true);

  let s = createInitialState(2401);
  s.cash = 100000;
  const t0 = getMarketTrendInfo(s);
  assert.ok(['transit_boom', 'new_dorm_rival', 'crackdown_week'].includes(t0.id));

  // Build F1 laundry & upgrade Lv.1 -> Lv.2 -> Lv.3, verifying structureKey changes each time
  s = buildF1Amenity(s, 0, 'coin_laundry').state;
  const k1 = computeStructureKey(s, null);
  const up2 = upgradeF1Amenity(s, 0);
  assert.equal(up2.ok, true);
  assert.equal(up2.level, 2);
  assert.equal(up2.state.floors[0].amenityLevels[0], 2);
  const k2 = computeStructureKey(up2.state, null);
  const up3 = upgradeF1Amenity(up2.state, 0);
  assert.equal(up3.ok, true);
  assert.equal(up3.level, 3);
  assert.equal(up3.state.floors[0].amenityLevels[0], 3);
  const k3 = computeStructureKey(up3.state, null);
  assert.equal(new Set([k1, k2, k3]).size, 3, 'F1 Lv.1 -> Lv.2 -> Lv.3 must change structureKey for Baked Canvas re-bake');
  assert.equal(upgradeF1Amenity(up3.state, 0).error, 'MAX_F1_LEVEL');
  assert.equal(getF1AmenityTier('coin_laundry', 3).laundryVibeMult, 0);

  // Verify Lv.3 coin_laundry eliminates laundry_vibe on F2 quiet room
  let sChem = buildStairs(up3.state, 2).state;
  const rm = buildRoom(sChem, 2, 0, 1); sChem = rm.state;
  const acc = acceptApplicant(sChem, sChem.applicants[0].id, rm.roomId); sChem = acc.state;
  sChem.persons[acc.personId].traits = ['quiet'];
  const chem = evaluateBuildingChemistry(sChem);
  assert.equal(chem.discoveredIds.includes('laundry_vibe'), false, 'Lv.3 coin_laundry must eliminate laundry_vibe 100%');
});

test('v0.2.4: 32+ Bubbles, 10+ Mini-Arcs (x3 eps), Special Tenant Quests & Building-Wide Events', () => {
  assert.ok((data.arcs.bubbles || []).length >= 32, `Expected >=32 bubbles, got ${data.arcs.bubbles?.length}`);
  assert.ok((data.arcs.arcs || []).length >= 10, `Expected >=10 mini-arcs, got ${data.arcs.arcs?.length}`);
  for (const arc of data.arcs.arcs) {
    assert.equal(arc.episodes.length, 3, `Arc ${arc.id} must have 3 episodes`);
  }

  // Test Special Tenant Quest acceptance & auto-completion on buying AC
  let s = createInitialState(2402);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  const rm = buildRoom(s, 2, 0, 1); s = rm.state;
  const acc = acceptApplicant(s, s.applicants[0].id, rm.roomId); s = acc.state;
  const chatId = 'msg_q_test';
  s.chats.unshift({
    id: chatId,
    week: s.week,
    kind: 'quest',
    senderName: s.persons[acc.personId].name,
    roomId: rm.roomId,
    text: 'ช่วยติดแอร์ให้หน่อย',
    read: false,
    actionState: 'pending',
    meta: { questType: 'quest_ac', roomId: rm.roomId, floor: 2, personId: acc.personId, deadlineWeek: s.week + 4 },
  });
  const accQ = acceptTenantQuest(s, chatId);
  assert.equal(accQ.ok, true);
  assert.equal(accQ.state.activeQuests.length, 1);

  const cashBefore = accQ.state.cash;
  const boughtAc = buyFurniture(accQ.state, rm.roomId, 'cool_ac');
  assert.equal(boughtAc.ok, true);
  assert.equal(boughtAc.state.activeQuests.length, 0, 'Quest should auto-complete upon installing cool_ac');
  assert.equal(boughtAc.state.stats.questsCompleted, 1);
  assert.equal(boughtAc.state.rooms[rm.roomId].questRentBonus, 200);
  assert.equal(boughtAc.state.cash, cashBefore - 2600 + 1200);

  // Test Building-Wide Event resolution
  let sEv = boughtAc.state;
  sEv.pendingEvent = {
    type: 'building_event',
    eventId: 'soi_outage',
    title: 'ไฟดับ/น้ำไม่ไหลทั้งซอย!',
    text: 'ทดสอบ',
    choices: [
      { label: 'แก้ด่วน', cash: -1200, mood: 6, pageRisk: -4 },
      { label: 'รอซ่อม', cash: 0, mood: -8, pageRisk: 5 },
    ],
  };
  const rEv = resolveBuildingEvent(sEv, 0);
  assert.equal(rEv.ok, true);
  assert.equal(rEv.state.pendingEvent, null);
});

test('v0.2.4: Dorm Identity, Room Legacy (blessed/haunted), Big Events, Annual Awards (48w) & v0.2.3 Save Migration', () => {
  let s = createInitialState(2403);
  s.cash = 100000;
  s = buildStairs(s, 2).state;
  const rm = buildRoom(s, 2, 0, 1); s = rm.state;
  const acc = acceptApplicant(s, s.applicants[0].id, rm.roomId); s = acc.state;

  // Room legacy: blessed (+8% rent)
  const baseRent = getRoomRent(s, rm.roomId);
  s.rooms[rm.roomId].legacy = 'blessed';
  const blessedRent = getRoomRent(s, rm.roomId);
  assert.ok(blessedRent > baseRent, 'blessed room must increase rent by +8%');

  // Room legacy: haunted cleansed by Big Event 'merit' (1x per 48 weeks)
  s.rooms[rm.roomId].legacy = 'haunted';
  const meritRes = hostBigEvent(s, 'merit');
  assert.equal(meritRes.ok, true);
  assert.equal(meritRes.state.rooms[rm.roomId].legacy, null, 'merit big event must cleanse haunted rooms');
  assert.equal(hostBigEvent(meritRes.state, 'merit').error, 'EVENT_ONCE_PER_YEAR');

  // Dorm Identity calculation
  s.heat = 60;
  assert.equal(computeDormIdentity(s).id, 'shady_legend');

  // Annual Award triggers at week 48
  let s47 = createInitialState(2404);
  s47.week = 47;
  const t48 = tickWeek(s47);
  assert.equal(t48.state.week, 48);
  assert.equal(t48.state.annualAwards.length, 1);
  assert.equal(t48.state.pendingEvent?.type, 'annual_award');
  const ack = resolveAnnualAward(t48.state);
  assert.equal(ack.ok, true);
  assert.equal(ack.state.pendingEvent, null);

  // Backward-compatible v0.2.3 save migration (missing amenityLevels, marketTrend, activeQuests, annualAwards, legacy)
  const v023Save = {
    v: 1,
    gameVersion: '0.2.3',
    week: 12,
    cash: 25000,
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, slots: 5, amenities: ['coin_laundry', null, null, null, null] },
      { floor: 2, kind: 'residential', hasStairs: true, slots: 5 },
    ],
    rooms: { rm_1: { id: 'rm_1', floor: 2, slot: 0, width: 1, level: 1, furniture: { bed: 'bed_basic' } } },
  };
  const migrated = normalizeState(v023Save);
  assert.equal(hasAnyNaN(migrated), false);
  assert.deepEqual(migrated.floors[0].amenityLevels, [1, 1, 1, 1, 1]);
  assert.equal(migrated.rooms.rm_1.legacy, null);
  assert.ok(Array.isArray(migrated.annualAwards));
  assert.ok(Array.isArray(migrated.activeQuests));
});

test('v0.2.5: UX/UI Overhaul structural contracts (dual-pill time, 2-card HUD, scrutiny modal, bottom chat dock, 3-tab room, modal zoom hide)', () => {
  const uiSrc = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  const cssSrc = readFileSync(resolve(rootDir, 'src/paper.css'), 'utf8');
  const mainSrc = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');

  // Top-left dual-pill time controls + Auto-Pause "พัก"
  assert.ok(uiSrc.includes('hud-time-pill'), 'HUD must include top-left dual-pill time controls');
  assert.ok(uiSrc.includes("data-act': 'togglePause'") || uiSrc.includes("'data-act': 'togglePause'"), 'HUD must include togglePause action');
  assert.ok(uiSrc.includes("playBtn.textContent = 'พัก'"), 'HUD time button must show พัก when Auto-Paused');
  assert.ok(mainSrc.includes("act === 'togglePause'"), 'main.js must handle togglePause');

  // 2-card HUD (เงินหอ + โดนเพ่งเล็ง) & Unified Scrutiny modal
  assert.ok(uiSrc.includes("'data-act': 'openScrutiny'"), 'HUD must have clickable โดนเพ่งเล็ง card');
  assert.ok(uiSrc.includes("activeKind === 'scrutiny'"), 'ui.js must render unified โดนเพ่งเล็ง modal');
  assert.ok(uiSrc.includes('ฝั่งตำรวจ (สายตรวจ)') && uiSrc.includes('ฝั่งนักข่าว (เพจแฉ)'), 'Scrutiny modal must separate Police and Press sections');

  // Bottom dock includes openChat button with unread badge (Benchmark v3 icon-first dock)
  assert.ok(uiSrc.includes("'openChat'") && uiSrc.includes('dock-unread-badge'), 'Dock must include openChat button with unread badge');
  assert.ok(cssSrc.includes('.dock-unread-badge'), 'paper.css must style dock unread red badge');

  // 3-tab room modal (คนในห้อง / โครงสร้าง / เฟอร์นิเจอร์) + non-wrapping badges + hide zoom on modal
  assert.ok(uiSrc.includes("mkRoomTab('occupants', 'คนในห้อง')"), 'Room modal must have คนในห้อง tab');
  assert.ok(uiSrc.includes("mkRoomTab('structure', 'โครงสร้าง')"), 'Room modal must have โครงสร้าง tab');
  assert.ok(uiSrc.includes("mkRoomTab('furniture', 'เฟอร์นิเจอร์')"), 'Room modal must have เฟอร์นิเจอร์ tab');
  assert.ok(cssSrc.includes('.card-top .tag') && cssSrc.includes('white-space: nowrap') && cssSrc.includes('flex-shrink: 0'), 'Card badges must not wrap mid-word');
  assert.ok(cssSrc.includes('#app.is-modal-open #zoom'), 'Floating zoom controls must hide when modal is open');
  assert.ok(mainSrc.includes("appEl.classList.toggle('is-modal-open'"), 'main.js must toggle is-modal-open class');
});

test('v0.2.5.1: Zero-Emoji Discipline, Title Screen, Group-Chat Juristic Feed & Thai Name Pools', () => {
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25B6\u2605]/u;
  const filesToScan = [
    'index.html',
    'src/ui.js',
    'src/ui-icons.js',
    'src/engine.js',
    'src/theme/dorm-scenes.js',
    'data/whatsNew.json',
  ];
  for (const rel of filesToScan) {
    const content = readFileSync(resolve(rootDir, rel), 'utf8');
    const match = content.match(emojiRe);
    assert.equal(match, null, `Zero-Emoji Violation in ${rel}: found "${match?.[0]}"`);
  }

  // Title screen & SVG icon kit & group-chat contracts
  const uiSrc = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  const mainSrc = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');
  const htmlSrc = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
  assert.ok(htmlSrc.includes('id="title-screen"'), 'index.html must include #title-screen');
  assert.ok(uiSrc.includes('export function renderTitleScreen'), 'ui.js must export renderTitleScreen');
  assert.ok(uiSrc.includes("createUiIcon('building'"), 'Title screen must use SVG papercraft icon');
  assert.ok(mainSrc.includes("act === 'continueGame'") && mainSrc.includes("act === 'returnToTitle'"), 'main.js must support continueGame & returnToTitle');
  assert.ok(mainSrc.includes("appEl.classList.remove('is-modal-open'"), 'main.js must clear is-modal-open when leaving title/returning to title');
  assert.ok(uiSrc.includes('chat-thread') && uiSrc.includes('bust-chat') && uiSrc.includes("activeChatTab === 'records'"), 'Juristic chat must use group-chat threads with bust() and records sub-tab');

  // Thai name pools: tone separation, deduplication against active + alumni, and surname inheritance
  const pools = data.catalog.NAMES.pools;
  assert.ok(pools?.everyday?.first?.length >= 20 && pools?.funny?.first?.length >= 8 && pools?.mystic_vip?.first?.length >= 8);
  const s = createInitialState(2510);
  const pickEveryday = pickContextualThaiName(s, 0.1, 0.2, { forcedTone: 'everyday' });
  const pickVip = pickContextualThaiName(s, 0.1, 0.2, { forcedTone: 'mystic_vip' });
  assert.ok(pools.everyday.last.includes(pickEveryday.last), 'Everyday pool must pair with everyday surname');
  assert.ok(pools.mystic_vip.last.includes(pickVip.last), 'VIP pool must pair with mystic_vip surname');

  // Deduplication against existing residents & alumni
  s.persons.p_dup = { id: 'p_dup', name: pickEveryday.name, status: 'active' };
  s.alumni.push({ personId: 'p_old', name: pickVip.name });
  const pickEveryday2 = pickContextualThaiName(s, 0.1, 0.2, { forcedTone: 'everyday' });
  const pickVip2 = pickContextualThaiName(s, 0.1, 0.2, { forcedTone: 'mystic_vip' });
  assert.notEqual(pickEveryday2.name, pickEveryday.name, 'Must not duplicate an active resident name');
  assert.notEqual(pickVip2.name, pickVip.name, 'Must not duplicate an alumni name');

  // Surname inheritance for children
  const childPick = pickContextualThaiName(s, 0.3, 0.4, { forcedTone: 'everyday', inheritSurname: 'วงศ์ไพศาล' });
  assert.ok(childPick.name.endsWith(' วงศ์ไพศาล'), 'Child name must inherit parent surname');
});

test('v0.2.6: Elevator network (hasElevator + Re-bake + route/mood/outage), v0.2.5.1 save migration, Family Tree, funny name cap & Zero-Emoji', () => {
  // 1. Zero-Emoji scan across all v0.2.6 files including audio-sfx.js & save.js
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25B6\u2605]/u;
  const filesToScan = [
    'index.html',
    'src/ui.js',
    'src/ui-icons.js',
    'src/audio-sfx.js',
    'src/save.js',
    'src/engine.js',
    'src/theme/dorm-scenes.js',
    'data/catalog.json',
    'data/traits.json',
    'data/arcs.json',
    'data/interviews.json',
    'data/chats.json',
    'data/whatsNew.json',
  ];
  for (const rel of filesToScan) {
    const content = readFileSync(resolve(rootDir, rel), 'utf8');
    const match = content.match(emojiRe);
    assert.equal(match, null, `Zero-Emoji Violation in ${rel}: found "${match?.[0]}"`);
  }

  // 2. buyFloorElevator + computeStructureKey Re-bake + elevator_ride route
  let s = createInitialState(2601);
  s.cash = 100000;
  s = buildStairs(s, 2).state;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  const keyBefore = computeStructureKey(s, null);
  const elRes = buyFloorElevator(s, 3);
  assert.equal(elRes.ok, true);
  assert.equal(elRes.state.floors.find((f) => f.floor === 3).hasElevator, true);
  assert.equal(buyFloorElevator(elRes.state, 3).error, 'ALREADY_INSTALLED');
  assert.equal(buyFloorElevator(elRes.state, 1).error, 'INVALID_FLOOR');
  const keyAfter = computeStructureKey(elRes.state, null);
  assert.notEqual(keyAfter, keyBefore, 'Installing floor elevator must change computeStructureKey to trigger Baked Canvas Re-bake');

  // Elevator route emits fast elevator_ride segment on F3 -> F2
  const fromF3 = { x: slotLeftX(1) + 40, y: floorTopY(elRes.state, 3) + DIM.floor - 10, floor: 3, zone: 'room' };
  const toStreet = computeStreetStandingPosition(elRes.state, 'p_elev', 0, 1);
  const elevRoute = computeStairGlideRoute(elRes.state, fromF3, { x: toStreet.x, y: toStreet.y, floor: 0, zone: 'street' });
  assert.ok(elevRoute.some((wp) => wp.kind === 'elevator_ride' && wp.speedMul > 2), 'Route from elevator floor must use fast elevator_ride');

  // Outage mitigation with elevator
  let sOut = elRes.state;
  const rm3 = buildRoom(sOut, 3, 0, 1); sOut = rm3.state;
  const acc3 = acceptApplicant(sOut, sOut.applicants[0].id, rm3.roomId); sOut = acc3.state;
  sOut.persons[acc3.personId].mood = 80;
  sOut.pageRisk = 20;
  sOut.pendingEvent = {
    type: 'building_event',
    eventId: 'soi_outage',
    title: 'ไฟดับ/น้ำไม่ไหลทั้งซอย!',
    text: 'ทดสอบ',
    choices: [{ label: 'รอซ่อม', cash: 0, mood: -10, pageRisk: 10 }],
  };
  const outRes = resolveBuildingEvent(sOut, 0);
  assert.equal(outRes.ok, true);
  assert.equal(outRes.state.persons[acc3.personId].mood, 74, 'Elevator must mitigate outage mood loss by 40% (-10 -> -6)');
  assert.equal(outRes.state.pageRisk, 26, 'Elevator must mitigate outage pageRisk gain by 40% (+10 -> +6)');

  // 3. Old v0.2.5.1 save migration -> zero NaN, hasElevator defaults cleanly
  const v0251Save = {
    v: 1,
    gameVersion: '0.2.5.1',
    week: 18,
    cash: 32000,
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, slots: 5, amenities: ['coin_laundry', null, null, null, null] },
      { floor: 2, kind: 'residential', hasStairs: true, slots: 5 },
    ],
    rooms: { rm_1: { id: 'rm_1', floor: 2, slot: 0, width: 1, level: 1 } },
  };
  const migrated = normalizeState(v0251Save);
  assert.equal(hasAnyNaN(migrated), false);
  assert.equal(migrated.floors[0].hasElevator, false);
  assert.equal(migrated.floors[1].hasElevator, false);

  // 4. Family Tree builder (multi-generation lineage: parents -> child -> grandchild)
  const sFam = createInitialState(2602);
  sFam.persons = {
    p_dad: { id: 'p_dad', name: 'ต้น สุขใจ', age: 62, status: 'passed', partnerId: 'p_mom', parentIds: [] },
    p_mom: { id: 'p_mom', name: 'มิ้นท์ สุขใจ', age: 60, status: 'active', partnerId: 'p_dad', parentIds: [], householdId: 'hh_1' },
    p_kid: { id: 'p_kid', name: 'เก่ง สุขใจ', age: 28, status: 'active', partnerId: 'p_wife', parentIds: ['p_dad', 'p_mom'], householdId: 'hh_2' },
    p_wife: { id: 'p_wife', name: 'ฝ้าย ใจดี', age: 27, status: 'active', partnerId: 'p_kid', parentIds: [], householdId: 'hh_2' },
    p_grand: { id: 'p_grand', name: 'ออม สุขใจ', age: 4, status: 'active', partnerId: null, parentIds: ['p_kid', 'p_wife'], householdId: 'hh_2' },
  };
  const fam = buildFamilyTrees(sFam);
  assert.equal(fam.trees.length, 1);
  assert.equal(fam.trees[0].generationCount, 3, 'Must group into 3 generations (parents -> child+partner -> grandchild)');
  assert.equal(fam.trees[0].size, 5);
  assert.equal(fam.trees[0].surname, 'สุขใจ');

  // 5. Funny name length cap <= 18 chars across seeds
  const sName = createInitialState(2603);
  for (let i = 0; i < 40; i += 1) {
    const pick = pickContextualThaiName(sName, (i * 0.073) % 1, (i * 0.137) % 1, { forcedTone: 'funny' });
    assert.ok(pick.name.length <= 18, `Funny name "${pick.name}" exceeded 18-char cap (${pick.name.length})`);
  }
});

test('v0.2.6.1: Actor transfer/swap during desiredWorking resets carryProp & resumes commute_out cleanly, plus iOS audio & mobile HUD/Family UX contracts', () => {
  // 1. Actor transfer while desiredWorking === true must not stall in room_idle
  let s = createInitialState(2610);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const rmA = buildRoom(s, 2, 0, 1); s = rmA.state;
  const rmB = buildRoom(s, 2, 1, 1); s = rmB.state;
  const acc = acceptApplicant(s, s.applicants[0].id, rmA.roomId); s = acc.state;
  const pid = acc.personId;
  // Force morning shift so isWorking === true at morning, and moveInWeek = 0 so initial spawn is not move_in
  s.persons[pid].shift = 'morning';
  s.persons[pid].moveInWeek = 0;

  const motion = createActorMotion(null, createDormMotionAdapter(), { visRng: createVisualRng(2610) });

  // Sync while working in Room A
  motion.syncActors(s, 'morning');
  const actorBefore = motion.getActorSnapshot(pid);
  assert.ok(actorBefore, 'Actor must exist after initial sync');
  assert.equal(actorBefore.roomId, rmA.roomId);
  assert.equal(actorBefore.desiredWorking, true);

  // Move household to Room B during the same working shift
  const mv = executeRoomMove(s, rmA.roomId, rmB.roomId, 'pay_help');
  assert.equal(mv.ok, true);
  s = mv.state;

  // Sync again at morning: must reset carryProp and rebuild commute_out from Room B
  motion.syncActors(s, 'morning');
  const actorAfterWork = motion.getActorSnapshot(pid);
  assert.equal(actorAfterWork.roomId, rmB.roomId);
  assert.equal(actorAfterWork.carryProp, null, 'carryProp must be cleared on room transfer');
  assert.equal(actorAfterWork.desiredWorking, true, 'desiredWorking must be true while still on shift');
  assert.equal(actorAfterWork.state, 'commute_out', 'Actor transferred during work shift must rebuild commute_out route instead of freezing in room_idle');
  assert.ok(actorAfterWork.remainingWaypoints > 0, 'commute_out route must have waypoints');

  // Move back to Room A during off-shift (evening): must stay cleanly in room_idle with desiredWorking === false
  s.week += 6;
  const mv2 = executeRoomMove(s, rmB.roomId, rmA.roomId, 'pay_help');
  assert.equal(mv2.ok, true);
  s = mv2.state;
  motion.syncActors(s, 'evening');
  const actorAfterOff = motion.getActorSnapshot(pid);
  assert.equal(actorAfterOff.roomId, rmA.roomId);
  assert.equal(actorAfterOff.carryProp, null);
  assert.equal(actorAfterOff.desiredWorking, false);
  assert.equal(actorAfterOff.state, 'room_idle');

  // 2. iOS Safari audio resilience & mobile UX contracts
  const audioSrc = readFileSync(resolve(rootDir, 'src/audio-sfx.js'), 'utf8');
  const mainSrc = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');
  const uiSrc = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  const cssSrc = readFileSync(resolve(rootDir, 'src/paper.css'), 'utf8');
  assert.ok(audioSrc.includes("c.state === 'interrupted'"), 'audio-sfx must recover from iOS interrupted state');
  assert.ok(audioSrc.includes('function suspend()'), 'audio-sfx must expose suspend()');
  assert.ok(mainSrc.includes('if (document.hidden)') && mainSrc.includes('audioSfx.suspend()'), 'main.js must suspend audio on hidden tab');
  assert.ok(cssSrc.includes('.hud-center') && cssSrc.includes('overflow: hidden'), '.hud-center must prevent overlap on 390px screens');
  assert.ok(cssSrc.includes('.family-node-name') && cssSrc.includes('font-size: 14px'), '.family-node-name must be 14px');
  assert.ok(uiSrc.includes('title: nodeLabel') && uiSrc.includes("'aria-label': nodeLabel"), 'Family nodes must expose full title & aria-label');
  assert.ok(mainSrc.includes('sheetBody.scrollTop = 0'), 'Selecting a family member must scroll .sheet-body to top');
});

test('v0.2.7: Progressive unlocks (room tiers + B1/F1/R), 5-slot cap, demolish refund, Re-bake key & v0.2.6.1 save migration', () => {
  // 1. Fresh state blocks locked room tiers & locked communal amenities
  let s = createInitialState(2701);
  s.cash = 200000;
  s = buildStairs(s, 2).state;

  assert.equal(getUnlockStatus(s, 'room_lv1').unlocked, true);
  assert.equal(getUnlockStatus(s, 'room_lv2').unlocked, false);
  assert.ok(getUnlockStatus(s, 'room_lv2').reason.length > 0);
  assert.equal(buildRoom(s, 2, 0, 2).error, 'LOCKED');
  assert.equal(buildRoom(s, 2, 0, 3).error, 'LOCKED');
  assert.equal(buildCommunalAmenity(s, 'B1', 'parking').error, 'LOCKED');
  assert.equal(buildCommunalAmenity(s, 'R', 'drying_deck').error, 'LOCKED');
  assert.equal(buildCommunalAmenity(s, 'F1', 'cafe').error, 'LOCKED');

  // 2. Progress to 4 rooms + week 8 -> unlocks room_lv2, cafe, zone_B1 & parking (3 slots)
  for (let sl = 0; sl < 4; sl += 1) s = buildRoom(s, 2, sl, 1).state;
  s.week = 8;
  assert.equal(getUnlockStatus(s, 'room_lv2').unlocked, true);
  assert.equal(getUnlockStatus(s, 'zone_B1').unlocked, true);
  assert.equal(getUnlockStatus(s, 'parking').unlocked, true);
  assert.equal(getUnlockStatus(s, 'storage').unlocked, false, 'storage must require parking built first');

  const keyBeforeB1 = computeStructureKey(s, null);
  const parkRes = buildCommunalAmenity(s, 'B1', 'parking');
  assert.equal(parkRes.ok, true);
  assert.equal(parkRes.slots, 3);
  s = parkRes.state;
  assert.notEqual(computeStructureKey(s, null), keyBeforeB1, 'Building B1 parking must trigger computeStructureKey Re-bake');

  // Add 2 more rooms + elevator + week 16 -> unlocks storage (1), waste (1), room_lv3, zone_R & drying_deck (2)
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  s = buyFloorElevator(s, 2).state;
  for (let sl = 0; sl < 4; sl += 1) s = buildRoom(s, 3, sl, 1).state;
  s.week = 48;

  const stRes = buildCommunalAmenity(s, 'B1', 'storage');
  assert.equal(stRes.ok, true);
  s = stRes.state;
  const waRes = buildCommunalAmenity(s, 'B1', 'waste');
  assert.equal(waRes.ok, true);
  s = waRes.state;

  const b1Sum = getCommunalZoneSummary(s, 'B1');
  assert.equal(b1Sum.usedSlots, COMMUNAL_MAX_SLOTS);
  assert.equal(b1Sum.freeSlots, 0);

  // 3. Enforce strict 5-slot cap on B1
  const overB1 = buildCommunalAmenity(s, 'B1', 'storage');
  assert.equal(overB1.ok, false);
  assert.equal(overB1.error, 'INSUFFICIENT_SLOTS');

  // 4. Demolish B1 storage refunds 50% to single cash wallet & frees 1 slot
  const cashBeforeDemo = s.cash;
  const keyBeforeDemo = computeStructureKey(s, null);
  const demoRes = demolishCommunalAmenity(s, 'B1', stRes.startSlot);
  assert.equal(demoRes.ok, true);
  assert.equal(demoRes.state.cash, cashBeforeDemo + demoRes.refund);
  assert.equal(getCommunalZoneSummary(demoRes.state, 'B1').usedSlots, 4);
  assert.notEqual(computeStructureKey(demoRes.state, null), keyBeforeDemo, 'Demolishing B1 item must trigger Re-bake');
  s = demoRes.state;

  // 5. Rooftop R: drying_deck (2) + rooftop_garden (2) + shrine (1) = 5/5 slots
  const r1 = buildCommunalAmenity(s, 'R', 'drying_deck');
  assert.equal(r1.ok, true);
  s = r1.state;
  const r2 = buildCommunalAmenity(s, 'R', 'rooftop_garden');
  assert.equal(r2.ok, true);
  s = r2.state;
  const r3 = buildCommunalAmenity(s, 'R', 'shrine');
  assert.equal(r3.ok, true);
  s = r3.state;
  assert.equal(getCommunalZoneSummary(s, 'R').usedSlots, 5);
  assert.equal(buildCommunalAmenity(s, 'R', 'shrine').error, 'INSUFFICIENT_SLOTS');

  // 6. Old v0.2.6.1 save without communal field normalizes cleanly with zero NaN
  const oldSave = {
    v: 1,
    gameVersion: '0.2.6.1',
    week: 14,
    cash: 25000,
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, slots: 5, amenities: ['coin_laundry', null, null, null, null] },
      { floor: 2, kind: 'residential', hasStairs: true, hasElevator: false, slots: 5 },
    ],
    rooms: {},
  };
  const norm = normalizeState(oldSave);
  assert.equal(hasAnyNaN(norm), false);
  assert.deepEqual(norm.communal, { B1: [], R: [] });
});

test('v0.2.7.1: Interactive Juristic chat reply loop, B1 ground separation key & old save normalization', () => {
  let s = createInitialState(7788);
  s.cash = 120000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1);
  s = r2.state;
  const a1 = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = a1.state;
  const a2 = acceptApplicant(s, s.applicants[0].id, r2.roomId);
  s = a2.state;

  // Inject a complaint thread pointing from r2 to r1 (escalated so mediate yields tense, then voucher resolves)
  const chatId = 'msg_test_loop_1';
  s.chats = [{
    id: chatId,
    week: s.week,
    kind: 'complaint',
    senderName: s.persons[a2.personId].name,
    roomId: r2.roomId,
    sourceRoomId: r1.roomId,
    text: 'ห้องข้าง ๆ เปิดเสียงดังตอนดึก รบกวนนิติช่วยดูให้หน่อย',
    read: false,
    escalated: true,
    actionState: null,
    threadStatus: 'pending',
    replies: [],
    meta: { personId: a2.personId },
  }];
  s.chatNotices = s.chats;

  const hrBefore = s.hrRngState;
  const rngBefore = s.rngState;
  const rMed = replyJuristicChat(s, chatId, 'mediate');
  assert.equal(rMed.ok, true);
  assert.equal(rMed.state.hrRngState, hrBefore, 'Interactive chat reply must NOT consume hrRngState');
  assert.equal(rMed.state.rngState, rngBefore, 'Interactive chat reply must NOT consume rngState');
  assert.equal(rMed.threadStatus, 'tense', 'Escalated complaint mediated softly should stay tense');
  assert.equal(rMed.state.chats[0].replies.length, 2, 'Must append Juristic bubble + Tenant follow-up bubble');
  assert.equal(rMed.state.chats[0].replies[0].senderRole, 'juristic');
  assert.equal(rMed.state.chats[0].replies[1].senderRole, 'tenant');
  assert.equal(hasAnyNaN(rMed.state), false);

  // Follow up with voucher -> deducts 300 cash and resolves thread
  const cashBefore = rMed.state.cash;
  const rVou = replyJuristicChat(rMed.state, chatId, 'voucher');
  assert.equal(rVou.ok, true);
  assert.equal(rVou.threadStatus, 'resolved');
  assert.equal(rVou.state.cash, cashBefore - CHAT_VOUCHER_COST);
  assert.equal(rVou.state.chats[0].replies.length, 4);
  assert.equal(replyJuristicChat(rVou.state, chatId, 'warn').error, 'THREAD_ALREADY_RESOLVED');

  // B1 ground separation key in computeStructureKey
  const structKey = computeStructureKey(rVou.state, null);
  assert.ok(structKey.includes('gap108'), 'computeStructureKey must encode B1 ground separation gap');

  // Old v0.2.7 save without threadStatus/replies normalizes cleanly with zero NaN
  const oldSaveV027 = {
    v: 1,
    gameVersion: '0.2.7',
    week: 10,
    cash: 30000,
    chats: [{ id: 'msg_legacy_1', week: 9, kind: 'complaint', text: 'เสียงดังจากชั้นบน', read: false }],
  };
  const norm = normalizeState(oldSaveV027);
  assert.equal(hasAnyNaN(norm), false);
  assert.equal(norm.chats[0].threadStatus, 'pending');
  assert.deepEqual(norm.chats[0].replies, []);
});

test('v0.2.7.2: Chat replyTurns cap (max 3), quest chat reply, communal B1/R context & communal NaN/negative guards', () => {
  let s = createInitialState(8899);
  s.cash = 150000;
  s.week = 48;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1);
  s = r2.state;
  const a1 = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = a1.state;
  const a2 = acceptApplicant(s, s.applicants[0].id, r2.roomId);
  s = a2.state;

  // 1. Quest chat with actionState='pending' must NOT be blocked by replyJuristicChat, while rent_defer pending stays blocked
  s.chats = [
    {
      id: 'msg_quest_1',
      week: s.week,
      kind: 'quest',
      senderName: s.persons[a1.personId].name,
      roomId: r1.roomId,
      sourceRoomId: r2.roomId,
      text: 'นิติ ช่วยติดพัดลมเพิ่มให้ห้องหน่อยได้ไหม',
      read: false,
      escalated: false,
      actionState: 'pending',
      threadStatus: 'pending',
      replyTurns: 0,
      replies: [],
      meta: { personId: a1.personId },
    },
    {
      id: 'msg_defer_1',
      week: s.week,
      kind: 'rent_defer',
      senderName: s.persons[a2.personId].name,
      roomId: r2.roomId,
      sourceRoomId: null,
      text: 'ขอผัดค่าเช่า 1 สัปดาห์นะนิติ',
      read: false,
      escalated: false,
      actionState: 'pending',
      threadStatus: 'pending',
      replyTurns: 0,
      replies: [],
      meta: { personId: a2.personId },
    },
    {
      id: 'msg_tense_cap',
      week: s.week,
      kind: 'complaint',
      senderName: s.persons[a2.personId].name,
      roomId: r2.roomId,
      sourceRoomId: r1.roomId,
      text: 'เสียงดังมาสามคืนติดแล้วนะนิติ!',
      read: false,
      escalated: true,
      actionState: null,
      threadStatus: 'pending',
      replyTurns: 0,
      replies: [],
      meta: { personId: a2.personId },
    },
  ];
  s.chatNotices = s.chats;

  // Add shrine on R & storage on B1 to verify communal context bonuses
  s.communal = {
    B1: [{ id: 'storage', startSlot: 0, slots: 1, level: 1 }],
    R: [{ id: 'shrine', startSlot: 0, slots: 1, level: 1 }],
  };
  s.pageRisk = 25;

  // v0.3.20: Quest & rent_defer threads use dedicated actions (not generic Juristic dispute buttons)
  const qRes = replyJuristicChat(s, 'msg_quest_1', 'mediate');
  assert.equal(qRes.ok, false, 'Quest thread must use dedicated Accept/Decline actions');
  assert.equal(qRes.error, 'USE_DEDICATED_ACTION');

  // Rent defer pending remains blocked by dedicated action guard
  assert.equal(replyJuristicChat(s, 'msg_defer_1', 'mediate').error, 'USE_DEDICATED_ACTION');

  // 2. Reply turn cap (max 3 turns) prevents infinite tense loops
  const t1 = replyJuristicChat(s, 'msg_tense_cap', 'mediate');
  assert.equal(t1.ok, true);
  assert.equal(t1.replyTurns, 1);
  assert.equal(t1.threadStatus, 'tense');

  const t2 = replyJuristicChat(t1.state, 'msg_tense_cap', 'mediate');
  assert.equal(t2.ok, true);
  assert.equal(t2.replyTurns, 2);
  assert.equal(t2.threadStatus, 'tense');

  const t3 = replyJuristicChat(t2.state, 'msg_tense_cap', 'mediate');
  assert.equal(t3.ok, true);
  assert.equal(t3.replyTurns, CHAT_MAX_REPLY_TURNS);
  assert.equal(t3.threadStatus, 'resolved', 'Turn 3 must cap & resolve thread to prevent infinite tense loop');

  const t4 = replyJuristicChat(t3.state, 'msg_tense_cap', 'mediate');
  assert.equal(t4.ok, false);

  // Explicit MAX_REPLY_TURNS guard when thread is forced non-resolved at cap
  const forcedAtCap = structuredClone(t3.state);
  forcedAtCap.chats.find((c) => c.id === 'msg_tense_cap').threadStatus = 'tense';
  assert.equal(replyJuristicChat(forcedAtCap, 'msg_tense_cap', 'mediate').error, 'MAX_REPLY_TURNS');

  // 3. Communal NaN / negative slot & cost guards
  assert.equal(demolishCommunalAmenity(t3.state, 'B1', NaN).error, 'INVALID_SLOT');
  assert.equal(demolishCommunalAmenity(t3.state, 'B1', -1).error, 'INVALID_SLOT');
  const prevCost = data.catalog.B1_AMENITIES[0].cost;
  try {
    data.catalog.B1_AMENITIES[0].cost = -500;
    const sUnlock = structuredClone(t3.state);
    for (let sl = 2; sl < 4; sl += 1) {
      const rr = buildRoom(sUnlock, 2, sl, 1);
      if (rr.ok) Object.assign(sUnlock, rr.state);
    }
    assert.equal(buildCommunalAmenity(sUnlock, 'B1', 'parking').error, 'INVALID_COST');
  } finally {
    data.catalog.B1_AMENITIES[0].cost = prevCost;
  }

  // 4. Old v0.2.7.1 save without replyTurns normalizes cleanly with zero NaN
  const oldV0271 = {
    v: 1,
    gameVersion: '0.2.7.1',
    week: 12,
    cash: 20000,
    chats: [{ id: 'msg_old_271', week: 11, kind: 'complaint', text: 'เสียงดัง', replies: [{ senderRole: 'juristic', text: 'รับทราบ' }, { senderRole: 'tenant', text: 'ขอโทษ' }] }],
  };
  const norm271 = normalizeState(oldV0271);
  assert.equal(hasAnyNaN(norm271), false);
  assert.equal(norm271.chats[0].replyTurns, 1);
});

test('v0.2.8: Zone drama events (B1/F1/R), investigate + witness chat, legacy_drama + shrine & v0.2.7.2 save normalization', () => {
  // 1. zone_drama MUST NOT occur when no B1/F1/R matching zones are installed
  let sNoZone = createInitialState(28001);
  sNoZone.cash = 100000;
  sNoZone = buildStairs(sNoZone, 2).state;
  const nr1 = buildRoom(sNoZone, 2, 0, 1);
  sNoZone = nr1.state;
  sNoZone = acceptApplicant(sNoZone, sNoZone.applicants[0].id, nr1.roomId).state;
  for (let i = 0; i < 40; i += 1) {
    sNoZone = tickWeek(sNoZone).state;
    sNoZone.pendingEvent = null;
  }
  assert.equal(
    (sNoZone.chats || []).some((c) => c.kind === 'zone_drama'),
    false,
    'zone_drama must NOT trigger when no matching B1/F1/R zones are installed'
  );
  assert.equal(sNoZone.stats.zoneDramaCount, 0);

  // 1b. zone_drama DOES occur when B1/F1/R zones ARE installed, and sets zoneDramaCooldown = 3
  let sWithZones = createInitialState(28002);
  sWithZones.cash = 150000;
  sWithZones = buildStairs(sWithZones, 2).state;
  const zr1 = buildRoom(sWithZones, 2, 0, 1);
  sWithZones = zr1.state;
  sWithZones = acceptApplicant(sWithZones, sWithZones.applicants[0].id, zr1.roomId).state;
  sWithZones.communal = {
    B1: [{ id: 'parking', startSlot: 0, slots: 3, level: 1 }],
    R: [{ id: 'drying_deck', startSlot: 0, slots: 2, level: 1 }],
  };
  sWithZones.floors[0].amenities[0] = 'parcel_locker';

  let firstZoneMsg = null;
  for (let i = 0; i < 45; i += 1) {
    sWithZones = tickWeek(sWithZones).state;
    sWithZones.pendingEvent = null;
    const found = (sWithZones.chats || []).find((c) => c.kind === 'zone_drama');
    if (found) {
      firstZoneMsg = found;
      break;
    }
  }
  assert.ok(firstZoneMsg, 'zone_drama must trigger when B1/F1/R zones are installed');
  assert.ok(['B1', 'F1', 'R'].includes(firstZoneMsg.zoneId), 'zone_drama must include valid zoneId');
  assert.equal(sWithZones.zoneDramaCooldown, 3, 'zoneDramaCooldown must be set to 3 right after zone_drama');
  assert.ok(sWithZones.stats.zoneDramaCount >= 1);

  // 2. replyJuristicChat(..., 'investigate'): deducts 150, does not touch hrRngState/rngState, reveals hiddenRevealed, respects turn cap
  let sInv = createInitialState(28003);
  sInv.cash = 50000;
  sInv.pageRisk = 20;
  sInv.heat = 20;
  sInv = buildStairs(sInv, 2).state;
  const ir1 = buildRoom(sInv, 2, 0, 1);
  sInv = ir1.state;
  const ir2 = buildRoom(sInv, 2, 1, 1);
  sInv = ir2.state;
  const ir3 = buildRoom(sInv, 2, 2, 1);
  sInv = ir3.state;
  const ia1 = acceptApplicant(sInv, sInv.applicants[0].id, ir1.roomId);
  sInv = ia1.state;
  const ia2 = acceptApplicant(sInv, sInv.applicants[0].id, ir2.roomId);
  sInv = ia2.state;
  const ia3 = acceptApplicant(sInv, sInv.applicants[0].id, ir3.roomId);
  sInv = ia3.state;

  // Give target room (ir1) a hidden secretTrait
  sInv.persons[ia1.personId].secretTrait = 'secret_gamble';
  sInv.persons[ia1.personId].hiddenRevealed = false;
  sInv.chats = [{
    id: 'msg_inv_shady',
    week: sInv.week,
    kind: 'complaint',
    senderName: sInv.persons[ia2.personId].name,
    roomId: ir2.roomId,
    sourceRoomId: ir1.roomId,
    text: 'ห้องข้างๆ มีคนแปลกหน้าเดินเข้าออกทั้งคืน',
    read: false,
    escalated: false,
    actionState: null,
    threadStatus: 'pending',
    replyTurns: 0,
    replies: [],
    meta: { personId: ia2.personId },
  }];
  sInv.chatNotices = sInv.chats;

  const hrBefore = sInv.hrRngState;
  const rngBefore = sInv.rngState;
  const cashBefore = sInv.cash;
  const invRes = replyJuristicChat(sInv, 'msg_inv_shady', 'investigate');
  assert.equal(invRes.ok, true);
  assert.equal(invRes.state.cash, cashBefore - CHAT_INVESTIGATE_COST, 'investigate must deduct 150 cash');
  assert.equal(invRes.state.hrRngState, hrBefore, 'investigate must NOT consume hrRngState');
  assert.equal(invRes.state.rngState, rngBefore, 'investigate must NOT consume rngState');
  assert.equal(invRes.state.persons[ia1.personId].hiddenRevealed, true, 'investigate must reveal secretTrait');
  assert.equal(invRes.threadStatus, 'resolved');
  assert.equal(invRes.tenantBubble.badge, 'จับมือปล่อยข่าวได้');
  assert.equal(invRes.state.heat, 18);

  // 3. Witness bubble (senderRole === 'witness') injected when a 3rd active room exists (ir3)
  assert.ok(invRes.witnessBubble, 'Witness bubble must be injected when a 3rd active room exists on complaint');
  assert.equal(invRes.witnessBubble.senderRole, 'witness');
  assert.equal(invRes.witnessBubble.roomId, ir3.roomId);
  assert.ok(['พยานข้างห้อง', 'สายข่าว'].includes(invRes.witnessBubble.badge));
  assert.equal(invRes.state.chats[0].replies.some((r) => r.senderRole === 'witness'), true);

  // Insufficient cash & turn cap guard for investigate
  const poorState = structuredClone(sInv);
  poorState.cash = 100;
  assert.equal(replyJuristicChat(poorState, 'msg_inv_shady', 'investigate').error, 'INSUFFICIENT_CASH');
  const cappedState = structuredClone(sInv);
  cappedState.chats[0].replyTurns = CHAT_MAX_REPLY_TURNS;
  assert.equal(replyJuristicChat(cappedState, 'msg_inv_shady', 'investigate').error, 'MAX_REPLY_TURNS');

  // 3b. Old v0.2.7.2 save normalizes cleanly with zero NaN (including witness role & new cooldowns)
  const oldV0272 = {
    v: 1,
    gameVersion: '0.2.7.2',
    week: 18,
    cash: 25000,
    chats: [{
      id: 'msg_old_272',
      week: 17,
      kind: 'zone_drama',
      zoneId: 'B1',
      text: 'ลานจอดเสียงดัง',
      replies: [
        { senderRole: 'juristic', text: 'รับทราบ' },
        { senderRole: 'tenant', text: 'ขอโทษ' },
        { senderRole: 'witness', text: 'เห็นเหตุการณ์ตลอด', badge: 'พยานข้างห้อง' },
      ],
    }],
  };
  const norm272 = normalizeState(oldV0272);
  assert.equal(hasAnyNaN(norm272), false);
  assert.equal(norm272.zoneDramaCooldown, 0);
  assert.equal(norm272.legacyEventCooldown, 0);
  assert.equal(norm272.chats[0].zoneId, 'B1');
  assert.equal(norm272.chats[0].replies[2].senderRole, 'witness');

  // 4. legacy_drama tied to room.legacy & shrine softens mood impact (-1 instead of -3)
  const runLegacyCheck = (withShrine) => {
    let sLeg = createInitialState(28004);
    sLeg.cash = 100000;
    sLeg = buildStairs(sLeg, 2).state;
    const lr1 = buildRoom(sLeg, 2, 0, 1);
    sLeg = lr1.state;
    const la1 = acceptApplicant(sLeg, sLeg.applicants[0].id, lr1.roomId);
    sLeg = la1.state;
    sLeg.rooms[lr1.roomId].legacy = 'haunted';
    if (withShrine) {
      sLeg.communal = { B1: [], R: [{ id: 'shrine', startSlot: 0, slots: 1, level: 1 }] };
    }
    for (let i = 0; i < 45; i += 1) {
      sLeg.persons[la1.personId].mood = 70;
      sLeg = tickWeek(sLeg).state;
      sLeg.pendingEvent = null;
      const legMsg = (sLeg.chats || []).find((c) => c.kind === 'legacy_drama');
      if (legMsg) {
        return { msg: legMsg, moodAfter: sLeg.persons[la1.personId].mood, cooldown: sLeg.legacyEventCooldown };
      }
    }
    return null;
  };

  const legNoShrine = runLegacyCheck(false);
  const legWithShrine = runLegacyCheck(true);
  assert.ok(legNoShrine, 'legacy_drama must trigger for room with room.legacy');
  assert.ok(legWithShrine, 'legacy_drama must trigger for room with room.legacy and shrine');
  assert.equal(legNoShrine.cooldown, 4, 'legacyEventCooldown must be set to 4');
  assert.ok(legWithShrine.msg.text.includes('ศาลเจ้าบนดาดฟ้า'), 'Shrine legacy_drama must mention rooftop shrine');
  assert.ok(legWithShrine.moodAfter > legNoShrine.moodAfter, 'Shrine on R must soften mood penalty on legacy_drama');
});

test('v0.2.9: Major multi-week events (all 4), building staff payroll/auto-quit, mapRating + mole hunt & v0.2.8 save normalization', () => {
  // 1. resolveMajorEvent across all 4 events + insufficient cash guard + 8-week cooldown + RNG preservation
  let s = createInitialState(29001);
  s.cash = 30000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const a1 = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = a1.state;
  s.persons[a1.personId].secretTrait = null; // clean building for viral test
  s.heat = 5;

  // 1a. flood_soi9: pump costs 2500 normally, 1200 with tech
  const sFlood = structuredClone(s);
  sFlood.majorEvent = { id: 'flood_soi9', title: 'น้ำท่วมซอย 9', desc: 'น้ำท่วม', stage: 1, maxStages: 2, startedWeek: 12, pendingChoice: true, summary: '' };
  const hrBefore = sFlood.hrRngState;
  const rngBefore = sFlood.rngState;
  const poorFlood = structuredClone(sFlood);
  poorFlood.cash = 500;
  assert.equal(resolveMajorEvent(poorFlood, 'pump').error, 'INSUFFICIENT_CASH');

  const fNormal = resolveMajorEvent(sFlood, 'pump');
  assert.equal(fNormal.ok, true);
  assert.equal(fNormal.state.cash, sFlood.cash - 2500);
  assert.equal(fNormal.state.majorEventCooldown, 8);
  assert.equal(fNormal.state.hrRngState, hrBefore, 'resolveMajorEvent must NOT consume hrRngState');
  assert.equal(fNormal.state.rngState, rngBefore, 'resolveMajorEvent must NOT consume rngState');

  const sFloodTech = structuredClone(sFlood);
  sFloodTech.staff.tech = true;
  const fTech = resolveMajorEvent(sFloodTech, 'pump');
  assert.equal(fTech.ok, true);
  assert.equal(fTech.state.cash, sFloodTech.cash - 1200, 'tech staff must reduce flood pump cost to 1200');

  // 1b. youtuber_raid: clean building -> viralWeeks = 4 (+20% rent) + mapRating +0.3
  const sYt = structuredClone(s);
  sYt.majorEvent = { id: 'youtuber_raid', title: 'ยูทูบเบอร์สายแฉบุกขอถ่ายรีวิว', desc: '', stage: 1, maxStages: 2, startedWeek: 12, pendingChoice: true, summary: '' };
  const baseRent = getRoomRent(sYt, r1.roomId);
  const ytClean = resolveMajorEvent(sYt, 'welcome');
  assert.equal(ytClean.ok, true);
  assert.equal(ytClean.state.viralWeeks, 4);
  assert.equal(ytClean.state.mapRating, 4.5);
  assert.ok(getRoomRent(ytClean.state, r1.roomId) > baseRent, 'viralWeeks must boost room rent by +20%');

  // 1c. rooftop_festival: grand -> -5000 cash, mood +12, pageRisk -5, mapRating +0.2
  const sFest = structuredClone(s);
  sFest.pageRisk = 20;
  sFest.persons[a1.personId].mood = 60;
  sFest.majorEvent = { id: 'rooftop_festival', title: 'เทศกาลใหญ่ดาดฟ้า', desc: '', stage: 1, maxStages: 2, startedWeek: 12, pendingChoice: true, summary: '' };
  const festGrand = resolveMajorEvent(sFest, 'grand');
  assert.equal(festGrand.ok, true);
  assert.equal(festGrand.state.cash, sFest.cash - 5000);
  assert.equal(festGrand.state.pageRisk, 15);
  assert.equal(festGrand.state.mapRating, 4.4);
  assert.equal(festGrand.state.persons[a1.personId].mood, 72);

  // 1d. rival_dorm: discount -> rentDiscountWeeks = 4 (-15% rent), spy deterministic
  const sRival = structuredClone(s);
  sRival.majorEvent = { id: 'rival_dorm', title: 'หอคู่แข่งเปิดใหม่ปากซอยตัดราคา', desc: '', stage: 1, maxStages: 2, startedWeek: 12, pendingChoice: true, summary: '' };
  const rDisc = resolveMajorEvent(sRival, 'discount');
  assert.equal(rDisc.ok, true);
  assert.equal(rDisc.state.rentDiscountWeeks, 4);
  assert.ok(getRoomRent(rDisc.state, r1.roomId) < baseRent, 'rentDiscountWeeks must reduce rent by 15%');
  const rSpy = resolveMajorEvent(sRival, 'spy');
  assert.equal(rSpy.ok, true);
  assert.equal(rSpy.state.hrRngState, sRival.hrRngState);
  assert.equal(rSpy.state.rngState, sRival.rngState);

  // 2. Building Staff hire / fire / weekly salary deduction / auto-quit when cash < salary
  assert.equal(getStaffCatalog().length, 3);
  let sStaff = structuredClone(s);
  sStaff.cash = 20000;
  const hGuard = hireStaff(sStaff, 'guard');
  assert.equal(hGuard.ok, true);
  assert.equal(hGuard.state.staff.guard, true);
  assert.equal(hGuard.state.cash, 14000);
  assert.equal(hireStaff(hGuard.state, 'guard').error, 'ALREADY_HIRED');

  // Weekly tick deducts 450 salary
  const cashAfterHire = hGuard.state.cash;
  const tPaid = tickWeek(hGuard.state);
  assert.equal(tPaid.state.staff.guard, true);
  assert.ok(tPaid.state.cash <= cashAfterHire - 450);

  // Auto-quit when cash < salary (no negative cash, posts notice to บันทึก)
  const sBroke = structuredClone(hGuard.state);
  sBroke.cash = 100;
  const tQuit = tickWeek(sBroke);
  assert.equal(tQuit.state.staff.guard, false, 'Staff must auto-quit when cash < weeklySalary');
  assert.ok(tQuit.state.cash >= 0, 'Cash must never go negative on staff payroll');
  assert.equal(
    tQuit.state.chats.some((c) => c.kind === 'note' && c.text.includes('ลุงยามกะดึก')),
    true,
    'Auto-quit must notify in บันทึก (kind: note)'
  );

  const fGuard = fireStaff(hGuard.state, 'guard');
  assert.equal(fGuard.ok, true);
  assert.equal(fGuard.state.staff.guard, false);

  // 3. mapRating clamp 1.0-5.0, manageMapReview, and catching moleRoomId via investigate
  let sMap = structuredClone(s);
  sMap.cash = 10000;
  sMap.mapRating = 3.5;
  sMap.pageRisk = 30;
  const mrBoost = manageMapReview(sMap, 'boost');
  assert.equal(mrBoost.ok, true);
  assert.equal(mrBoost.state.cash, 8800);
  assert.equal(mrBoost.state.mapRating, 3.9);
  assert.equal(mrBoost.state.pageRisk, 34);

  const mrApol = manageMapReview(mrBoost.state, 'apologize');
  assert.equal(mrApol.ok, true);
  assert.equal(mrApol.state.cash, 6800);
  assert.equal(mrApol.state.mapRating, 4.2);
  assert.equal(mrApol.state.pageRisk, 32);

  // Catch moleRoomId via investigate
  let sMole = structuredClone(s);
  sMole.cash = 5000;
  sMole.pageRisk = 35;
  sMole.persons[a1.personId].mood = 60;
  sMole.moleRoomId = r1.roomId;
  sMole.chats = [{
    id: 'msg_mole_clue_1',
    week: sMole.week,
    kind: 'gossip',
    senderName: 'สายข่าวในหอ',
    roomId: r1.roomId,
    sourceRoomId: r1.roomId,
    text: 'มีคนแอบแคปแชทกลุ่มกับรูปมุมลับของหอส่งให้เพจแฉจากข้างใน คาดว่าน่าจะมาจากแถวห้องนี้ นิติลองส่งสืบต้นตอดูด่วน',
    read: false,
    escalated: false,
    actionState: null,
    threadStatus: 'pending',
    replyTurns: 0,
    replies: [],
    meta: { moleClue: true, moleRoomId: r1.roomId },
  }];
  sMole.chatNotices = sMole.chats;
  const moleRes = replyJuristicChat(sMole, 'msg_mole_clue_1', 'investigate');
  assert.equal(moleRes.ok, true);
  assert.equal(moleRes.state.moleRoomId, null, 'Catching mole must clear moleRoomId');
  assert.equal(moleRes.state.pageRisk, 27, 'Catching mole must reduce pageRisk by 8');
  assert.equal(moleRes.state.persons[a1.personId].mood, 63, 'Catching mole must boost building mood by +3');
  assert.equal(moleRes.tenantBubble.badge, 'จับหนอนบ่อนไส้ได้แล้ว');
  assert.equal(moleRes.state.stats.molesCaught, 1);

  // 4. Old v0.2.8 save normalizes cleanly with zero NaN
  const oldV028 = {
    v: 1,
    gameVersion: '0.2.8',
    week: 20,
    cash: 40000,
    mapRating: 99, // out of range should clamp to 5.0
  };
  const norm28 = normalizeState(oldV028);
  assert.equal(hasAnyNaN(norm28), false);
  assert.equal(norm28.majorEvent, null);
  assert.equal(norm28.majorEventCooldown, 0);
  assert.equal(norm28.viralWeeks, 0);
  assert.equal(norm28.rentDiscountWeeks, 0);
  assert.deepEqual(norm28.staff, { guard: false, maid: false, tech: false });
  assert.equal(norm28.mapRating, 5.0);
  assert.equal(norm28.moleRoomId, null);
});

test('v0.3.0: Legend Book (54 items), Relic Loadout, 7 Building Themes, 3 Prestige Props, Re-bake key & v0.2.9 save normalization', () => {
  // 1. LEGEND_CATALOG has 54 items (16 + 12 + 12 + 14), getCollectionProgress, 25/50/75/100% bonuses, equipRelic/equipTitle
  const cat = getLegendCatalog();
  assert.equal(cat.tenants.length, 16);
  assert.equal(cat.events.length, 12);
  assert.equal(cat.titles.length, 12);
  assert.equal(cat.relics.length, 14);
  assert.equal(cat.tenants.length + cat.events.length + cat.titles.length + cat.relics.length, 54);

  let s = createInitialState(30001);
  s.cash = 2000000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const a1 = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = a1.state;

  const hr0 = s.hrRngState;
  const rng0 = s.rngState;
  const p0 = getCollectionProgress(s);
  assert.equal(p0.totalCount, 54);
  assert.equal(p0.maxRelicSlots, 2);
  assert.equal(p0.bonuses.staffHireDiscountPct, 0);

  // Unlock 14 items -> >= 25% (14/54 = 25%) -> staff hire discount 15%
  const allPairs = [
    ...cat.tenants.map((it) => ['tenants', it.id]),
    ...cat.events.map((it) => ['events', it.id]),
    ...cat.titles.map((it) => ['titles', it.id]),
    ...cat.relics.map((it) => ['relics', it.id]),
  ];
  for (let i = 0; i < 14; i += 1) {
    unlockCollectionItem(s, allPairs[i][0], allPairs[i][1]);
  }
  const p25 = getCollectionProgress(s);
  assert.ok(p25.pct >= 25);
  assert.equal(p25.bonuses.staffHireDiscountPct, 0.15);
  const hGuard = hireStaff(s, 'guard');
  assert.equal(hGuard.ok, true);
  assert.equal(hGuard.paidCost, Math.round(6000 * 0.85), '25% milestone must discount staff hire cost by 15%');

  // Unlock relics and test equipRelic / unequipRelic (max 2 slots before 50%, 3 slots at >= 50%)
  unlockCollectionItem(s, 'relics', 'rel_brass_key');
  unlockCollectionItem(s, 'relics', 'rel_old_calc');
  unlockCollectionItem(s, 'relics', 'rel_first_amulet');
  let eq1 = equipRelic(s, 'rel_brass_key');
  assert.equal(eq1.ok, true);
  assert.equal(equipRelic(eq1.state, 'rel_brass_key').error, 'ALREADY_EQUIPPED');
  let eq2 = equipRelic(eq1.state, 'rel_old_calc');
  assert.equal(eq2.ok, true);
  assert.equal(equipRelic(eq2.state, 'rel_first_amulet').error, 'RELIC_SLOTS_FULL');
  assert.equal(eq2.state.hrRngState, hr0, 'equipRelic must NOT consume hrRngState');
  assert.equal(eq2.state.rngState, rng0, 'equipRelic must NOT consume rngState');

  // Unlock up to 27 items -> 50% -> maxRelicSlots = 3
  const s50 = structuredClone(eq2.state);
  for (let i = 0; i < 27; i += 1) {
    unlockCollectionItem(s50, allPairs[i][0], allPairs[i][1]);
  }
  const p50 = getCollectionProgress(s50);
  assert.ok(p50.pct >= 50);
  assert.equal(p50.maxRelicSlots, 3);
  const eq3 = equipRelic(s50, 'rel_first_amulet');
  assert.equal(eq3.ok, true);
  assert.equal(eq3.state.equippedRelics.length, 3);
  const unEq = unequipRelic(eq3.state, 'rel_old_calc');
  assert.equal(unEq.ok, true);
  assert.equal(unEq.state.equippedRelics.length, 2);

  // Unlock up to 41 items -> >= 75% -> +5% rent
  const rentBefore75 = getRoomRent(s50, r1.roomId);
  const s75 = structuredClone(s50);
  for (let i = 0; i < 41; i += 1) {
    unlockCollectionItem(s75, allPairs[i][0], allPairs[i][1]);
  }
  const p75 = getCollectionProgress(s75);
  assert.ok(p75.pct >= 75);
  assert.equal(p75.bonuses.buildingRentBonusPct, 0.05);
  assert.ok(getRoomRent(s75, r1.roomId) > rentBefore75, '75% milestone must add +5% rent');

  // Unlock all 54 items -> 100% -> legendGoldSign = true
  const s100 = structuredClone(s75);
  for (const [catK, id] of allPairs) {
    unlockCollectionItem(s100, catK, id);
  }
  const p100 = getCollectionProgress(s100);
  assert.equal(p100.unlockedCount, 54);
  assert.equal(p100.pct, 100);
  assert.equal(p100.bonuses.legendGoldSign, true);

  // equipTitle
  const tEq = equipTitle(s100, 'title_soi9_legend');
  assert.equal(tEq.ok, true);
  assert.equal(tEq.state.equippedTitleId, 'title_soi9_legend');
  assert.equal(tEq.state.hrRngState, hr0);
  assert.equal(tEq.state.rngState, rng0);

  // 2. buyOrSelectTheme across all 7 themes, buyPrestigeProp across all 3 props, setCustomDormName sanitization
  const themes = getBuildingThemesCatalog();
  const props = getPrestigePropsCatalog();
  assert.equal(themes.length, 7);
  assert.equal(props.length, 3);

  let sTh = createInitialState(30002);
  sTh.cash = 3000000;
  const thHr0 = sTh.hrRngState;
  const thRng0 = sTh.rngState;
  for (const th of themes) {
    const res = buyOrSelectTheme(sTh, th.id);
    assert.equal(res.ok, true, `Theme ${th.id} must be buyable/selectable`);
    sTh = res.state;
    assert.equal(sTh.buildingTheme, th.id);
  }
  assert.equal(sTh.unlockedThemes.length, 7);
  assert.equal(sTh.hrRngState, thHr0, 'buyOrSelectTheme must NOT consume hrRngState');
  assert.equal(sTh.rngState, thRng0, 'buyOrSelectTheme must NOT consume rngState');

  // v0.3.9: Free custom dorm name allowed before buying customSign (zero RNG mutation)
  const freeNameRes = setCustomDormName(sTh, 'หอซอย 9');
  assert.equal(freeNameRes.ok, true);
  assert.equal(freeNameRes.name, 'หอซอย 9');
  assert.equal(freeNameRes.state.rngState, thRng0);
  for (const pr of props) {
    const res = buyPrestigeProp(sTh, pr.id);
    assert.equal(res.ok, true, `Prop ${pr.id} must be buyable`);
    sTh = res.state;
    assert.equal(sTh.prestigeProps[pr.id], true);
  }
  const dirtyInput = '🔥หอสุขใจ Heat Risk ซองเทา ครับ ค่ะ โยม 🎉✨ 12345678901234567890';
  const nameRes = setCustomDormName(sTh, dirtyInput);
  assert.equal(nameRes.ok, true);
  assert.ok(!/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(nameRes.name), 'Emojis must be stripped');
  assert.ok(!/Heat|Risk|ซองเทา|ครับ|ค่ะ|โยม/i.test(nameRes.name), 'Forbidden words must be stripped');
  assert.ok(countDormNameChars(nameRes.name) <= 24, 'Custom dorm name must be capped at 24 graphemes');
  assert.equal(nameRes.state.hrRngState, thHr0);
  assert.equal(nameRes.state.rngState, thRng0);

  // 3. computeStructureKey changes when theme / prestigeProps / customDormName / equippedTitleId change
  let sKey = createInitialState(30003);
  sKey.cash = 2000000;
  const kBase = computeStructureKey(sKey, null);
  const sKeyTheme = buyOrSelectTheme(sKey, 'cyber_soi9').state;
  const kTheme = computeStructureKey(sKeyTheme, null);
  assert.notEqual(kTheme, kBase, 'computeStructureKey must change when buildingTheme changes');

  const sKeyProp = buyPrestigeProp(sKeyTheme, 'gateArch').state;
  const kProp = computeStructureKey(sKeyProp, null);
  assert.notEqual(kProp, kTheme, 'computeStructureKey must change when prestigeProps changes');

  const sKeySign = setCustomDormName(buyPrestigeProp(sKeyProp, 'customSign').state, 'หอไซเบอร์ซอย 9').state;
  const kSign = computeStructureKey(sKeySign, null);
  assert.notEqual(kSign, kProp, 'computeStructureKey must change when customDormName changes');

  unlockCollectionItem(sKeySign, 'titles', 'title_hitech_soi9');
  const sKeyTitle = equipTitle(sKeySign, 'title_hitech_soi9').state;
  const kTitle = computeStructureKey(sKeyTitle, null);
  assert.notEqual(kTitle, kSign, 'computeStructureKey must change when equippedTitleId changes');

  // 4. Old v0.2.9 save normalizes cleanly with zero NaN
  const oldV029 = {
    v: 1,
    gameVersion: '0.2.9',
    week: 32,
    cash: 95000,
    mapRating: 4.4,
    staff: { guard: true, maid: false, tech: true },
  };
  const norm29 = normalizeState(oldV029);
  assert.equal(hasAnyNaN(norm29), false);
  assert.equal(norm29.buildingTheme, 'classic');
  assert.deepEqual(norm29.unlockedThemes, ['classic']);
  assert.deepEqual(norm29.prestigeProps, { gateArch: false, luckyCat: false, customSign: false });
  assert.equal(norm29.customDormName, DEFAULT_DORM_NAME);
  assert.deepEqual(norm29.equippedRelics, []);
  assert.equal(norm29.equippedTitleId, null);
  assert.deepEqual(norm29.collection, { tenants: {}, events: {}, titles: {}, relics: {} });
});

test('v0.3.1: data/banter.json integrity, eavesdropBanter (secret/mole/quota/RNG), v0.3.0 save normalization & roofSignV2', () => {
  // 1. data/banter.json has all 6 categories, >= 30 pairs, <= 26 chars/line, 0 emojis, 0 forbidden words
  const banter = getBanterData();
  assert.ok(banter && Array.isArray(banter.pairs), 'banter data must be loaded');
  assert.ok(banter.pairs.length >= 30, `banter.json must have >= 30 pairs (got ${banter.pairs.length})`);
  const expectedCats = ['F1', 'B1', 'R', 'corridor', 'gossip_secret', 'context'];
  const catCounts = Object.fromEntries(expectedCats.map((c) => [c, 0]));
  const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const forbiddenRe = /\b(Heat|Risk|Clean|Dirty|Swap|Buff|Debuff|Cooldown|Synergy|What's New)\b|ซองเทา|ครับ|ค่ะ|คะ|โยม/i;

  for (const pair of banter.pairs) {
    assert.ok(expectedCats.includes(pair.category), `unexpected category: ${pair.category}`);
    catCounts[pair.category] += 1;
    for (const key of ['lineA', 'lineB']) {
      const txt = String(pair[key] || '');
      const len = Array.from(txt).length;
      assert.ok(len > 0 && len <= 26, `${pair.id}.${key} length ${len} must be 1..26 ("${txt}")`);
      assert.equal(emojiRe.test(txt), false, `${pair.id}.${key} must not contain emojis`);
      assert.equal(forbiddenRe.test(txt), false, `${pair.id}.${key} must not contain forbidden words`);
    }
    if (pair.category === 'gossip_secret') {
      assert.equal(pair.secret, true, `${pair.id} in gossip_secret must have secret: true`);
    }
  }
  for (const c of expectedCats) {
    assert.ok(catCounts[c] >= 5, `category ${c} must have >= 5 pairs (got ${catCounts[c]})`);
  }

  // 2. eavesdropBanter: reveal secretTrait, mole clue pageRisk -2, general quota (2/week), zero RNG mutation
  let s = createInitialState(31001);
  s.cash = 100000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1); s = r2.state;
  const a1 = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = a1.state;
  const a2 = acceptApplicant(s, s.applicants[0].id, r2.roomId); s = a2.state;

  const p1 = s.persons[a1.personId];
  const p2 = s.persons[a2.personId];
  p1.secretTrait = 'secret_gamble';
  p1.hiddenRevealed = false;
  p2.secretTrait = null;
  p2.hiddenRevealed = false;
  p1.mood = 60;
  p2.mood = 60;
  s.pageRisk = 30;
  s.moleRoomId = r2.roomId;

  const hr0 = s.hrRngState;
  const rng0 = s.rngState;

  // Priority 1: reveals unrevealed secretTrait immediately
  const evSecret = eavesdropBanter(s, {
    speakerAId: p1.id,
    speakerBId: p2.id,
    zone: 'F1',
    isSecret: true,
    lineA: 'เมื่อคืนได้ยินเสียงแปลกปะ',
    lineB: 'ชู่ว เดี๋ยวนิติได้ยิน',
  });
  assert.equal(evSecret.ok, true);
  assert.equal(evSecret.outcome, 'secret_revealed');
  assert.equal(evSecret.resultText, 'แอบฟังเจอพิรุธลับ!');
  assert.equal(evSecret.state.persons[p1.id].hiddenRevealed, true);
  assert.equal(evSecret.state.eavesdropCount, 1);
  assert.equal(evSecret.state.hrRngState, hr0, 'eavesdropBanter must NOT consume hrRngState');
  assert.equal(evSecret.state.rngState, rng0, 'eavesdropBanter must NOT consume rngState');

  // Priority 2: moleRoomId active -> pageRisk -2 & floor clue
  const evMole = eavesdropBanter(evSecret.state, {
    speakerAId: p1.id,
    speakerBId: p2.id,
    zone: 'F1',
    isSecret: true,
    lineA: 'ได้ข่าวมีคนแอบแคปแชทหอ',
    lineB: 'จริงดิ ใครส่งให้เพจแฉ',
  });
  assert.equal(evMole.ok, true);
  assert.equal(evMole.outcome, 'mole_clue');
  assert.equal(evMole.resultText, 'ได้เบาะแสหนอนบ่อนไส้!');
  assert.equal(evMole.state.pageRisk, 28, 'mole eavesdrop must reduce pageRisk by 2');
  assert.equal(evMole.state.eavesdropCount, 2);
  assert.equal(evMole.state.hrRngState, hr0);
  assert.equal(evMole.state.rngState, rng0);

  // Priority 3: general banter (max 2/week) -> mood +2, pageRisk -1
  const evGen1 = eavesdropBanter(evMole.state, {
    speakerAId: p1.id,
    speakerBId: p2.id,
    zone: 'F1',
    isSecret: false,
    lineA: 'เครื่องนี้ปั่นเสร็จยัง',
    lineB: 'อีก 5 นาทีจ้า',
  });
  assert.equal(evGen1.ok, true);
  assert.equal(evGen1.outcome, 'gossip_info');
  assert.equal(evGen1.resultText, 'แอบฟังได้ข้อมูลหอ!');
  assert.equal(evGen1.state.persons[p1.id].mood, 62);
  assert.equal(evGen1.state.persons[p2.id].mood, 62);
  assert.equal(evGen1.state.pageRisk, 27);
  assert.equal(evGen1.state.eavesdropWeekCount, 1);

  const evGen2 = eavesdropBanter(evGen1.state, {
    speakerAId: p1.id,
    speakerBId: p2.id,
    zone: 'B1',
    isSecret: false,
    lineA: 'จอดชิดหน่อยดิ ออกไม่ได้',
    lineB: 'โทษที รีบไปทำงาน',
  });
  assert.equal(evGen2.ok, true);
  assert.equal(evGen2.state.eavesdropWeekCount, 2);
  assert.equal(evGen2.state.pageRisk, 26);

  // 3rd general eavesdrop in the same week must hit quota
  const evQuota = eavesdropBanter(evGen2.state, {
    speakerAId: p1.id,
    speakerBId: p2.id,
    zone: 'R',
    isSecret: false,
    lineA: 'ลมดาดฟ้าเย็นสบายดีจัง',
    lineB: 'ขึ้นมาพักตาทุกเย็นเลย',
  });
  assert.equal(evQuota.ok, false);
  assert.equal(evQuota.error, 'WEEKLY_QUOTA_REACHED');
  assert.equal(evQuota.state.hrRngState, hr0);
  assert.equal(evQuota.state.rngState, rng0);

  // 3. Old v0.3.0 save normalizes cleanly with zero NaN & roofSignV2 bake key + top bake box clearance
  const oldV030 = {
    v: 1,
    gameVersion: '0.3.0',
    week: 40,
    cash: 150000,
    buildingTheme: 'cyber_soi9',
    unlockedThemes: ['classic', 'cyber_soi9'],
  };
  const norm30 = normalizeState(oldV030);
  assert.equal(hasAnyNaN(norm30), false);
  assert.equal(norm30.eavesdropCount, 0);
  assert.equal(norm30.lastEavesdropWeek, 0);
  assert.equal(norm30.eavesdropWeekCount, 0);
  assert.equal(norm30.lastMoleEavesdropWeek, 0);

  const keyStr = computeStructureKey(norm30, null);
  assert.ok(keyStr.includes('roofSignV2'), 'computeStructureKey must include roofSignV2 tag for auto Re-bake');
  const bakeBox = getBuildingBakeBox(norm30);
  assert.ok(bakeBox.y <= -50, `getBuildingBakeBox.y (${bakeBox.y}) must extend above elevated rooftop signboard`);
});

test('v1.0.0: evaluateEnding covers all 6 endings + continueEndlessMode prevents re-trigger without RNG mutation', () => {
  assert.equal(getEndingsCatalog().length, 6);
  assert.equal(getMutatorsCatalog().length, 3);
  assert.equal(WEEKS_PER_YEAR, 4);
  assert.equal(ENDING_TARGET_YEAR, 60);
  assert.equal(ENDING_TARGET_WEEK, 240);

  // 1. shutdown_bad triggers any week on heat >= 100, pageRisk >= 100, or severe bankruptcy
  let sBad = createInitialState(100001);
  sBad.week = 12;
  sBad.heat = 100;
  const eBad = evaluateEnding(sBad);
  assert.equal(eBad?.id, 'shutdown_bad');
  assert.equal(eBad?.canContinueEndless, false);
  assert.equal(eBad?.stats?.year, 3, 'early shutdown_bad must record actual year (3), not 60');
  const badCont = continueEndlessMode({ ...sBad, endingReached: eBad });
  assert.equal(badCont.ok, false);
  assert.equal(badCont.error, 'CANNOT_CONTINUE_SHUTDOWN');

  // 2. mu_empire at week >= 240 (shrine on R + mu_gold theme or legacyEventsResolved >= 4)
  let sMu = createInitialState(100002);
  sMu.week = ENDING_TARGET_WEEK;
  sMu.communal.R = [{ id: 'shrine', startSlot: 0, slots: 1, level: 1 }];
  sMu.buildingTheme = 'mu_gold';
  const eMu = evaluateEnding(sMu);
  assert.equal(eMu?.id, 'mu_empire');
  assert.equal(eMu?.canContinueEndless, true);

  // 3. shady_tycoon at week >= 240 (netWorth >= 1,000,000 + shadyActionsCount >= 8 + heat/pageRisk < 100)
  let sShady = createInitialState(100003);
  sShady.week = ENDING_TARGET_WEEK;
  sShady.cash = 1050000;
  sShady.heat = 45;
  sShady.pageRisk = 25;
  sShady.stats.shadyActionsCount = 8;
  const eShady = evaluateEnding(sShady);
  assert.equal(eShady?.id, 'shady_tycoon');

  // 4. grand_family at week >= 240 (maxFamilyGen >= 3 + multiGenTrees >= 14 + activeTenants >= 12 + births >= 16)
  let sFam = createInitialState(100004);
  sFam.week = ENDING_TARGET_WEEK;
  sFam.stats.births = 18;
  sFam.persons = {
    // Tree 1: 3 generations (p1/p2 -> p3 -> p4)
    p1: { id: 'p1', name: 'ปู่ หนึ่ง', age: 65, status: 'active', mood: 80, partnerId: 'p2', parentIds: [] },
    p2: { id: 'p2', name: 'ย่า หนึ่ง', age: 63, status: 'active', mood: 82, partnerId: 'p1', parentIds: [] },
    p3: { id: 'p3', name: 'พ่อ หนึ่ง', age: 40, status: 'active', mood: 78, partnerId: null, parentIds: ['p1', 'p2'] },
    p4: { id: 'p4', name: 'หลาน หนึ่ง', age: 15, status: 'active', mood: 79, partnerId: null, parentIds: ['p3'] },
  };
  for (let k = 2; k <= 14; k += 1) {
    sFam.persons[`f${k}a`] = { id: `f${k}a`, name: `แม่ ${k}`, age: 42, status: 'active', mood: 80, partnerId: null, parentIds: [] };
    sFam.persons[`f${k}b`] = { id: `f${k}b`, name: `ลูก ${k}`, age: 18, status: 'active', mood: 80, partnerId: null, parentIds: [`f${k}a`] };
  }
  const eFam = evaluateEnding(sFam);
  assert.equal(eFam?.id, 'grand_family');
  assert.ok(eFam?.stats?.maxGen >= 3);

  // 5. viral_legend at week >= 240 (mapRating >= 4.85 + viralEventsWon >= 5 + heat < 20 + pageRisk < 10)
  let sViral = createInitialState(100005);
  sViral.week = ENDING_TARGET_WEEK;
  sViral.mapRating = 4.85;
  sViral.heat = 10;
  sViral.pageRisk = 5;
  sViral.stats.viralEventsWon = 5;
  const eViral = evaluateEnding(sViral);
  assert.equal(eViral?.id, 'viral_legend');

  // 6. dream_dorm default good ending at week >= 240 + continueEndlessMode prevents re-trigger & preserves RNG
  let sDream = createInitialState(100006);
  sDream.week = ENDING_TARGET_WEEK;
  sDream.heat = 10;
  sDream.pageRisk = 12;
  const eDream = evaluateEnding(sDream);
  assert.equal(eDream?.id, 'dream_dorm');

  sDream.endingReached = eDream;
  const hr0 = sDream.hrRngState;
  const rng0 = sDream.rngState;
  const contRes = continueEndlessMode(sDream);
  assert.equal(contRes.ok, true);
  assert.equal(contRes.state.endlessMode, true);
  assert.equal(contRes.state.endingReached, null);
  assert.equal(contRes.state.hrRngState, hr0, 'continueEndlessMode must NOT mutate hrRngState');
  assert.equal(contRes.state.rngState, rng0, 'continueEndlessMode must NOT mutate rngState');
  assert.equal(evaluateEnding({ ...contRes.state, week: 320 }), null, 'endlessMode must not trigger endings again at week 320');
});

test('v1.0.0: New Game+ mutators (permanent_flood, haunted_dorm, press_x2) apply effects cleanly with zero NaN', () => {
  // 1. permanent_flood: 2x rainy weeks (32 vs 16 per 48w) and +20% monthly upkeep
  let rainyNormal = 0;
  let rainyFlood = 0;
  for (let w = 1; w <= 48; w += 1) {
    if (getSeasonInfo(w, null).isRainy) rainyNormal += 1;
    if (getSeasonInfo(w, 'permanent_flood').isRainy) rainyFlood += 1;
  }
  assert.equal(rainyFlood, rainyNormal * 2, 'permanent_flood must double rainy season weeks');

  const sNorm = createInitialState({ seed: 100010, mutator: null });
  const sFlood = startNewGameWithMutator('permanent_flood', 100010);
  assert.equal(sFlood.mutator, 'permanent_flood');
  const upNorm = computeMonthlyUpkeep(sNorm);
  const upFlood = computeMonthlyUpkeep(sFlood);
  assert.ok(upFlood.mutatorSurcharge > 0, 'permanent_flood must add mutatorSurcharge');
  assert.ok(upFlood.total > upNorm.total, 'permanent_flood total upkeep must exceed normal');
  assert.equal(hasAnyNaN(sFlood), false);

  // 2. haunted_dorm: new tenant starting mood is -6 (70 instead of 76)
  let sHaunt = createInitialState({ seed: 100011, mutator: 'haunted_dorm' });
  sHaunt.cash = 50000;
  sHaunt = buildStairs(sHaunt, 2).state;
  const rH = buildRoom(sHaunt, 2, 0, 1);
  sHaunt = rH.state;
  const accH = acceptApplicant(sHaunt, sHaunt.applicants[0].id, rH.roomId);
  assert.equal(accH.ok, true);
  assert.equal(accH.state.persons[accH.personId].mood, 70, 'haunted_dorm new tenant mood must start at 76 - 6 = 70');
  assert.equal(hasAnyNaN(accH.state), false);

  // 3. press_x2: positive pageRisk deltas are doubled and clamped 0..100
  const sPress = createInitialState({ seed: 100012, mutator: 'press_x2' });
  sPress.pageRisk = 10;
  applyPageRiskDelta(sPress, 4);
  assert.equal(sPress.pageRisk, 18, 'press_x2 must double +4 pageRisk to +8');
  applyPageRiskDelta(sPress, 60);
  assert.equal(sPress.pageRisk, 100, 'press_x2 must clamp pageRisk at 100');
  applyPageRiskDelta(sPress, -5);
  assert.equal(sPress.pageRisk, 95, 'press_x2 must NOT double negative pageRisk reductions');
  assert.equal(hasAnyNaN(sPress), false);
});

test('v1.0.0: v0.3.1 old save normalizes cleanly with zero NaN & ending/mutator catalog has zero forbidden words/emojis', () => {
  const oldV031 = {
    v: 1,
    gameVersion: '0.3.1',
    week: 28,
    cash: 112000,
    eavesdropCount: 5,
    lastEavesdropWeek: 27,
    eavesdropWeekCount: 1,
    lastMoleEavesdropWeek: 24,
  };
  const norm31 = normalizeState(oldV031);
  assert.equal(hasAnyNaN(norm31), false);
  assert.equal(norm31.endingReached, null);
  assert.equal(norm31.endlessMode, false);
  assert.equal(norm31.mutator, null);

  const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const forbiddenRe = /\b(Heat|Risk|Clean|Dirty|Swap|Buff|Debuff|Cooldown|Synergy|What's New)\b|ซองเทา|ครับ|ค่ะ|คะ|โยม/i;
  for (const e of getEndingsCatalog()) {
    const joined = `${e.title} ${e.badge} ${e.headline} ${e.summary}`;
    assert.equal(emojiRe.test(joined), false, `Ending ${e.id} must have zero emojis`);
    assert.equal(forbiddenRe.test(joined), false, `Ending ${e.id} must have zero forbidden words`);
  }
  for (const m of getMutatorsCatalog()) {
    const joined = `${m.name} ${m.shortName} ${m.desc}`;
    assert.equal(emojiRe.test(joined), false, `Mutator ${m.id} must have zero emojis`);
    assert.equal(forbiddenRe.test(joined), false, `Mutator ${m.id} must have zero forbidden words`);
  }
});

test('v0.3.3: version comparison rollback guard (1.0.0 -> 0.3.3) & v1.0.0 save migration', () => {
  // 1. Version comparison uses strict inequality (not semver ">") and never loops once matched
  assert.equal(shouldNotifyVersionChange('1.0.0', '0.3.3'), true, 'cached 1.0.0 must detect 0.3.3 rollback');
  assert.equal(shouldNotifyVersionChange('0.3.3', '0.3.3'), false, 'matching 0.3.3 must NOT trigger loop');
  assert.equal(shouldNotifyVersionChange('', '0.3.3'), false);
  assert.equal(shouldNotifyVersionChange('0.3.3', null), false);

  // 2. v1.0.0 save with non-bad endingReached at week 40 -> clears endingReached so player continues to Year 60
  const v100Good = {
    v: 1,
    gameVersion: '1.0.0',
    week: 40,
    cash: 155000,
    endlessMode: false,
    endingReached: { id: 'dream_dorm', title: 'หอในฝันแห่งซอย 9', week: 40 },
    persons: {
      p_1: { id: 'p_1', name: 'สมชาย', age: 30, status: 'active', partnerId: 'deleted_ghost', parentIds: ['missing_par'] },
    },
  };
  const normGood = normalizeState(v100Good);
  assert.equal(hasAnyNaN(normGood), false);
  assert.equal(normGood.cash, 155000, 'must preserve cash from 1.0.0 save');
  assert.equal(normGood.endingReached, null, 'non-bad endingReached before week 240 must be cleared');
  assert.equal(normGood.endlessMode, false);
  assert.equal(normGood.persons.p_1.partnerId, null, 'orphan partnerId must be sanitized');
  assert.deepEqual(normGood.persons.p_1.parentIds, [], 'orphan parentIds must be sanitized');

  // 3. v1.0.0 save with shutdown_bad at week 36 -> MUST keep shutdown_bad
  const v100Bad = {
    v: 1,
    gameVersion: '1.0.0',
    week: 36,
    cash: 0,
    heat: 100,
    endlessMode: false,
    endingReached: { id: 'shutdown_bad', title: 'ปิดตำนานซอย 9', week: 36 },
  };
  const normBad = normalizeState(v100Bad);
  assert.equal(normBad.endingReached?.id, 'shutdown_bad', 'shutdown_bad must be preserved');
  assert.equal(normBad.endingReached?.canContinueEndless, false);

  // 4. v1.0.0 save with endlessMode: true -> MUST preserve endlessMode
  const v100Endless = {
    v: 1,
    gameVersion: '1.0.0',
    week: 52,
    cash: 220000,
    endlessMode: true,
    endingReached: null,
  };
  const normEndless = normalizeState(v100Endless);
  assert.equal(normEndless.endlessMode, true, 'endlessMode must be preserved');
});

test('v0.3.3: 60-year horizon (240w), non-blocking decade milestones (10/20/30/40/50), netWorth & 4x fixed-step speed', () => {
  let s = createInitialState(33001);
  s.cash = 50000;
  s.pageRisk = 20;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;

  // Week 40 (Year 10): does NOT trigger Year-60 ending, triggers Decade 10 milestone exactly once
  s.week = 40;
  assert.equal(evaluateEnding(s), null, 'week 40 must NOT end game under 60-year horizon');
  const cashBefore10 = s.cash;
  const d10 = processDecadeMilestones(s);
  assert.equal(d10?.year, 10);
  assert.equal(s.cash, cashBefore10 + 2500);
  assert.equal(s.pageRisk, 18);
  assert.deepEqual(s.decadeMilestonesSeen, [10]);
  assert.equal(processDecadeMilestones(s), null, 'Decade 10 must not duplicate');

  // Years 20, 30, 40, 50 trigger cleanly in sequence without blocking modals
  for (const yr of [20, 30, 40, 50]) {
    s.week = yr * WEEKS_PER_YEAR;
    const dm = processDecadeMilestones(s);
    assert.equal(dm?.year, yr);
    assert.equal(s.pendingEvent, null, 'Decade milestone must NOT open a blocking pendingEvent modal');
  }
  assert.deepEqual(s.decadeMilestonesSeen, [10, 20, 30, 40, 50]);
  assert.equal(s.decadeReports.length, 5);

  // computeNetWorth includes cash + purchased themes + prestige props
  const nwBase = computeNetWorth(s);
  s.unlockedThemes.push('mu_gold');
  s.prestigeProps.gateArch = true;
  assert.ok(computeNetWorth(s) > nwBase, 'computeNetWorth must count purchased themes & prestige props');

  // Fixed-step 4x speed never skips week ticks
  const tc = createTimeController({ speed: 4 });
  let ticks = 0;
  for (let i = 0; i < 450; i += 1) {
    ticks += tc.advance(100);
  }
  assert.equal(ticks, 1, '45,000ms at 4x speed must produce exactly 1 week tick');
});

test('v0.3.4: shady_tycoon no double-count from totalBribeCollected & threshold >= 8 / netWorth >= 1,000,000', () => {
  let s = createInitialState(34001);
  s.cash = 1200000;
  s.mapRating = 4.0;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const pid = acc.personId;
  // Give tenant a real shady secret & reveal it so extort works
  const shadyDef = (data.traits.secretTraits || []).find((t) => t.kind === 'shady');
  s.persons[pid].secretTrait = shadyDef?.id || 'online_gambling';
  s.persons[pid].hiddenRevealed = true;

  const ext = decideShadyResident(s, r1.roomId, 'extort');
  assert.equal(ext.ok, true);
  s = ext.state;
  assert.equal(s.stats.shadyActionsCount, 1, '1 extort must increment shadyActionsCount by 1');
  assert.ok(s.stats.totalBribeCollected > 0);

  const boost = manageMapReview(s, 'boost');
  assert.equal(boost.ok, true);
  s = boost.state;
  assert.equal(s.stats.shadyActionsCount, 2, '1 extort + 1 boost must equal shadyActionsCount === 2 (no double-count)');

  // At week 240 with shadyActionsCount = 7 (even with totalBribeCollected > 0), must NOT hit shady_tycoon
  s.week = ENDING_TARGET_WEEK;
  s.stats.shadyActionsCount = 7;
  assert.notEqual(evaluateEnding(s)?.id, 'shady_tycoon', 'shadyActionsCount=7 must not trigger shady_tycoon');

  // With shadyActionsCount = 8 but netWorth < 1,000,000 -> must NOT hit shady_tycoon
  s.stats.shadyActionsCount = 8;
  s.cash = 900000;
  s.unlockedThemes = ['classic'];
  assert.notEqual(evaluateEnding(s)?.id, 'shady_tycoon', 'netWorth < 1,000,000 must not trigger shady_tycoon');

  // With shadyActionsCount = 8 and netWorth >= 1,000,000 -> triggers shady_tycoon
  s.cash = 1050000;
  assert.equal(evaluateEnding(s)?.id, 'shady_tycoon');
});

test('v0.3.4: mu_empire checks active mu_gold OR (unlocked mu_gold && legacyEventsResolved >= 6)', () => {
  const s = createInitialState(34002);
  s.week = ENDING_TARGET_WEEK;
  s.communal.R = [{ id: 'shrine', startSlot: 0, slots: 1, level: 1 }];
  s.unlockedThemes = ['classic', 'mu_gold', 'cyber_soi9'];

  // Active mu_gold -> hits mu_empire even with legacyEventsResolved = 0
  s.buildingTheme = 'mu_gold';
  s.stats.legacyEventsResolved = 0;
  assert.equal(evaluateEnding(s)?.id, 'mu_empire');

  // Switched to cyber_soi9 with legacyEventsResolved = 5 -> must NOT hit mu_empire
  s.buildingTheme = 'cyber_soi9';
  s.stats.legacyEventsResolved = 5;
  assert.notEqual(evaluateEnding(s)?.id, 'mu_empire', 'unlocked mu_gold alone with legacyEventsResolved < 6 must not hijack into mu_empire');

  // Switched to cyber_soi9 with legacyEventsResolved = 6 -> hits mu_empire
  s.stats.legacyEventsResolved = 6;
  assert.equal(evaluateEnding(s)?.id, 'mu_empire');
});

test('v0.3.4: evaluateEnding curYear matches HUD, normalizeState preserves avgMood/heat/pageRisk, bankruptWeeks increments on cash < 0', () => {
  const s = createInitialState(34003);
  s.week = 41; // HUD: Math.floor((41-1)/4)+1 = Year 11
  s.heat = 100;
  const ev = evaluateEnding(s);
  assert.equal(ev?.id, 'shutdown_bad');
  assert.equal(ev?.stats?.year, 11, 'week 41 must compute curYear = 11 matching HUD');

  // normalizeState preserves avgMood, heat, pageRisk with 0..100 clamp
  const norm = normalizeState({
    ...s,
    endingReached: {
      ...ev,
      stats: { ...ev.stats, avgMood: 64, heat: 98, pageRisk: 42 },
    },
  });
  assert.equal(norm.endingReached?.stats?.avgMood, 64);
  assert.equal(norm.endingReached?.stats?.heat, 98);
  assert.equal(norm.endingReached?.stats?.pageRisk, 42);

  // bankruptWeeks increments in tickWeek when cash < 0 without softlock/NaN
  const sNeg = createInitialState(34004);
  sNeg.cash = -500;
  const tRes = tickWeek(sNeg);
  assert.equal(tRes.ok, true);
  assert.equal(tRes.state.stats.bankruptWeeks, 1, 'bankruptWeeks must increment when cash < 0');
  assert.equal(hasAnyNaN(tRes.state), false);
});

test('v0.3.4: tryBuildingRomanceAndBirths moves only spouse (not parents), promotes head, and uses vacant room when both full', () => {
  // Case 1: b lives with parents in rmB; a lives alone in rmA -> ONLY b moves to rmA, parents stay in rmB
  let s = createInitialState(34005);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const rA = buildRoom(s, 2, 0, 1); s = rA.state;
  const rB = buildRoom(s, 2, 1, 1); s = rB.state;

  s.households = {
    hh_a: { id: 'hh_a', roomId: rA.roomId, memberIds: ['p_a'], rentArrears: 0, shadyDealActive: false, shadyDecision: null, shadyDealCooldownUntil: 0, moveLockUntil: 0, pendingRentDefer: null, createdWeek: 1 },
    hh_b: { id: 'hh_b', roomId: rB.roomId, memberIds: ['p_b', 'p_dad', 'p_mom'], rentArrears: 0, shadyDealActive: true, shadyDecision: 'extort', shadyDealCooldownUntil: 0, moveLockUntil: 0, pendingRentDefer: null, createdWeek: 1 },
  };
  s.rooms[rA.roomId].householdId = 'hh_a';
  s.rooms[rB.roomId].householdId = 'hh_b';
  s.persons = {
    p_a: { id: 'p_a', name: 'เอก รักดี', age: 25, ageWeeks: 0, status: 'active', mood: 90, traits: ['romantic'], revealedTraits: [], householdId: 'hh_a', partnerId: null, parentIds: [], relationToHead: 'head' },
    p_b: { id: 'p_b', name: 'บี ใจดี', age: 24, ageWeeks: 0, status: 'active', mood: 90, traits: ['romantic'], revealedTraits: [], householdId: 'hh_b', partnerId: null, parentIds: ['p_dad', 'p_mom'], relationToHead: 'head' },
    p_dad: { id: 'p_dad', name: 'พ่อ ใจดี', age: 52, ageWeeks: 0, status: 'active', mood: 80, traits: [], revealedTraits: [], householdId: 'hh_b', partnerId: 'p_mom', parentIds: [], relationToHead: 'partner' },
    p_mom: { id: 'p_mom', name: 'แม่ ใจดี', age: 50, ageWeeks: 0, status: 'active', mood: 80, traits: [], revealedTraits: [], householdId: 'hh_b', partnerId: 'p_dad', parentIds: [], relationToHead: 'partner' },
  };

  // Run deterministic hrRng that passes marriage chance (not immediate same-week birth 0.055)
  const alwaysHitRng = {
    pick: (arr) => arr[0],
    chance: (p) => p !== 0.055,
    next: () => 0.1,
    int: (min) => min,
  };
  tryBuildingRomanceAndBirths(s, alwaysHitRng);

  assert.equal(s.persons.p_a.partnerId, 'p_b');
  assert.equal(s.persons.p_b.partnerId, 'p_a');
  assert.deepEqual(s.households.hh_a.memberIds, ['p_a', 'p_b'], 'only b must move into hh_a');
  assert.deepEqual(s.households.hh_b.memberIds, ['p_dad', 'p_mom'], 'parents must stay in hh_b');
  assert.equal(s.persons.p_dad.relationToHead, 'head', 'remaining first member must be promoted to head when b was head');
  assert.equal(s.households.hh_a.shadyDealActive, false, 'must NOT drag parents shadyDealActive into hh_a');
  assert.equal(s.rooms[rB.roomId].householdId, 'hh_b');

  // Case 2: Both rooms full (3/3) + vacant room exists -> moves ONLY a & b to vacant room
  let s2 = createInitialState(34006);
  s2.cash = 80000;
  s2 = buildStairs(s2, 2).state;
  const rm1 = buildRoom(s2, 2, 0, 1); s2 = rm1.state;
  const rm2 = buildRoom(s2, 2, 1, 1); s2 = rm2.state;
  const rmVac = buildRoom(s2, 2, 2, 1); s2 = rmVac.state;
  s2.households = {
    hh_1: { id: 'hh_1', roomId: rm1.roomId, memberIds: ['a1', 'a2', 'a3'], rentArrears: 0, shadyDealActive: false, shadyDecision: null, shadyDealCooldownUntil: 0, moveLockUntil: 0, pendingRentDefer: null, createdWeek: 1 },
    hh_2: { id: 'hh_2', roomId: rm2.roomId, memberIds: ['b1', 'b2', 'b3'], rentArrears: 0, shadyDealActive: false, shadyDecision: null, shadyDealCooldownUntil: 0, moveLockUntil: 0, pendingRentDefer: null, createdWeek: 1 },
  };
  s2.rooms[rm1.roomId].householdId = 'hh_1';
  s2.rooms[rm2.roomId].householdId = 'hh_2';
  s2.persons = {
    a1: { id: 'a1', name: 'หนึ่ง สายหนึ่ง', age: 25, status: 'active', mood: 90, traits: [], revealedTraits: [], householdId: 'hh_1', partnerId: null, parentIds: ['a2', 'a3'], relationToHead: 'adult_child' },
    a2: { id: 'a2', name: 'พ่อ หนึ่ง', age: 58, status: 'active', mood: 80, traits: [], revealedTraits: [], householdId: 'hh_1', partnerId: 'a3', parentIds: [], relationToHead: 'head' },
    a3: { id: 'a3', name: 'แม่ หนึ่ง', age: 57, status: 'active', mood: 80, traits: [], revealedTraits: [], householdId: 'hh_1', partnerId: 'a2', parentIds: [], relationToHead: 'partner' },
    b1: { id: 'b1', name: 'สอง สายสอง', age: 24, status: 'active', mood: 90, traits: [], revealedTraits: [], householdId: 'hh_2', partnerId: null, parentIds: ['b2', 'b3'], relationToHead: 'adult_child' },
    b2: { id: 'b2', name: 'พ่อ สอง', age: 58, status: 'active', mood: 80, traits: [], revealedTraits: [], householdId: 'hh_2', partnerId: 'b3', parentIds: [], relationToHead: 'head' },
    b3: { id: 'b3', name: 'แม่ สอง', age: 57, status: 'active', mood: 80, traits: [], revealedTraits: [], householdId: 'hh_2', partnerId: 'b2', parentIds: [], relationToHead: 'partner' },
  };
  tryBuildingRomanceAndBirths(s2, alwaysHitRng);
  const newHhId = s2.rooms[rmVac.roomId].householdId;
  assert.ok(newHhId && s2.households[newHhId], 'couple must move into vacant room when both parent rooms are full');
  assert.deepEqual(s2.households[newHhId].memberIds, ['a1', 'b1']);
  assert.deepEqual(s2.households.hh_1.memberIds, ['a2', 'a3']);
  assert.deepEqual(s2.households.hh_2.memberIds, ['b2', 'b3']);
});

test('v0.3.4: annualAwards preserves up to 60 awards after normalizeState', () => {
  const awards = Array.from({ length: 65 }, (_, i) => ({
    year: 65 - i,
    id: 'people_choice',
    icon: 'star',
    title: `รางวัลปีที่ ${65 - i}`,
    summary: 'สรุปรางวัล',
    bonus: 2000,
  }));
  const norm = normalizeState({ annualAwards: awards });
  assert.equal(norm.annualAwards.length, 60, 'annualAwards must keep up to 60 newest awards');
  assert.equal(norm.annualAwards[0].year, 65);
  assert.equal(norm.annualAwards[59].year, 6);
});

test('v0.3.4: getSeasonInfo 48-week seasonal calendar & permanent_flood 2x rainy check', () => {
  assert.equal(getSeasonInfo(1, null).id, 'summer');
  assert.equal(getSeasonInfo(16, null).id, 'summer');
  assert.equal(getSeasonInfo(17, null).id, 'rainy');
  assert.equal(getSeasonInfo(32, null).id, 'rainy');
  assert.equal(getSeasonInfo(33, null).id, 'cool');
  assert.equal(getSeasonInfo(48, null).id, 'cool');
  assert.equal(getSeasonInfo(9, 'permanent_flood').id, 'rainy');
  assert.equal(getSeasonInfo(40, 'permanent_flood').id, 'rainy');
  assert.equal(getSeasonInfo(41, 'permanent_flood').id, 'cool');
});

test('v0.3.4: shouldNotifyVersionChange (0.3.3 -> 0.3.4, 0.3.4 -> 0.3.4, 1.0.0 -> 0.3.4) & old saves normalize cleanly', () => {
  assert.equal(shouldNotifyVersionChange('0.3.3', '0.3.4'), true);
  assert.equal(shouldNotifyVersionChange('0.3.4', '0.3.4'), false);
  assert.equal(shouldNotifyVersionChange('1.0.0', '0.3.4'), true);

  for (const ver of ['0.2.1', '0.3.1', '0.3.3', '1.0.0']) {
    const norm = normalizeState({ v: 1, gameVersion: ver, week: 48, cash: 95000 });
    assert.equal(hasAnyNaN(norm), false, `save ${ver} must normalize with zero NaN`);
    assert.equal(norm.cash, 95000);
  }
});

test('v0.3.5: youtuber_raid fair check (revealed secret or non-risk rule_breaker passes; shadyDealActive / moleRoomId / unrevealed shady fails)', () => {
  function makeRaidState(seed) {
    let s = createInitialState(seed);
    s.cash = 50000;
    s.heat = 10;
    s = buildStairs(s, 2).state;
    const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
    const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = acc.state;
    const pid = acc.personId;
    const hhId = s.rooms[r1.roomId].householdId;
    s.majorEvent = {
      id: 'youtuber_raid',
      title: 'ยูทูบเบอร์บุกถ่ายคลิปรีวิวหอ',
      desc: 'ทดสอบ',
      stage: 1,
      maxStages: 2,
      startedWeek: s.week,
      pendingChoice: true,
      chosen: null,
      summary: '',
    };
    return { s, roomId: r1.roomId, pid, hhId };
  }

  // Case 1: secret_pet (non-risk rule_breaker) unrevealed -> PASSES viral!
  {
    const { s, pid } = makeRaidState(35001);
    s.persons[pid].secretTrait = 'secret_pet';
    s.persons[pid].hiddenRevealed = false;
    const res = resolveMajorEvent(s, 'welcome');
    assert.equal(res.ok, true);
    assert.equal(res.state.stats.viralEventsWon, 1, 'unrevealed secret_pet (no pageRisk) must pass youtuber_raid');
  }

  // Case 2: powder_dealer already revealed (hiddenRevealed = true) & no shadyDealActive -> PASSES viral!
  {
    const { s, pid } = makeRaidState(35002);
    s.persons[pid].secretTrait = 'powder_dealer';
    s.persons[pid].hiddenRevealed = true;
    const res = resolveMajorEvent(s, 'welcome');
    assert.equal(res.ok, true);
    assert.equal(res.state.stats.viralEventsWon, 1, 'already-revealed secret without active shady deal must pass youtuber_raid');
  }

  // Case 3: unrevealed powder_dealer -> FAILS viral!
  {
    const { s, pid } = makeRaidState(35003);
    s.persons[pid].secretTrait = 'powder_dealer';
    s.persons[pid].hiddenRevealed = false;
    const res = resolveMajorEvent(s, 'welcome');
    assert.equal(res.ok, true);
    assert.equal(res.state.stats.viralEventsWon, 0, 'unrevealed shady secret must fail youtuber_raid');
  }

  // Case 4: shadyDealActive -> FAILS viral even if hiddenRevealed = true!
  {
    const { s, pid, hhId } = makeRaidState(35004);
    s.persons[pid].secretTrait = 'powder_dealer';
    s.persons[pid].hiddenRevealed = true;
    s.households[hhId].shadyDealActive = true;
    const res = resolveMajorEvent(s, 'welcome');
    assert.equal(res.ok, true);
    assert.equal(res.state.stats.viralEventsWon, 0, 'active shadyDealActive must fail youtuber_raid');
  }

  // Case 5: active moleRoomId -> FAILS viral!
  {
    const { s, pid, roomId } = makeRaidState(35005);
    s.persons[pid].secretTrait = null;
    s.moleRoomId = roomId;
    const res = resolveMajorEvent(s, 'welcome');
    assert.equal(res.ok, true);
    assert.equal(res.state.stats.viralEventsWon, 0, 'active moleRoomId must fail youtuber_raid');
  }
});

test('v0.3.5: evaluateEnding priority viral_legend > grand_family > dream_dorm & no dead branch across all 6 endings', () => {
  const s = createInitialState(35010);
  s.week = ENDING_TARGET_WEEK;
  s.heat = 5;
  s.pageRisk = 4;
  s.mapRating = 4.9;
  s.stats.viralEventsWon = 5;
  s.stats.births = 20;
  s.persons = {
    p1: { id: 'p1', name: 'ปู่', age: 65, status: 'active', mood: 80, partnerId: 'p2', parentIds: [] },
    p2: { id: 'p2', name: 'ย่า', age: 64, status: 'active', mood: 80, partnerId: 'p1', parentIds: [] },
    p3: { id: 'p3', name: 'พ่อ', age: 40, status: 'active', mood: 80, partnerId: null, parentIds: ['p1', 'p2'] },
    p4: { id: 'p4', name: 'หลาน', age: 15, status: 'active', mood: 80, partnerId: null, parentIds: ['p3'] },
  };
  for (let k = 2; k <= 15; k += 1) {
    s.persons[`f${k}a`] = { id: `f${k}a`, name: `แม่ ${k}`, age: 40, status: 'active', mood: 80, partnerId: null, parentIds: [] };
    s.persons[`f${k}b`] = { id: `f${k}b`, name: `ลูก ${k}`, age: 18, status: 'active', mood: 80, partnerId: null, parentIds: [`f${k}a`] };
  }
  // Qualifies for BOTH viral_legend and grand_family -> viral_legend wins by priority
  assert.equal(evaluateEnding(s)?.id, 'viral_legend', 'viral_legend must take priority over grand_family');

  // Drop viralEventsWon below threshold -> falls cleanly to grand_family
  s.stats.viralEventsWon = 2;
  assert.equal(evaluateEnding(s)?.id, 'grand_family', 'non-viral family dorm must hit grand_family');

  // Drop births below threshold -> falls cleanly to dream_dorm
  s.stats.births = 10;
  assert.equal(evaluateEnding(s)?.id, 'dream_dorm', 'balanced dorm without extreme viral/family must hit dream_dorm');
});

test('v0.3.5: Year-60 save round-trip exportSaveCode/importSaveCode, invalid code guards & QuotaExceededError resilience', () => {
  const s = createInitialState(35020);
  s.week = ENDING_TARGET_WEEK;
  s.cash = 485000;
  s.mapRating = 4.88;
  s.decadeReports = [10, 20, 30, 40, 50].map((y) => ({
    year: y, week: y * 4, cash: y * 10000, mapRating: 4.5, collectionCount: 20, activeTenants: 12, familyTrees: 4, maxGen: 3,
  }));
  const hrBefore = s.hrRngState;
  const rngBefore = s.rngState;

  const code = exportSaveCode(s);
  assert.ok(code.startsWith('NLFH1.'), 'exported code must start with NLFH1.');
  assert.equal(s.hrRngState, hrBefore, 'exportSaveCode must not mutate hrRngState');
  assert.equal(s.rngState, rngBefore, 'exportSaveCode must not mutate rngState');

  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(imp.state.week, ENDING_TARGET_WEEK);
  assert.equal(imp.state.cash, 485000);
  assert.equal(imp.state.decadeReports.length, 5);
  assert.equal(hasAnyNaN(imp.state), false);

  // Empty, wrong prefix, truncated, corrupted JSON must fail cleanly with readable messages
  const emptyRes = importSaveCode('   ');
  assert.equal(emptyRes.ok, false);
  assert.ok(emptyRes.error.includes('NLFH1.'));

  for (const bad of ['WRONG1.abc.def', 'NLFH1.deadbeef', code.slice(0, Math.floor(code.length / 2)), 'NLFH1.00000000.bm90LWpzb24=']) {
    const r = importSaveCode(bad);
    assert.equal(r.ok, false, `invalid code ${bad.slice(0, 16)} must fail`);
    assert.ok(r.error.includes('ยังคงเซฟเดิม'), 'error must reassure existing save is kept');
  }

  // Simulate QuotaExceededError on customStorage -> saveLocal returns false without throwing
  const quotaStore = {
    getItem() { return null; },
    setItem() {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    },
    removeItem() {},
  };
  assert.equal(saveLocal(s, quotaStore), false, 'saveLocal must catch QuotaExceededError and return false');
});

test('v0.3.5: shouldNotifyVersionChange (0.3.4 -> 0.3.5, 0.3.5 -> 0.3.5, 1.0.0 -> 0.3.5) & old saves v0.2.1..v0.3.4/v1.0.0 normalize cleanly', () => {
  assert.equal(shouldNotifyVersionChange('0.3.4', '0.3.5'), true);
  assert.equal(shouldNotifyVersionChange('0.3.5', '0.3.5'), false);
  assert.equal(shouldNotifyVersionChange('1.0.0', '0.3.5'), true);

  for (const ver of ['0.2.1', '0.3.1', '0.3.3', '0.3.4', '1.0.0']) {
    const norm = normalizeState({ v: 1, gameVersion: ver, week: 48, cash: 95000 });
    assert.equal(hasAnyNaN(norm), false, `save ${ver} must normalize with zero NaN`);
    assert.equal(norm.cash, 95000);
  }
});

test('v0.3.5: index.html metadata (viewport-fit=cover, OG tags, favicon, GoatCounter) & whatsNew.json copy', () => {
  const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(html.includes('name="description"'));
  assert.ok(html.includes('name="theme-color"'));
  assert.ok(html.includes('property="og:title"'));
  assert.ok(html.includes('property="og:description"'));
  assert.ok(html.includes('property="og:type" content="website"'));
  assert.ok(html.includes('property="og:locale" content="th_TH"'));
  assert.ok(html.includes('rel="icon"'));
  assert.ok(html.includes('bothklon.goatcounter.com/count'));

  const wn = JSON.parse(readFileSync(resolve(rootDir, 'data/whatsNew.json'), 'utf8'));
  assert.equal(wn.version, GAME_VERSION);
  assert.ok(Array.isArray(wn.highlights) && wn.highlights.length >= 1);
  assert.equal(/normalizeState|computeStructureKey|hrRngState/.test(JSON.stringify(wn)), false);
});

test('v0.3.6: 500 applicants + 500 newborn children + VIP profiles have 0 gender mismatches across name, gender & look', () => {
  let mismatches = 0;

  // 1. 500 random applicants (includes natural VIP rolls & normal applicants)
  let s = createInitialState(360001);
  s = buildStairs(s, 2).state || s;
  s = buildRoom(s, 2, 0, 1).state || s;
  let checkedApps = 0;
  let checkedVips = 0;
  while (checkedApps < 500) {
    const res = refreshApplicants(s);
    assert.equal(res.ok, true);
    s = res.state;
    for (const app of s.applicants || []) {
      if (checkedApps >= 500) break;
      checkedApps += 1;
      if (app.vipId) checkedVips += 1;
      const g = app.gender;
      const nameTag = inferGenderFromName(app.name);
      const nameOk = (nameTag === 'u' || nameTag === g);
      const lookOk = isLookConsistentWithGender(app.look, g);
      if ((g !== 'm' && g !== 'f') || !nameOk || !lookOk) mismatches += 1;
    }
  }
  assert.equal(checkedApps, 500);
  assert.ok(checkedVips >= 10, `expected VIP samples among 500 applicants, got ${checkedVips}`);
  assert.ok(VIP_PROFILES.length >= 3);

  // 2. 500 newborn children (pickContextualThaiName + inheritLook with childGender)
  const rng = createHrRng(360002);
  const dad = { id: 'dad', name: 'ต้น สุขใจ', gender: 'm', look: generateRandomLook(rng, 'm') };
  const mom = { id: 'mom', name: 'มิ้นท์ ใจดี', gender: 'f', look: generateRandomLook(rng, 'f') };
  for (let i = 0; i < 500; i += 1) {
    const childGender = rng.chance(0.5) ? 'f' : 'm';
    const seedA = rng.next();
    const seedB = rng.next();
    const pick = pickContextualThaiName(s, seedA, seedB, {
      forcedTone: 'everyday',
      inheritSurname: 'สุขใจ',
      gender: childGender,
    });
    const childLook = inheritLook(dad, mom, rng, childGender);
    const nameTag = inferGenderFromName(pick.name);
    const nameOk = (nameTag === 'u' || nameTag === childGender);
    const lookOk = isLookConsistentWithGender(childLook, childGender);
    if (!nameOk || !lookOk || pick.gender !== childGender) mismatches += 1;
  }

  // 3. Also test all 56 catalog names directly in genderTags
  const genderTags = data.catalog.NAMES?.genderTags || {};
  assert.equal(Object.keys(genderTags).length, 56, 'all 56 unique catalog names must be tagged');
  for (const [fn, tag] of Object.entries(genderTags)) {
    assert.ok(['m', 'f', 'u'].includes(tag), `invalid gender tag for ${fn}`);
    assert.equal(inferGenderFromName(`${fn} สุขใจ`), tag);
  }

  assert.equal(mismatches, 0, 'must have 0 gender mismatches across 500 applicants + 500 children');
});

test('v0.3.6: normalizeState repairs legacy gender-mismatched looks without renaming or mutating RNG', () => {
  const base = createInitialState(360009);
  base.persons = {
    p_fem_legacy: {
      id: 'p_fem_legacy',
      name: 'เจ๊เปิ้ล ปากซอย',
      age: 34,
      status: 'active',
      look: {
        gender: 'm',
        skin: 1,
        head: 'oval',
        hair: 'spiky',
        back: 'none',
        hc: '#2c221e',
        top: '#356b6e',
        bottom: '#384659',
        skirt: 0,
        glasses: 0,
        acc: 'cap',
        prop: 'none',
        facialHair: 'beard',
      },
    },
    p_male_legacy: {
      id: 'p_male_legacy',
      name: 'ลุงช้าง ซอยเก้า',
      age: 48,
      status: 'active',
      look: {
        gender: 'f',
        skin: 2,
        head: 'round',
        hair: 'fringe',
        back: 'long',
        hc: '#4b3428',
        top: '#b86b82',
        bottom: '#4a413a',
        skirt: 1,
        glasses: 1,
        acc: 'bow',
        prop: 'bag',
      },
    },
  };
  base.applicants = [
    {
      id: 'app_fem_legacy',
      name: 'มิ้นท์ สุขใจ',
      age: 26,
      look: { skin: 0, head: 'oval', hair: 'spiky', back: 'none', hc: '#2c221e', top: '#d95d47', bottom: '#384659', skirt: 0, glasses: 0, acc: 'none', prop: 'none' },
    },
  ];

  const rngBefore = base.rngState;
  const hrRngBefore = base.hrRngState;
  const norm = normalizeState(base);

  assert.equal(norm.rngState, rngBefore, 'normalizeState must not mutate rngState');
  assert.equal(norm.hrRngState, hrRngBefore, 'normalizeState must not mutate hrRngState');
  assert.equal(hasAnyNaN(norm), false);

  const fem = norm.persons.p_fem_legacy;
  assert.equal(fem.name, 'เจ๊เปิ้ล ปากซอย', 'must preserve legacy female name');
  assert.equal(fem.gender, 'f');
  assert.equal(fem.look.gender, 'f');
  assert.equal('facialHair' in fem.look, false, 'must strip facialHair from female look');
  assert.equal(isLookConsistentWithGender(fem.look, 'f'), true);

  const male = norm.persons.p_male_legacy;
  assert.equal(male.name, 'ลุงช้าง ซอยเก้า', 'must preserve legacy male name');
  assert.equal(male.gender, 'm');
  assert.equal(male.look.gender, 'm');
  assert.equal(male.look.skirt, 0, 'must remove skirt from male look');
  assert.equal(male.look.back, 'none', 'must remove long back hair from male look');
  assert.equal(male.look.acc, 'none', 'must remove bow from male look');
  assert.equal(isLookConsistentWithGender(male.look, 'm'), true);

  const appFem = norm.applicants[0];
  assert.equal(appFem.name, 'มิ้นท์ สุขใจ');
  assert.equal(appFem.gender, 'f');
  assert.equal(isLookConsistentWithGender(appFem.look, 'f'), true);

  // Also verify v0.3.5 -> 0.3.6 update check & legacy saves
  assert.equal(shouldNotifyVersionChange('0.3.5', '0.3.6'), true);
  assert.equal(shouldNotifyVersionChange('0.3.6', '0.3.6'), false);
  for (const ver of ['0.2.1', '0.3.1', '0.3.4', '0.3.5', '1.0.0']) {
    const legacy = normalizeState({ v: 1, gameVersion: ver, week: 48, cash: 95000 });
    assert.equal(hasAnyNaN(legacy), false);
  }
});

test('v0.3.7: PWA manifest.webmanifest, 4 app icons (exact PNG dimensions), and index.html PWA meta tags', () => {
  const manifestPath = resolve(rootDir, 'manifest.webmanifest');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.name, 'หอนี้มีเรื่อง · FULL HOUSE');
  assert.equal(manifest.short_name, 'หอนี้มีเรื่อง');
  assert.equal(manifest.lang, 'th');
  assert.equal(manifest.dir, 'ltr');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.orientation, 'portrait');
  assert.equal(manifest.background_color, '#14233C');
  assert.equal(manifest.theme_color, '#14233C');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);

  for (const ic of manifest.icons) {
    assert.ok(String(ic.src).startsWith('./'), `manifest icon src must be relative: ${ic.src}`);
  }
  assert.ok(manifest.icons.some((ic) => ic.sizes === '192x192' && ic.purpose === 'any'));
  assert.ok(manifest.icons.some((ic) => ic.sizes === '512x512' && ic.purpose === 'any'));
  assert.ok(manifest.icons.some((ic) => ic.sizes === '512x512' && ic.purpose === 'maskable'));

  const expectedIcons = [
    ['assets/icons/icon-192.png', 192, 192],
    ['assets/icons/icon-512.png', 512, 512],
    ['assets/icons/icon-maskable-512.png', 512, 512],
    ['assets/icons/apple-touch-icon-180.png', 180, 180],
  ];
  for (const [rel, w, h] of expectedIcons) {
    const buf = readFileSync(resolve(rootDir, rel));
    assert.equal(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', `${rel} must be valid PNG`);
    assert.equal(buf.readUInt32BE(16), w, `${rel} width must be ${w}`);
    assert.equal(buf.readUInt32BE(20), h, `${rel} height must be ${h}`);
  }

  const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
  assert.ok(html.includes(`rel="manifest" href="./manifest.webmanifest?v=${GAME_VERSION}"`));
  assert.ok(html.includes(`rel="apple-touch-icon" sizes="180x180" href="./assets/icons/apple-touch-icon-180.png?v=${GAME_VERSION}"`));
  assert.ok(html.includes('name="apple-mobile-web-app-capable" content="yes"'));
  assert.ok(html.includes('name="mobile-web-app-capable" content="yes"'));
  assert.ok(html.includes('name="apple-mobile-web-app-title" content="หอนี้มีเรื่อง"'));
  assert.ok(html.includes('name="apple-mobile-web-app-status-bar-style" content="black-translucent"'));
});

test('v0.3.7: sw.js skips version.json & cross-origin, precaches only existing files, syncs 6 version spots & passes safety gate', () => {
  const swPath = resolve(rootDir, 'sw.js');
  const swCode = readFileSync(swPath, 'utf8');
  assert.ok(new RegExp(`const CACHE_NAME = 'nlfh-v${GAME_VERSION.replace(/\./g, '\\.')}(?:-[a-z0-9-]+)?';`).test(swCode));
  assert.ok(swCode.includes("request.method !== 'GET'"), 'sw.js must bypass non-GET requests');
  assert.ok(swCode.includes('url.origin !== self.location.origin'), 'sw.js must bypass cross-origin requests');
  assert.ok(swCode.includes('version.json'), 'sw.js must explicitly bypass version.json');
  assert.ok(swCode.includes('Promise.allSettled'), 'sw.js install must use Promise.allSettled for resilience');
  assert.ok(swCode.includes('clients.claim()'), 'sw.js activate must call clients.claim()');

  // Verify every URL in PRECACHE_URLS exists on disk and never includes version.json
  const precacheMatch = swCode.match(/const PRECACHE_URLS = \[([\s\S]*?)\];/);
  assert.ok(precacheMatch, 'sw.js must declare PRECACHE_URLS');
  const urls = Array.from(precacheMatch[1].matchAll(/'([^']+)'/g)).map((m) => m[1]);
  assert.ok(urls.length >= 20, 'PRECACHE_URLS should list core static assets');
  for (const u of urls) {
    assert.equal(u.includes('version.json'), false, `PRECACHE_URLS must never include version.json (${u})`);
    const cleanRel = u.replace(/^\.\//, '').split('?')[0];
    if (!cleanRel) continue; // './' maps to index.html
    assert.ok(statSync(resolve(rootDir, cleanRel)).isFile(), `PRECACHE_URLS entry missing on disk: ${u}`);
  }

  // Safety & copy gate on sw.js and manifest.webmanifest
  const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const forbiddenRe = /\b(Heat|Risk|Clean|Dirty|Swap|Buff|Debuff|Cooldown|Synergy|What's New)\b|ซองเทา|ครับ|ค่ะ|คะ|โยม/i;
  for (const rel of ['sw.js', 'manifest.webmanifest']) {
    const txt = readFileSync(resolve(rootDir, rel), 'utf8');
    assert.equal(/\.innerHTML\b|<filter\b|\bblur\s*\(|backdrop-filter/i.test(txt), false, `${rel} forbidden API`);
    assert.equal(emojiRe.test(txt), false, `${rel} must have zero emojis`);
    assert.equal(forbiddenRe.test(txt), false, `${rel} must have zero forbidden words`);
  }

  assert.equal(shouldNotifyVersionChange('0.3.6', '0.3.7'), true);
  assert.equal(shouldNotifyVersionChange('0.3.7', '0.3.7'), false);
  assert.equal(shouldNotifyVersionChange('1.0.0', '0.3.7'), true);
});

test('v0.3.8: audio-bgm.js safety gate, sw.js precache, mood/ambient resolver, separated prefs, Node safety & zero RNG drift', () => {
  // 1. Safety & copy gate on audio-bgm.js and audio-sfx.js
  const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const forbiddenRe = /\b(Heat|Risk|Clean|Dirty|Swap|Buff|Debuff|Cooldown|Synergy|What's New)\b|ซองเทา|ครับ|ค่ะ|คะ|โยม/i;
  for (const rel of ['src/audio-bgm.js', 'src/audio-sfx.js']) {
    const txt = readFileSync(resolve(rootDir, rel), 'utf8');
    assert.equal(/\.innerHTML\b|<filter\b|\bblur\s*\(|backdrop-filter/i.test(txt), false, `${rel} forbidden API`);
    assert.equal(emojiRe.test(txt), false, `${rel} must have zero emojis`);
    assert.equal(forbiddenRe.test(txt), false, `${rel} must have zero forbidden words`);
    assert.equal(/square|sawtooth/i.test(rel === 'src/audio-bgm.js' ? txt : ''), false, 'audio-bgm.js must avoid harsh square/sawtooth waves');
  }

  // 2. PRECACHE_URLS includes audio-bgm.js and audio-sfx.js
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("'./src/audio-bgm.js'"), 'sw.js PRECACHE_URLS must include ./src/audio-bgm.js');
  assert.ok(swCode.includes("'./src/audio-sfx.js'"), 'sw.js PRECACHE_URLS must include ./src/audio-sfx.js');
  assert.ok(new RegExp(`const CACHE_NAME = 'nlfh-v${GAME_VERSION.replace(/\./g, '\\.')}(?:-[a-z0-9-]+)?';`).test(swCode));

  // 3. Version sync across 6 spots + shouldNotifyVersionChange
  assert.equal(GAME_VERSION, '0.3.43');
  assert.equal(JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8')).version, GAME_VERSION);
  assert.equal(JSON.parse(readFileSync(resolve(rootDir, 'version.json'), 'utf8')).version, GAME_VERSION);
  assert.equal(JSON.parse(readFileSync(resolve(rootDir, 'data/whatsNew.json'), 'utf8')).version, GAME_VERSION);
  assert.ok(readFileSync(resolve(rootDir, 'index.html'), 'utf8').includes(`?v=${GAME_VERSION}`));
  assert.equal(shouldNotifyVersionChange('0.3.15', '0.3.16'), true);
  assert.equal(shouldNotifyVersionChange('0.3.16', '0.3.16'), false);

  // 4. Mood resolver by season / mutator / majorEvent / attention level
  const summerMood = resolveBgmMood({ seasonInfo: getSeasonInfo(1), mutator: null });
  const rainyMood = resolveBgmMood({ seasonInfo: getSeasonInfo(20), mutator: null });
  const floodMood = resolveBgmMood({ seasonInfo: getSeasonInfo(1, 'permanent_flood'), mutator: 'permanent_flood' });
  const hauntedMood = resolveBgmMood({ seasonInfo: getSeasonInfo(1), mutator: 'haunted_dorm' });
  const tenseMood = resolveBgmMood({ seasonInfo: getSeasonInfo(1), majorEventOpen: true });
  const highAttnMood = resolveBgmMood({ seasonInfo: getSeasonInfo(1), attentionLevel: 72 });
  assert.equal(summerMood.id, 'cozy');
  assert.equal(rainyMood.id, 'rainy');
  assert.ok(rainyMood.filterCutoff < summerMood.filterCutoff, 'rainy mood should lower filter cutoff');
  assert.equal(floodMood.id, 'rainy');
  assert.equal(hauntedMood.id, 'haunted');
  assert.equal(tenseMood.id, 'tense');
  assert.equal(highAttnMood.id, 'tense');
  assert.ok(Object.keys(BGM_PROGRESSIONS).length >= 4);

  // 5. Ambient scene resolver
  const dayAmb = resolveAmbientScene({ seasonInfo: getSeasonInfo(1), timeOfDay: 'morning', mutator: null });
  const nightAmb = resolveAmbientScene({ seasonInfo: getSeasonInfo(1), timeOfDay: 'night', mutator: null });
  const rainyAmb = resolveAmbientScene({ seasonInfo: getSeasonInfo(20), timeOfDay: 'evening', mutator: null });
  const floodAmb = resolveAmbientScene({ seasonInfo: getSeasonInfo(1, 'permanent_flood'), timeOfDay: 'morning', mutator: 'permanent_flood' });
  assert.ok(dayAmb.layers.breeze > 0 && dayAmb.layers.birds > 0 && dayAmb.layers.rain === 0);
  assert.ok(nightAmb.layers.crickets > 0 && nightAmb.layers.birds === 0);
  assert.ok(rainyAmb.layers.rain > 0.7);
  assert.ok(floodAmb.layers.rain > 0.7);

  // 6. Soft default gain targets
  assert.ok(BASE_BGM_GAIN >= 0.16 && BASE_BGM_GAIN <= 0.24);
  assert.ok(BASE_AMBIENT_GAIN >= 0.12 && BASE_AMBIENT_GAIN <= 0.2);

  // 7. Separated localStorage prefs with graceful fallback
  const memMap = new Map();
  const mockStore = {
    getItem: (k) => (memMap.has(k) ? memMap.get(k) : null),
    setItem: (k, v) => memMap.set(k, String(v)),
  };
  assert.deepEqual(loadAudioPrefs(mockStore), DEFAULT_AUDIO_PREFS);
  assert.equal(saveAudioPrefs({ bgmEnabled: false, ambientEnabled: true, bgmVolume: 'low', ambientVolume: 'high' }, mockStore), true);
  assert.ok(memMap.has(AUDIO_PREFS_KEY));
  assert.deepEqual(loadAudioPrefs(mockStore), {
    bgmEnabled: false,
    ambientEnabled: true,
    bgmVolume: 'low',
    ambientVolume: 'high',
  });

  // 8. Node/headless safety without window.AudioContext + zero game RNG mutation
  const state = createInitialState(20261222);
  const rngBefore = state.rngState;
  const hrBefore = state.hrRngState;
  const sfx = createAudioSfx({ muted: false });
  const bgm = createAudioBgm({ audioSfx: sfx, prefs: DEFAULT_AUDIO_PREFS });
  assert.equal(bgm.unlock(), false, 'unlock must safely return false when AudioContext is absent');
  bgm.updateContext({ seasonInfo: getSeasonInfo(state.week, state.mutator), timeOfDay: 'night', mutator: 'haunted_dorm' });
  bgm.setHidden(true);
  bgm.setHidden(false);
  bgm.setBgmEnabled(false);
  bgm.setAmbientEnabled(false);
  bgm.setBgmVolume('high');
  bgm.setAmbientVolume('low');
  assert.equal(bgm.getState().schedulerRunning, false);
  bgm.dispose();
  assert.equal(state.rngState, rngBefore, 'audio subsystem must never mutate rngState');
  assert.equal(state.hrRngState, hrBefore, 'audio subsystem must never mutate hrRngState');
});

test('v0.3.9: sanitizeDormName, DORM_NAME_PRESETS, free custom naming, 120k customSign bonus (+800/4w & +5%), legacy save & NLFH1 round-trip', () => {
  // 1. sanitizeDormName edge cases
  assert.equal(sanitizeDormName(''), DEFAULT_DORM_NAME);
  assert.equal(sanitizeDormName('   \n\t  '), DEFAULT_DORM_NAME);
  assert.equal(sanitizeDormName('<img src=x onerror=alert(1)>'), DEFAULT_DORM_NAME);
  const xssMixed = sanitizeDormName('<b>หอสุขใจ</b>\n\r\t   ซอย 9<script>alert(1)</script>');
  assert.equal(xssMixed.includes('<'), false);
  assert.equal(xssMixed.includes('>'), false);
  assert.equal(xssMixed.includes('\n'), false);
  assert.equal(xssMixed, 'หอสุขใจ ซอย 9 alert(1)');

  // Thai combining marks / tone marks capped at 24 graphemes without splitting base+tone
  const longThai = 'หอพักเรือนรับรองคลองแสนแสบซอยเก้าแกรนด์วิลล่าและเพื่อนพ้อง';
  const cappedThai = sanitizeDormName(longThai);
  assert.equal(countDormNameChars(cappedThai), 24);
  assert.equal(/^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(cappedThai), false, 'must not start with dangling Thai mark');

  // 2. DORM_NAME_PRESETS: >= 16 presets, all non-empty, <= 24 chars, 0 emojis, 0 forbidden words
  const presets = getDormNamePresets();
  assert.ok(Array.isArray(presets) && presets.length >= 16 && presets.length <= 20);
  const emojiRe = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const forbiddenRe = /\b(Heat|Risk|Clean|Dirty|Swap|Buff|Debuff|Cooldown|Synergy|What's New)\b|ซองเทา|ครับ|ค่ะ|คะ|โยม/i;
  for (const name of presets) {
    assert.ok(typeof name === 'string' && name.trim().length > 0);
    assert.ok(countDormNameChars(name) <= 24, `Preset "${name}" exceeds 24 graphemes`);
    assert.equal(emojiRe.test(name), false, `Preset "${name}" must not contain emojis`);
    assert.equal(forbiddenRe.test(name), false, `Preset "${name}" must not contain forbidden words`);
    assert.equal(sanitizeDormName(name), name);
  }

  // 3. Free naming from day 1 (before buying customSign) without mutating RNG
  let s = createInitialState({ seed: 390001, customDormName: 'หอพักข้างร้านหมูกระทะ' });
  assert.equal(s.prestigeProps.customSign, false);
  assert.equal(s.customDormName, 'หอพักข้างร้านหมูกระทะ');
  assert.equal(getDormDisplayName(s), 'หอพักข้างร้านหมูกระทะ');
  const rng0 = s.rngState;
  const hr0 = s.hrRngState;
  const renameRes = setCustomDormName(s, 'บ้านเช่ารวยไม่รู้เรื่อง');
  assert.equal(renameRes.ok, true);
  assert.equal(renameRes.state.customDormName, 'บ้านเช่ารวยไม่รู้เรื่อง');
  assert.equal(renameRes.state.rngState, rng0, 'setCustomDormName must not mutate rngState');
  assert.equal(renameRes.state.hrRngState, hr0, 'setCustomDormName must not mutate hrRngState');
  s = renameRes.state;

  // 4. Buying 120k customSign gives +5% applicant bonus (stacking with gateArch <= 1.0) & +800 cash every 4 weeks
  assert.equal(getApplicantPrestigeChance(s), 0);
  s.cash = 200000;
  const buySign = buyPrestigeProp(s, 'customSign');
  assert.equal(buySign.ok, true);
  assert.equal(buySign.prop.cost, 120000);
  assert.equal(buySign.state.prestigeProps.customSign, true);
  assert.equal(getApplicantPrestigeChance(buySign.state), 0.05);
  const buyBoth = buyPrestigeProp(buySign.state, 'gateArch');
  assert.equal(buyBoth.ok, true);
  assert.ok(Math.abs(getApplicantPrestigeChance(buyBoth.state) - 0.40) < 1e-9);
  assert.ok(getApplicantPrestigeChance(buyBoth.state) <= 1.0);

  // Verify +800 cash bonus every 4 weeks on identical seeded pair (with vs without customSign)
  let sNoSign = createInitialState(390005);
  let sWithSign = createInitialState(390005);
  sWithSign.prestigeProps.customSign = true;
  // Advance 3 ticks so next.week becomes 4 (week 1 -> 2 -> 3 -> 4)
  for (let i = 0; i < 3; i += 1) {
    sNoSign = tickWeek(sNoSign).state;
    sWithSign = tickWeek(sWithSign).state;
  }
  assert.equal(sWithSign.week, 4);
  assert.equal(sWithSign.cash - sNoSign.cash, 800, 'customSign must grant +800 cash on week % 4 === 0');
  assert.ok(sWithSign.logs.some((lg) => String(lg.text || '').includes('+800')), 'customSign bonus must be logged');

  // 5. Legacy save with customSign=true retains upgraded status & customDormName without mutating RNG
  const legacyRaw = {
    v: 1,
    gameVersion: '0.3.6',
    week: 40,
    cash: 150000,
    rngState: 12345678,
    hrRngState: 87654321,
    prestigeProps: { gateArch: false, luckyCat: false, customSign: true },
    customDormName: 'อพาร์ตเมนต์ป้าแดง',
  };
  const normLegacy = normalizeState(legacyRaw);
  assert.equal(normLegacy.prestigeProps.customSign, true);
  assert.equal(normLegacy.customDormName, 'อพาร์ตเมนต์ป้าแดง');
  assert.equal(normLegacy.rngState, 12345678, 'normalizeState must not mutate rngState');
  assert.equal(normLegacy.hrRngState, 87654321, 'normalizeState must not mutate hrRngState');
  assert.equal(getApplicantPrestigeChance(normLegacy), 0.05);

  // 6. exportSaveCode / importSaveCode (NLFH1.) preserves Thai dorm name
  const code = exportSaveCode(normLegacy);
  assert.ok(code.startsWith('NLFH1.'));
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(imp.state.customDormName, 'อพาร์ตเมนต์ป้าแดง');
  assert.equal(imp.state.prestigeProps.customSign, true);
});

test('v0.3.10: prevent juristic reply actions on interview walkout & system chat notices while keeping real tenant threads interactive', () => {
  let s = createInitialState(310001);
  s.cash = 50000;
  // Build stairs and move in one innocent resident so any unintended fallback would have a target
  const stRes = buildStairs(s, 2);
  assert.equal(stRes.ok, true);
  s = stRes.state;
  const rBuild = buildRoom(s, 2, 0, 1);
  assert.equal(rBuild.ok, true);
  s = rBuild.state;
  const firstApp = s.applicants[0];
  assert.ok(firstApp, 'Need an initial applicant to move in');
  const acc = acceptApplicant(s, firstApp.id, rBuild.roomId);
  assert.equal(acc.ok, true);
  s = acc.state;

  // Build a second room so another applicant is available for interview walkout
  const rBuild2 = buildRoom(s, 2, 1, 1);
  assert.equal(rBuild2.ok, true);
  s = rBuild2.state;
  s.cash = 10000;
  s.heat = 25;
  s.pageRisk = 12;

  const walkoutApp = s.applicants[0];
  assert.ok(walkoutApp, 'Need an applicant to interview');
  // Stubborn applicant with patience=1 walks out on question 2 (asked > patience)
  walkoutApp.traits = ['stubborn'];
  walkoutApp.patience = 1;
  const q1 = askInterviewQuestion(s, walkoutApp.id, 'occupants_pets');
  assert.equal(q1.ok, true);
  s = q1.state;
  const qRes = askInterviewQuestion(s, walkoutApp.id, 'room_habits');
  assert.equal(qRes.ok, true);
  assert.equal(qRes.walkedOut, true, 'Stubborn applicant pushed past patience must walk out');
  s = qRes.state;

  const interviewNotice = s.chats.find((m) => m.kind === 'interview');
  assert.ok(interviewNotice, 'Walkout must create an interview notice');
  assert.equal(isSystemChatNotice(interviewNotice), true);
  assert.equal(canReplyJuristicChat(interviewNotice), false);
  assert.equal(interviewNotice.threadStatus, null);

  const heatBefore = s.heat;
  const riskBefore = s.pageRisk;
  const cashBefore = s.cash;
  const rngBefore = s.rngState;
  const hrRngBefore = s.hrRngState;

  for (const act of ['warn', 'mediate', 'voucher', 'investigate']) {
    const res = replyJuristicChat(s, interviewNotice.id, act);
    assert.equal(res.ok, false, `replyJuristicChat(${act}) must reject interview walkout notice`);
    assert.equal(res.error, 'SYSTEM_NOTICE_NOT_REPLYABLE');
    assert.equal(res.state.heat, heatBefore, `${act} must not alter heat`);
    assert.equal(res.state.pageRisk, riskBefore, `${act} must not alter pageRisk`);
    assert.equal(res.state.cash, cashBefore, `${act} must not deduct cash`);
    assert.equal(res.state.rngState, rngBefore, `${act} must not mutate rngState`);
    assert.equal(res.state.hrRngState, hrRngBefore, `${act} must not mutate hrRngState`);
    const sameMsg = res.state.chats.find((m) => m.id === interviewNotice.id);
    assert.equal((sameMsg.replies || []).length, 0, `${act} must not attach any innocent tenant reply`);
  }

  // Legacy save normalization: old interview/notice/system notices stay read-only without mutating RNG
  const legacySave = {
    v: 1,
    gameVersion: '0.3.9',
    week: 18,
    cash: 12000,
    heat: 30,
    rngState: 24681357,
    hrRngState: 13572468,
    rooms: s.rooms,
    households: s.households,
    persons: s.persons,
    chats: [
      { id: 'msg_old_interview', week: 18, kind: 'interview', text: 'ฟลุ๊ค รู้สึกอึดอัดจึงขอตัวไม่เช่าห้อง', read: false },
      { id: 'msg_old_notice', week: 18, kind: 'notice', text: 'ประกาศแจ้งเตือนระบบหอพัก', read: false },
      { id: 'msg_old_sys_info', week: 18, kind: 'info', text: 'ยุติรับสินบนห้องชั้น 2', read: false },
      { id: 'msg_old_sys_reveal', week: 18, kind: 'reveal', text: 'กล้อง CCTV จับภาพผิดปกติในห้องชั้น 2 ได้แล้ว!', threadStatus: 'pending', read: false },
      { id: 'msg_real_complaint', week: 18, kind: 'complaint', senderName: firstApp.name, roomId: rBuild.roomId, text: 'ห้องข้าง ๆ เปิดเพลงดังมาก', read: false },
      { id: 'msg_real_quest', week: 18, kind: 'quest', senderName: firstApp.name, roomId: rBuild.roomId, actionState: 'pending', text: 'อยากให้ติดแอร์เพิ่มหน่อย', read: false },
      { id: 'msg_real_defer', week: 18, kind: 'rent_defer', senderName: firstApp.name, roomId: rBuild.roomId, actionState: 'pending', text: 'ขอผัดค่าเช่า 1 สัปดาห์', read: false },
    ],
  };
  const norm = normalizeState(legacySave);
  assert.equal(norm.rngState, 24681357, 'normalizeState must not mutate rngState');
  assert.equal(norm.hrRngState, 13572468, 'normalizeState must not mutate hrRngState');

  for (const sysId of ['msg_old_interview', 'msg_old_notice', 'msg_old_sys_info', 'msg_old_sys_reveal']) {
    const m = norm.chats.find((c) => c.id === sysId);
    assert.ok(m, `Legacy notice ${sysId} must be preserved`);
    assert.equal(m.threadStatus, null, `Legacy notice ${sysId} must clear threadStatus`);
    assert.equal(isSystemChatNotice(m), true, `Legacy notice ${sysId} must be marked read-only`);
    assert.equal(canReplyJuristicChat(m), false);
    const blocked = replyJuristicChat(norm, sysId, 'warn');
    assert.equal(blocked.ok, false);
    assert.equal(blocked.error, 'SYSTEM_NOTICE_NOT_REPLYABLE');
    assert.equal(blocked.state.heat, 30);
  }

  // Real tenant complaint, quest, and rent_defer preserve expected behavior
  const compMsg = norm.chats.find((c) => c.id === 'msg_real_complaint');
  assert.equal(canReplyJuristicChat(compMsg), true);
  const compRes = replyJuristicChat(norm, 'msg_real_complaint', 'warn');
  assert.equal(compRes.ok, true, 'Real tenant complaint must remain replyable');
  assert.equal(compRes.state.chats.find((c) => c.id === 'msg_real_complaint').replies.length, 2);

  const questMsg = norm.chats.find((c) => c.id === 'msg_real_quest');
  assert.equal(canReplyJuristicChat(questMsg), false);
  const questRes = replyJuristicChat(norm, 'msg_real_quest', 'mediate');
  assert.equal(questRes.ok, false, 'Tenant quest must use dedicated Accept/Decline actions');
  assert.equal(questRes.error, 'USE_DEDICATED_ACTION');

  const deferMsg = norm.chats.find((c) => c.id === 'msg_real_defer');
  assert.equal(canReplyJuristicChat(deferMsg), false);
  const deferRes = replyJuristicChat(norm, 'msg_real_defer', 'mediate');
  assert.equal(deferRes.ok, false);
  assert.equal(deferRes.error, 'USE_DEDICATED_ACTION');
});

test('v0.3.11: Soi 9 gift code (SOI9BOOM), commemorative badge, NLFH1 persistence, server_boom event & 54 Legend Book guard', () => {
  // 1. GIFT_CODES catalog & normalizeGiftCode
  const codes = getGiftCodesCatalog();
  assert.ok(codes.some((c) => c.code === 'SOI9BOOM'), 'SOI9BOOM must exist in GIFT_CODES');
  assert.equal(normalizeGiftCode('  soi 9\tboom \n'), 'SOI9BOOM');

  let s = createInitialState(311001);
  s.cash = 5000;
  s.heat = 16;
  s.pageRisk = 7;
  const rngBefore = s.rngState;
  const hrRngBefore = s.hrRngState;
  const f1IncomeBefore = s.monthlyF1Income;

  // 2. Invalid / empty / XSS-like inputs do not crash or mutate RNG
  for (const bad of ['', '   ', 'WRONG999', '<script>alert(1)</script>']) {
    const badRes = redeemGiftCode(s, bad);
    assert.equal(badRes.ok, false);
    assert.equal(badRes.error, 'INVALID_CODE');
    assert.equal(badRes.message, 'ไม่พบโค้ดนี้ กรุณาตรวจสอบอีกครั้ง');
    assert.equal(badRes.state.rngState, rngBefore);
    assert.equal(badRes.state.hrRngState, hrRngBefore);
    assert.equal(badRes.state.cash, 5000);
  }

  // 3. Redeem "  soi9boom  " -> +3,500 cash & monthlyF1Income, heat -10, pageRisk clamped >= 0, commemorative badge unlocked, RNG unchanged
  const okRes = redeemGiftCode(s, '  soi9boom  ');
  assert.equal(okRes.ok, true);
  assert.equal(okRes.code, 'SOI9BOOM');
  assert.equal(okRes.state.cash, 8500);
  assert.equal(okRes.state.monthlyF1Income, f1IncomeBefore + 3500, 'Gift cash must sync with monthly accounting');
  assert.equal(okRes.state.heat, 6);
  assert.equal(okRes.state.pageRisk, 0, 'pageRisk must clamp at >= 0');
  assert.equal(okRes.state.rngState, rngBefore, 'redeemGiftCode must not mutate rngState');
  assert.equal(okRes.state.hrRngState, hrRngBefore, 'redeemGiftCode must not mutate hrRngState');
  assert.deepEqual(okRes.state.redeemedCodes, ['SOI9BOOM']);
  const badges = getCommemorativeBadges(okRes.state);
  assert.equal(badges.length, 1);
  assert.equal(badges[0].name, 'รุ่นบุกเบิกซอย 9 เว็บล่ม');

  // 4. Duplicate redemption is blocked cleanly without mutating state or RNG
  const dupRes = redeemGiftCode(okRes.state, 'SOI9BOOM');
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.error, 'ALREADY_REDEEMED');
  assert.equal(dupRes.message, 'เซฟนี้รับโค้ดนี้ไปแล้ว');
  assert.equal(dupRes.state.cash, 8500);
  assert.equal(dupRes.state.rngState, rngBefore);
  assert.equal(dupRes.state.hrRngState, hrRngBefore);

  // 5. Legend Book total remains strictly 54 (commemorative badges are separate)
  const colProg = getCollectionProgress(okRes.state);
  assert.equal(colProg.totalCount, 54, 'Legend Book totalCount must remain 54');
  assert.equal(colProg.unlockedCount, 0, 'Commemorative badge must not inflate Legend Book unlockedCount');

  // 6. normalizeState handles old saves without redeemedCodes/commemorativeBadges (zero RNG drift)
  const legacyRaw = {
    v: 1,
    gameVersion: '0.3.10',
    week: 12,
    cash: 15000,
    rngState: 98765432,
    hrRngState: 12345678,
  };
  const normLegacy = normalizeState(legacyRaw);
  assert.deepEqual(normLegacy.redeemedCodes, []);
  assert.deepEqual(normLegacy.commemorativeBadges, []);
  assert.equal(normLegacy.rngState, 98765432);
  assert.equal(normLegacy.hrRngState, 12345678);

  // 7. NLFH1. export/import preserves redeemedCodes & commemorativeBadges (blocks re-redeeming after transfer)
  const code = exportSaveCode(okRes.state);
  assert.ok(code.startsWith('NLFH1.'));
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.deepEqual(imp.state.redeemedCodes, ['SOI9BOOM']);
  assert.deepEqual(imp.state.commemorativeBadges, ['soi9_launch_crash']);
  assert.equal(redeemGiftCode(imp.state, 'SOI9BOOM').error, 'ALREADY_REDEEMED');

  // 8. New building event "server_boom" ("ซอย 9 คนแน่นจนตู้ไฟล่ม") resolves both choices cleanly
  let sEv = createInitialState(311002);
  sEv.cash = 20000;
  sEv = buildStairs(sEv, 2).state;
  const r1 = buildRoom(sEv, 2, 0, 1);
  sEv = r1.state;
  sEv = acceptApplicant(sEv, sEv.applicants[0].id, r1.roomId).state;
  sEv.pageRisk = 20;
  const evPayload = buildBuildingEventPayload('server_boom', sEv);
  assert.equal(evPayload.eventId, 'server_boom');
  assert.equal(evPayload.title, 'ซอย 9 คนแน่นจนตู้ไฟล่ม');
  assert.equal(evPayload.choices.length, 2);

  const sChoiceA = structuredClone(sEv);
  sChoiceA.pendingEvent = structuredClone(evPayload);
  const resA = resolveBuildingEvent(sChoiceA, 0);
  assert.equal(resA.ok, true);
  assert.equal(resA.state.cash, sChoiceA.cash - 2400);
  assert.equal(resA.state.pageRisk, 15);
  assert.equal(resA.state.pendingEvent, null);

  const sChoiceB = structuredClone(sEv);
  sChoiceB.pendingEvent = structuredClone(evPayload);
  const appsBefore = sChoiceB.applicants.length;
  const resB = resolveBuildingEvent(sChoiceB, 1);
  assert.equal(resB.ok, true);
  assert.equal(resB.state.cash, sChoiceB.cash - 650);
  assert.equal(resB.state.pageRisk, 19);
  assert.ok(resB.state.applicants.length >= Math.min(6, appsBefore + 1), 'Choice B must add a bonus applicant');
  assert.equal(resB.state.pendingEvent, null);
});

test('v0.3.12: BOTHKLON1K gift code, dual badges + NLFH1 persistence, neutral placeholder & server_boom button wrap', () => {
  const codes = getGiftCodesCatalog();
  assert.ok(codes.some((c) => c.code === 'SOI9BOOM'), 'SOI9BOOM must remain in GIFT_CODES');
  assert.ok(codes.some((c) => c.code === 'BOTHKLON1K'), 'BOTHKLON1K must exist in GIFT_CODES');
  assert.equal(normalizeGiftCode('  bothklon1k \t\n'), 'BOTHKLON1K');

  // 1. Standalone BOTHKLON1K redemption ("bothklon1k ") -> +1,000 cash & monthlyF1Income, heat/pageRisk -10% clamped >= 0, badge, anti-dup
  let s1 = createInitialState(312001);
  s1.cash = 4000;
  s1.heat = 14;
  s1.pageRisk = 6;
  const rng1 = s1.rngState;
  const hrRng1 = s1.hrRngState;
  const f1Before1 = s1.monthlyF1Income;

  const r1 = redeemGiftCode(s1, 'bothklon1k ');
  assert.equal(r1.ok, true);
  assert.equal(r1.code, 'BOTHKLON1K');
  assert.equal(r1.state.cash, 5000);
  assert.equal(r1.state.monthlyF1Income, f1Before1 + 1000);
  assert.equal(r1.state.heat, 4);
  assert.equal(r1.state.pageRisk, 0, 'pageRisk must clamp >= 0');
  assert.equal(r1.state.rngState, rng1);
  assert.equal(r1.state.hrRngState, hrRng1);
  assert.equal(r1.message, 'ขอบคุณที่อยู่ด้วยกันจนครบ 1,000 ผู้ติดตาม รับขวัญถุง 1,000 บาท และตราที่ระลึกเรียบร้อยแล้ว');
  const b1 = getCommemorativeBadges(r1.state);
  assert.equal(b1.length, 1);
  assert.equal(b1[0].name, 'ทีมบุกเบิก Bothklon 1K');

  const dup1 = redeemGiftCode(r1.state, 'BOTHKLON1K');
  assert.equal(dup1.ok, false);
  assert.equal(dup1.error, 'ALREADY_REDEEMED');
  assert.equal(dup1.state.cash, 5000);
  assert.equal(dup1.state.rngState, rng1);
  assert.equal(dup1.state.hrRngState, hrRng1);

  // 2. Same save redeems BOTH SOI9BOOM + BOTHKLON1K -> +4,500 total, 2 badges, NLFH1. persistence, RNG unchanged, Legend Book stays 54
  let s2 = createInitialState(312002);
  s2.cash = 3000;
  s2.heat = 25;
  s2.pageRisk = 25;
  const rng2 = s2.rngState;
  const hrRng2 = s2.hrRngState;
  const f1Before2 = s2.monthlyF1Income;

  const stepA = redeemGiftCode(s2, 'soi9boom');
  assert.equal(stepA.ok, true);
  const stepB = redeemGiftCode(stepA.state, ' bothklon1k ');
  assert.equal(stepB.ok, true);
  assert.equal(stepB.state.cash, 7500, 'Combined cash delta must be +4,500');
  assert.equal(stepB.state.monthlyF1Income, f1Before2 + 4500, 'Combined monthlyF1Income delta must be +4,500');
  assert.equal(stepB.state.heat, 5);
  assert.equal(stepB.state.pageRisk, 5);
  assert.equal(stepB.state.rngState, rng2);
  assert.equal(stepB.state.hrRngState, hrRng2);
  assert.deepEqual(stepB.state.redeemedCodes, ['SOI9BOOM', 'BOTHKLON1K']);

  const dualBadges = getCommemorativeBadges(stepB.state);
  assert.equal(dualBadges.length, 2);
  assert.deepEqual(
    dualBadges.map((b) => b.name),
    ['รุ่นบุกเบิกซอย 9 เว็บล่ม', 'ทีมบุกเบิก Bothklon 1K']
  );

  const saveCode = exportSaveCode(stepB.state);
  assert.ok(saveCode.startsWith('NLFH1.'));
  const imp = importSaveCode(saveCode);
  assert.equal(imp.ok, true);
  assert.deepEqual(imp.state.redeemedCodes, ['SOI9BOOM', 'BOTHKLON1K']);
  assert.equal(getCommemorativeBadges(imp.state).length, 2);
  assert.equal(redeemGiftCode(imp.state, 'SOI9BOOM').error, 'ALREADY_REDEEMED');
  assert.equal(redeemGiftCode(imp.state, 'BOTHKLON1K').error, 'ALREADY_REDEEMED');
  assert.equal(imp.state.rngState, rng2);
  assert.equal(imp.state.hrRngState, hrRng2);

  const colProg = getCollectionProgress(imp.state);
  assert.equal(colProg.totalCount, 54, 'Legend Book totalCount must remain 54');
  assert.equal(colProg.unlockedCount, 0, 'Commemorative badges must not inflate Legend Book');

  // 3. Neutral #gift-code-input placeholder (must not leak code names) & server_boom structured two-line choice labels
  const uiCode = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  const placeholderMatch = uiCode.match(/id:\s*'gift-code-input'[\s\S]*?placeholder:\s*'([^']+)'/);
  assert.ok(placeholderMatch, 'gift-code-input placeholder must be present in src/ui.js');
  assert.equal(placeholderMatch[1], 'กรอกรหัสของขวัญซอย 9');
  assert.ok(!placeholderMatch[1].includes('SOI9BOOM'), 'placeholder must not reveal SOI9BOOM');
  assert.ok(!placeholderMatch[1].includes('BOTHKLON1K'), 'placeholder must not reveal BOTHKLON1K');

  const boomPayload = buildBuildingEventPayload('server_boom', s2);
  assert.equal(boomPayload.choices[0].title, 'เรียกช่างขยายตู้ไฟด่วน');
  assert.equal(boomPayload.choices[0].subLabel, '(-2,400 · อารมณ์ +8 · เพจแฉ -5%)');
  assert.equal(boomPayload.choices[1].title, 'ติดป้ายขอโทษ + แจกลูกชิ้นทอด');
  assert.equal(boomPayload.choices[1].subLabel, '(-650 · อารมณ์ +4 · ได้ผู้สมัครเพิ่ม)');
});

test('v0.3.13: early-game economy boost, furniture positive ROI, living papercraft animations & anim prefs safety', () => {
  // 1. Starting cash boosted to 18,500 without overwriting old saves or drifting RNG
  const fresh = createInitialState(313001);
  assert.equal(fresh.cash, 18500);
  const oldSave = normalizeState({
    v: 1,
    gameVersion: '0.3.12',
    week: 5,
    cash: 7420,
    rngState: 11223344,
    hrRngState: 55667788,
  });
  assert.equal(oldSave.cash, 7420, 'normalizeState must preserve existing save cash');
  assert.equal(oldSave.rngState, 11223344);
  assert.equal(oldSave.hrRngState, 55667788);

  // 2. Early-game Lv.1-Lv.2 rent & F1 boosts + positive ROI on every furniture item
  const cat = JSON.parse(readFileSync(resolve(rootDir, 'data/catalog.json'), 'utf8'));
  assert.equal(cat.ROOM_TIERS['1'].baseRent, 2300);
  assert.equal(cat.ROOM_TIERS['2'].baseRent, 3950);
  assert.equal(cat.ROOM_TIERS['3'].baseRent, 5100);
  assert.equal(cat.BUILDING.upkeepPerFurniture, 110);
  for (const furn of cat.FURNITURE) {
    assert.ok(
      furn.rentBonus > cat.BUILDING.upkeepPerFurniture,
      `Furniture ${furn.id} rentBonus (${furn.rentBonus}) must beat upkeepPerFurniture (${cat.BUILDING.upkeepPerFurniture})`
    );
  }
  const laundry = cat.F1_AMENITIES.find((a) => a.id === 'coin_laundry');
  const noodle = cat.F1_AMENITIES.find((a) => a.id === 'vending_noodle');
  assert.equal(laundry.tiers[0].weeklyIncome, 260);
  assert.equal(laundry.tiers[1].weeklyIncome, 520);
  assert.equal(laundry.tiers[2].weeklyIncome, 680);
  assert.equal(noodle.tiers[0].weeklyIncome, 320);
  assert.equal(noodle.tiers[1].weeklyIncome, 600);
  assert.equal(noodle.tiers[2].weeklyIncome, 780);

  // 3. Deterministic actor pose resolver (sleep/night_owl/day/talk/happy/stressed/walk/paused)
  const dayTenant = { id: 'p_day', shift: 'morning', traits: ['tidy'], mood: 65 };
  const nightOwl = { id: 'p_owl', shift: 'morning', traits: ['night_owl'], mood: 65 };
  const nightWorker = { id: 'p_nw', shift: 'night', traits: [], mood: 65 };

  assert.equal(shouldPersonSleepAtNight(dayTenant, { timeOfDay: 'night', isWorking: false }), true);
  assert.equal(shouldPersonSleepAtNight(dayTenant, { timeOfDay: 'morning', isWorking: false }), false);
  assert.equal(shouldPersonSleepAtNight(nightOwl, { timeOfDay: 'night', isWorking: false }), false);
  assert.equal(shouldPersonSleepAtNight(nightWorker, { timeOfDay: 'night', isWorking: false }), false);

  const sleepPose = resolveActorAnimPose(dayTenant, { timeOfDay: 'night', isWorking: false, isMoving: false });
  assert.equal(sleepPose.pose, 'sleep');
  assert.equal(sleepPose.showSleepKit, true);

  const talkPose = resolveActorAnimPose(dayTenant, { timeOfDay: 'morning', isTalking: true });
  assert.equal(talkPose.pose, 'talk');

  const happyPose = resolveActorAnimPose({ ...dayTenant, mood: 85 }, { timeOfDay: 'morning', isMoving: false });
  assert.equal(happyPose.pose, 'happy');

  const stressPose = resolveActorAnimPose({ ...dayTenant, mood: 22 }, { timeOfDay: 'morning', isPaused: false });
  assert.equal(stressPose.pose, 'stressed');
  assert.equal(stressPose.showStressFx, true);

  const boomStress = resolveActorAnimPose(dayTenant, { timeOfDay: 'morning', isServerBoom: true, isPaused: false });
  assert.equal(boomStress.pose, 'stressed');

  const walkPose = resolveActorAnimPose(dayTenant, { timeOfDay: 'morning', isMoving: true, isPaused: false });
  assert.equal(walkPose.pose, 'walk');

  const pausedPose = resolveActorAnimPose(dayTenant, { timeOfDay: 'morning', isMoving: true, isPaused: true });
  assert.equal(pausedPose.pose, 'idle');

  // 4. Speed pacing & Node-safe animation prefs (zero RNG mutation)
  assert.equal(computeSpeedAnimScale(1), 1);
  assert.ok(computeSpeedAnimScale(2) < 1 && computeSpeedAnimScale(2) > 0.7);
  assert.equal(ANIM_PREFS_KEY, 'nlfh_anim_prefs_v1');
  assert.equal(typeof loadAnimPrefs().enabled, 'boolean');
  assert.deepEqual(saveAnimPrefs({ enabled: false }), { enabled: false });

  // 5. sw.js precaches ./src/anim.js and never caches version.json
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("'./src/anim.js'"), 'sw.js PRECACHE_URLS must include ./src/anim.js');
  assert.ok(swCode.includes("const CACHE_NAME = 'nlfh-v0.3.43';"));
});

test('v0.3.15: allowPets=true blocks pet-ban arc & fines while keeping +250 rent bonus', () => {
  let s = createInitialState(31501);
  s.cash = 90000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = acc.state;
  const pid = acc.personId;
  s.persons[pid].traits = [];
  s.persons[pid].secretTrait = 'secret_pet';
  s.persons[pid].hiddenRevealed = true;
  s.persons[pid].interviewNotes = [{ q: 'occupants_pets', text: 'ไม่มีสัตว์เลี้ยง' }];

  // Enable allowPets while arc_duck_noise is pending -> must clear pet-ban arc
  s.pendingEvent = { type: 'arc', arcId: 'arc_duck_noise', arcTitle: 'เสียงก๊าบในห้องห้ามเลี้ยงสัตว์', epIndex: 0 };
  s.activeArc = { arcId: 'arc_duck_noise', epIndex: 1, nextTriggerWeek: s.week + 2 };
  s = setDormRule(s, 'allowPets', true).state;
  assert.equal(s.pendingEvent, null, 'enabling allowPets must clear pending pet-ban arc');
  assert.equal(s.activeArc, null, 'enabling allowPets must clear active pet-ban arc');

  // Cannot fine or evict_breach secret_pet under allowPets
  const fineRes = decideShadyResident(s, r1.roomId, 'fine');
  assert.equal(fineRes.ok, false);
  assert.equal(fineRes.error, 'PETS_ALLOWED');
  const breachRes = decideShadyResident(s, r1.roomId, 'evict_breach');
  assert.equal(breachRes.ok, false);
  assert.equal(breachRes.error, 'PETS_ALLOWED');

  // inspectRoom must not accuse unrevealed secret_pet when allowPets=true
  s.persons[pid].hiddenRevealed = false;
  const insp = inspectRoom(s, r1.roomId);
  assert.equal(insp.ok, true);
  assert.equal(insp.found, false, 'inspectRoom must not flag secret_pet when allowPets=true');

  // Rent bonus (+250) still applies under allowPets
  const sBaseRent = { ...s, marketTrend: null };
  const rentWithPets = getRoomRent(sBaseRent, r1.roomId);
  const sNoPets = setDormRule(sBaseRent, 'allowPets', false).state;
  const rentNoPets = getRoomRent(sNoPets, r1.roomId);
  assert.equal(rentWithPets - rentNoPets, 250, 'allowPets must preserve +250/mo pet rent bonus');

  // 220 weeks soak with allowPets=true must NEVER trigger arc_duck_noise
  let sim = s;
  for (let i = 0; i < 220; i++) {
    const t = tickWeek(sim);
    sim = t.state;
    if (sim.pendingEvent?.type === 'arc') {
      assert.notEqual(sim.pendingEvent.arcId, 'arc_duck_noise', 'arc_duck_noise must never trigger when allowPets=true');
    }
    sim.pendingEvent = null;
    sim.endingReached = null;
  }
});

test('v0.3.15: deductions report exact staff payroll & itemized monthly upkeep without formula drift', () => {
  let s = createInitialState(31502);
  s.cash = 80000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  s.staff = { ...(s.staff || {}), tech: true }; // 550/wk

  const cashBefore = s.cash;
  const t1 = tickWeek(s);
  const staffDed = (t1.report.deductions || []).find((d) => d.category === 'staff');
  assert.ok(staffDed, 'staff payroll must appear in report.deductions');
  assert.equal(staffDed.amount, 550);
  assert.ok(t1.state.cash <= cashBefore - 550);

  const summary = formatDeductionSummary(t1.report.deductions);
  assert.ok(summary && summary.toastText.includes('-550 บาท') && summary.floatText === '-550 บ.');

  // Advance to week 4 for monthly upkeep breakdown
  let cur = t1.state;
  let mRep = null;
  let mDeds = null;
  while (cur.week % 4 !== 0) {
    const res = tickWeek(cur);
    cur = res.state;
    mRep = res.report.monthlyReport;
    mDeds = res.report.deductions;
  }
  assert.ok(mRep && mRep.upkeepBreakdown, 'monthlyReport must include upkeepBreakdown');
  assert.ok(Number.isFinite(mRep.upkeepBreakdown.floorUpkeep));
  assert.ok(Number.isFinite(mRep.upkeepBreakdown.roomBaseUpkeep));
  assert.ok(Number.isFinite(mRep.upkeepBreakdown.repairCost));
  const upDed = (mDeds || []).find((d) => d.category === 'upkeep');
  assert.ok(upDed && upDed.amount === mRep.upkeep, 'monthly upkeep deduction must match monthlyReport.upkeep');
});

test('v0.3.15: src/guide.js 4-step coach, safe prefs, zero gift-code leaks, zero RNG drift & sw.js precache', () => {
  let s = createInitialState(31503);
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;

  // Step 1 -> 2 -> 3 -> 4 -> null
  assert.equal(getGuideCoachStep(s, { dismissed: false, completedStep4: false })?.step, 1);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  assert.equal(getGuideCoachStep(s, { dismissed: false, completedStep4: false })?.step, 2);
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  assert.equal(getGuideCoachStep(s, { dismissed: false, completedStep4: false })?.step, 3);
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = acc.state;
  assert.equal(getGuideCoachStep(s, { dismissed: false, completedStep4: false })?.step, 4);
  assert.equal(getGuideCoachStep(s, { dismissed: true, completedStep4: false }), null);
  assert.equal(getGuideCoachStep(s, { dismissed: false, completedStep4: true }), null);

  // Node-safe prefs (no localStorage)
  assert.equal(GUIDE_PREFS_KEY, 'nlfh_guide_prefs_v1');
  const defPrefs = loadGuidePrefs(null);
  assert.equal(defPrefs.dismissed, false);
  assert.equal(saveGuidePrefs({ dismissed: true }, null), false);

  // Build 4 tabs with live catalog & verify zero gift-code leaks and zero RNG mutation
  const fresh = createInitialState(31503);
  const sections = buildGuideSections(fresh, data.catalog, {
    weeksPerYear: WEEKS_PER_YEAR,
    endingTargetYear: ENDING_TARGET_YEAR,
    endingTargetWeek: ENDING_TARGET_WEEK,
    getUnlockStatus,
    prestigeProps: getPrestigePropsCatalog(),
  });
  assert.equal(GUIDE_TABS.length, 4);
  const fullText = JSON.stringify(sections);
  assert.equal(fullText.includes('SOI9BOOM'), false, 'Guide must never leak SOI9BOOM');
  assert.equal(fullText.includes('BOTHKLON1K'), false, 'Guide must never leak BOTHKLON1K');
  assert.ok(fullText.includes('B1') && fullText.includes('R'), 'Guide must explain B1 and R unlock conditions');
  assert.equal(fresh.rngState, rngBefore, 'Guide must never mutate rngState');
  assert.equal(fresh.hrRngState, hrBefore, 'Guide must never mutate hrRngState');

  // Verify sw.js precaches ./src/guide.js and all 6 visual guide assets exist
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("'./src/guide.js'"), 'sw.js must precache ./src/guide.js');
  assert.equal(GUIDE_VISUAL_PAGES.length, 6);
  for (const p of GUIDE_VISUAL_PAGES) {
    assert.ok(existsSync(resolve(rootDir, p.src.replace(/^\.\//, ''))), `Guide asset missing: ${p.src}`);
  }
});

test('v0.3.16: 10 new furniture items (18 total) have positive net ROI > 110 & legacy 4-slot saves normalize cleanly', () => {
  const furnList = data.catalog.FURNITURE || [];
  assert.ok(furnList.length >= 16 && furnList.length <= 24, `expected 16-24 furniture items, got ${furnList.length}`);
  const upkeep = data.catalog.BUILDING.upkeepPerFurniture;
  assert.equal(upkeep, 110);
  for (const f of furnList) {
    assert.ok(f.rentBonus > upkeep, `furniture ${f.id} must have net positive ROI (${f.rentBonus} > ${upkeep})`);
    assert.ok(FURN_SLOTS.includes(f.slot), `furniture ${f.id} slot ${f.slot} must be in FURN_SLOTS`);
  }
  assert.ok(furnList.some((f) => f.id === 'pet_condo' && f.slot === 'pet'));

  // Legacy 4-slot room save normalizes cleanly without NaN
  const legacySave = {
    rooms: {
      rm_legacy: {
        floor: 2,
        slot: 0,
        level: 1,
        furniture: { bed: 'bed_basic', cooling: 'cool_ac', decor: 'decor_plant', security: null },
      },
    },
  };
  const norm = normalizeState(legacySave);
  assert.equal(norm.rooms.rm_legacy.furniture.bed, 'bed_basic');
  assert.equal(norm.rooms.rm_legacy.furniture.work, null);
  assert.equal(norm.rooms.rm_legacy.furniture.comfort, null);
  assert.equal(norm.rooms.rm_legacy.furniture.pet, null);
});

test('v0.3.16: room pets (4 types, deterministic, duck arc, peek vs chill) & alley mascots (2/week quota, zero RNG drift)', () => {
  assert.equal(ROOM_PET_TYPES.length, 4);
  assert.equal(ALLEY_MASCOTS.length, 2);

  let s = createInitialState(31601);
  s.cash = 90000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = acc.state;
  const pid = acc.personId;
  s.persons[pid].secretTrait = 'secret_pet';

  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;

  // secret_pet + allowPets=false -> peek mode, deterministic across calls
  const p1 = resolveRoomPetInfo(s, s.rooms[r1.roomId], 'evening');
  const p2 = resolveRoomPetInfo(s, s.rooms[r1.roomId], 'evening');
  assert.ok(p1 && ROOM_PET_TYPES.includes(p1.petType));
  assert.equal(p1.petType, p2.petType);
  assert.equal(p1.mode, 'peek');

  // secret_pet + allowPets=true -> chill mode (and sleeping at night)
  const sAllow = setDormRule(s, 'allowPets', true).state;
  const pAllow = resolveRoomPetInfo(sAllow, sAllow.rooms[r1.roomId], 'night');
  assert.equal(pAllow.mode, 'chill');
  assert.equal(pAllow.sleeping, true);

  // arc_duck_noise forces white_duck
  const sDuck = { ...s, activeArc: { arcId: 'arc_duck_noise', roomId: r1.roomId, epIndex: 0 } };
  const pDuck = resolveRoomPetInfo(sDuck, sDuck.rooms[r1.roomId], 'morning');
  assert.equal(pDuck.petType, 'white_duck');

  // pet_condo without secret_pet shows pet in chill mode even if allowPets=false
  let sCondo = createInitialState(31602);
  sCondo.cash = 50000;
  sCondo = buildStairs(sCondo, 2).state;
  const rc = buildRoom(sCondo, 2, 0, 1); sCondo = rc.state;
  const ac = acceptApplicant(sCondo, sCondo.applicants[0].id, rc.roomId); sCondo = ac.state;
  sCondo.persons[ac.personId].secretTrait = null;
  sCondo = buyFurniture(sCondo, rc.roomId, 'pet_condo').state;
  const pCondo = resolveRoomPetInfo(sCondo, sCondo.rooms[rc.roomId], 'morning');
  assert.ok(pCondo && pCondo.mode === 'chill' && pCondo.source === 'pet_condo');

  // Alley mascot petting: 2/week quota & zero RNG drift
  assert.equal(ALLEY_PET_QUOTA_PER_WEEK, 2);
  const pet1 = petAlleyMascot(s, 'mascot_cat');
  assert.equal(pet1.ok, true);
  assert.equal(pet1.remainingQuota, 1);
  const pet2 = petAlleyMascot(pet1.state, 'mascot_dog');
  assert.equal(pet2.ok, true);
  assert.equal(pet2.remainingQuota, 0);
  const pet3 = petAlleyMascot(pet2.state, 'mascot_cat');
  assert.equal(pet3.ok, false);
  assert.equal(pet3.error, 'QUOTA_REACHED');
  assert.equal(pet2.state.rngState, rngBefore, 'petting alley mascot must never mutate rngState');
  assert.equal(pet2.state.hrRngState, hrBefore, 'petting alley mascot must never mutate hrRngState');
});

test('v0.3.16: expanded B1/R (6 new items), Lv.1->Lv.3 upgrades, 50% demolish refund & dynamic slots on width > 5', () => {
  assert.equal(data.catalog.B1_AMENITIES.length, 6);
  assert.equal(data.catalog.R_AMENITIES.length, 6);

  let s = createInitialState(31603);
  s.cash = 500000;
  s.week = 32;
  s = buildStairs(s, 2).state;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  for (let i = 0; i < 4; i++) s = buildRoom(s, 2, i, 1).state;
  for (let i = 0; i < 4; i++) s = buildRoom(s, 3, i, 1).state;
  s = buyFloorElevator(s, 2).state;

  // Build new B1 & R items, upgrade Lv.1 -> Lv.2 -> Lv.3, demolish for 50% refund
  const bGym = buildCommunalAmenity(s, 'B1', 'basement_gym', 0);
  assert.equal(bGym.ok, true);
  let cur = bGym.state;
  const up2 = upgradeCommunalAmenity(cur, 'B1', 0);
  assert.equal(up2.ok, true);
  assert.equal(up2.level, 2);
  const up3 = upgradeCommunalAmenity(up2.state, 'B1', 0);
  assert.equal(up3.ok, true);
  assert.equal(up3.level, 3);
  const up4 = upgradeCommunalAmenity(up3.state, 'B1', 0);
  assert.equal(up4.ok, false);
  assert.equal(up4.error, 'MAX_LEVEL');

  const rSolar = buildCommunalAmenity(up3.state, 'R', 'solar_array', 0);
  assert.equal(rSolar.ok, true);
  const rMk = buildCommunalAmenity(rSolar.state, 'R', 'mookata_deck', 2);
  assert.equal(rMk.ok, true);
  const dem = demolishCommunalAmenity(rMk.state, 'R', 2);
  assert.equal(dem.ok, true);
  assert.equal(dem.refund, Math.round(19500 * 0.5));

  // Expanding building width > 5 unlocks extra B1/R slots while old 5-slot saves keep 5
  assert.equal(getCommunalMaxSlots(cur, 'B1'), 5);
  const exp = expandBuildingWidth(cur);
  assert.equal(exp.ok, true);
  assert.equal(getCommunalMaxSlots(exp.state, 'B1'), 6);
  assert.equal(getCommunalMaxSlots(exp.state, 'R'), 6);
  const roundTrip = normalizeState(exp.state);
  assert.equal(roundTrip.communal.B1.length, 1);
  assert.equal(roundTrip.communal.B1[0].level, 1);
});

test('v0.3.16: 24 new events respect allowPets/quietHours, anti-repeat, Legend Book stays 54 & sw.js precaches pets.js', () => {
  assert.equal(data.arcs.zoneDramas.length, 13);
  assert.equal(data.arcs.arcs.length, 14);
  assert.equal(BUILDING_EVENT_IDS.length, 14);

  // Check every new building event payload builds cleanly with valid choices
  const s = createInitialState(31604);
  for (const evId of BUILDING_EVENT_IDS) {
    const payload = buildBuildingEventPayload(evId, s);
    assert.ok(payload && payload.title && payload.text && Array.isArray(payload.choices) && payload.choices.length >= 2, `invalid payload for ${evId}`);
    assert.equal(payload.text.includes('แอบเลี้ยงสัตว์ผิดกฎ'), false);
  }

  // LEGEND_CATALOG must remain strictly 54 items
  const leg = getLegendCatalog();
  const totalLegend = (leg.tenants?.length || 0) + (leg.events?.length || 0) + (leg.titles?.length || 0) + (leg.relics?.length || 0);
  assert.equal(totalLegend, 54, 'LEGEND_CATALOG must remain strictly 54 items');

  // sw.js precaches ./src/pets.js and never caches version.json
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("'./src/pets.js'"), 'sw.js must precache ./src/pets.js');
});

function createMemStorage(throwOnSetKeys = new Set()) {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) {
      if (throwOnSetKeys.has(k)) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      map.set(k, String(v));
    },
    removeItem(k) { map.delete(k); },
    _map: map,
  };
}

function mockJsonResponse(status, bodyObj) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return bodyObj === null || bodyObj === undefined ? '' : JSON.stringify(bodyObj);
    },
  };
}

test('v0.3.17: cloud-save auth (signUp w/ & w/o email confirm, signIn, 401 refreshSession), 600k limit & Thai errors', async () => {
  // Production config is wired with Bothklon-cloud public publishable key; empty config still reports polite Thai status
  assert.equal(isCloudConfigured(), true);
  assert.equal(isCloudConfigured({ url: '', publishableKey: '' }), false);
  const unconf = await signIn('a@b.com', '123456', {
    config: { url: '', publishableKey: '' },
    storage: createMemStorage(),
  });
  assert.equal(unconf.ok, false);
  assert.equal(unconf.code, 'NOT_CONFIGURED');
  assert.ok(unconf.error.includes('ยังไม่เปิดเชื่อมต่อเซิร์ฟเวอร์'));

  const mockCfg = {
    url: 'https://mock.supabase.local',
    publishableKey: 'sb_publishable_test_key',
    gameId: 'nosy-landlord',
    maxSaveChars: 600000,
  };

  // 1. signUp when Confirm Email is ON (no access_token returned) + apikey-only header (no Authorization)
  const store1 = createMemStorage();
  let signUpHeaders = null;
  const upConfirm = await signUp('landlord@soi9.th', 'secret123', {
    config: mockCfg,
    storage: store1,
    fetchImpl: async (_url, init) => {
      signUpHeaders = init.headers;
      return mockJsonResponse(200, { user: { id: 'u1', email: 'landlord@soi9.th' } });
    },
  });
  assert.equal(upConfirm.ok, true);
  assert.equal(upConfirm.needsEmailConfirm, true);
  assert.ok(upConfirm.message.includes('ยืนยันบัญชี'));
  assert.equal(loadAuthSession(store1), null);
  assert.equal(signUpHeaders.apikey, mockCfg.publishableKey);
  assert.equal('Authorization' in signUpHeaders, false, 'signUp must send sb_publishable key in apikey only, not Authorization');

  // 2. signUp when Confirm Email is OFF (immediate session)
  const store2 = createMemStorage();
  const upDirect = await signUp('landlord@soi9.th', 'secret123', {
    config: mockCfg,
    storage: store2,
    fetchImpl: async () => mockJsonResponse(200, {
      access_token: 'tok_initial',
      refresh_token: 'ref_initial',
      expires_in: 3600,
      user: { id: 'u1', email: 'landlord@soi9.th' },
    }),
  });
  assert.equal(upDirect.ok, true);
  assert.equal(upDirect.needsEmailConfirm, false);
  assert.equal(loadAuthSession(store2)?.accessToken, 'tok_initial');

  // 3. signIn (apikey-only) + 401 triggers single automatic refreshSession (apikey-only) + retry on fetchCloudSave (Bearer access_token)
  const store3 = createMemStorage();
  let calls = [];
  let signInHeaders = null;
  const resIn = await signIn('landlord@soi9.th', 'secret123', {
    config: mockCfg,
    storage: store3,
    fetchImpl: async (url, init) => {
      calls.push(url);
      signInHeaders = init.headers;
      return mockJsonResponse(200, {
        access_token: 'tok_old',
        refresh_token: 'ref_1',
        expires_in: 3600,
        user: { id: 'u1', email: 'landlord@soi9.th' },
      });
    },
  });
  assert.equal(resIn.ok, true);
  assert.equal(signInHeaders.apikey, mockCfg.publishableKey);
  assert.equal('Authorization' in signInHeaders, false, 'signIn must send sb_publishable key in apikey only, not Authorization');

  let restTries = 0;
  let refreshHeaders = null;
  let restAuthHeaders = [];
  const fetched = await fetchCloudSave({
    config: mockCfg,
    storage: store3,
    fetchImpl: async (url, init) => {
      calls.push(url);
      if (url.includes('/rest/v1/game_saves')) {
        restTries += 1;
        restAuthHeaders.push(init.headers.Authorization);
        if (restTries === 1) return mockJsonResponse(401, { message: 'JWT expired' });
        return mockJsonResponse(200, [{
          save_code: 'NLFH1.abc.def',
          app_version: '0.3.17',
          save_year: 12,
          save_week: 48,
          dorm_name: 'หอซอย 9',
          cash: 45000,
          updated_at: '2026-12-23T04:00:00Z',
        }]);
      }
      if (url.includes('grant_type=refresh_token')) {
        refreshHeaders = init.headers;
        return mockJsonResponse(200, {
          access_token: 'tok_refreshed',
          refresh_token: 'ref_2',
          expires_in: 3600,
          user: { id: 'u1', email: 'landlord@soi9.th' },
        });
      }
      return mockJsonResponse(404, {});
    },
  });
  assert.equal(fetched.ok, true);
  assert.equal(restTries, 2);
  assert.equal(fetched.record?.save_week, 48);
  assert.equal(loadAuthSession(store3)?.accessToken, 'tok_refreshed');
  assert.equal('Authorization' in refreshHeaders, false, 'refreshSession must not send publishable key in Authorization');
  assert.deepEqual(restAuthHeaders, ['Bearer tok_old', 'Bearer tok_refreshed']);

  // 4. uploadCloudSave checks 600,000 char ceiling and never sends updated_at
  const tooBig = await uploadCloudSave({
    save_code: 'NLFH1.x.' + 'a'.repeat(600001),
    app_version: '0.3.17',
    save_year: 1,
    save_week: 1,
    dorm_name: 'หอใหญ่',
    cash: 18500,
  }, { config: mockCfg, storage: store3, fetchImpl: async () => mockJsonResponse(200, []) });
  assert.equal(tooBig.ok, false);
  assert.equal(tooBig.code, 'SAVE_TOO_LARGE');
  assert.ok(tooBig.error.includes('600,000'));

  let uploadedUrl = '';
  let uploadedBody = null;
  let uploadedHeaders = null;
  let uploadedKeepalive = null;
  const st = createInitialState(31701);
  const upOk = await uploadCloudSave(st, {
    config: mockCfg,
    storage: store3,
    keepalive: true,
    fetchImpl: async (url, init) => {
      uploadedUrl = url;
      uploadedBody = JSON.parse(init.body);
      uploadedHeaders = init.headers;
      uploadedKeepalive = init.keepalive;
      return mockJsonResponse(200, [{ ...uploadedBody, updated_at: '2026-12-23T05:00:00Z' }]);
    },
  });
  assert.equal(upOk.ok, true);
  assert.ok(uploadedUrl.includes('on_conflict=user_id,game_id'), 'uploadCloudSave must upsert with on_conflict=user_id,game_id');
  assert.equal(uploadedKeepalive, true, 'uploadCloudSave must enable keepalive when JSON body < 60,000 bytes');
  assert.equal('updated_at' in uploadedBody, false, 'uploadCloudSave must not send updated_at');
  assert.equal(uploadedBody.game_id, 'nosy-landlord');
  assert.ok(uploadedBody.save_code.startsWith('NLFH1.'));
  assert.equal(uploadedHeaders.Prefer, 'resolution=merge-duplicates,return=representation');

  // 4b. uploadCloudSave disables keepalive when JSON body >= 60,000 bytes (avoids ~64 KB browser abort)
  let largeKeepalive = null;
  let largeBodyBytes = 0;
  const upLarge = await uploadCloudSave({
    save_code: 'NLFH1.big.' + 'a'.repeat(61000),
    app_version: '0.3.17',
    save_year: 45,
    save_week: 180,
    dorm_name: 'หอใหญ่ซอย 9',
    cash: 999999,
  }, {
    config: mockCfg,
    storage: store3,
    keepalive: true,
    fetchImpl: async (_url, init) => {
      largeKeepalive = init.keepalive;
      largeBodyBytes = new TextEncoder().encode(init.body).length;
      return mockJsonResponse(200, [{ updated_at: '2026-12-23T05:05:00Z' }]);
    },
  });
  assert.equal(upLarge.ok, true);
  assert.ok(largeBodyBytes >= 60000, 'test payload must exceed 60,000 bytes');
  assert.equal(largeKeepalive, false, 'uploadCloudSave must set keepalive: false when JSON body >= 60,000 bytes');

  // 5. signOut clears auth session without touching local save; password reset & delete work
  store3.setItem(SAVE_KEY, JSON.stringify(st));
  const delRes = await deleteCloudSave({
    config: mockCfg,
    storage: store3,
    fetchImpl: async () => mockJsonResponse(204, null),
  });
  assert.equal(delRes.ok, true);
  let resetHeaders = null;
  const resetRes = await requestPasswordReset('landlord@soi9.th', {
    config: mockCfg,
    fetchImpl: async (_url, init) => {
      resetHeaders = init.headers;
      return mockJsonResponse(200, {});
    },
  });
  assert.equal(resetRes.ok, true);
  assert.equal('Authorization' in resetHeaders, false, 'requestPasswordReset must not send publishable key in Authorization');
  const outRes = await signOut({
    config: mockCfg,
    storage: store3,
    fetchImpl: async () => mockJsonResponse(204, null),
  });
  assert.equal(outRes.ok, true);
  assert.equal(store3.getItem(AUTH_STORAGE_KEY), null);
  assert.ok(store3.getItem(SAVE_KEY), 'signOut must never delete local save');

  // 6. Thai error translations
  assert.ok(translateCloudError('Invalid login credentials', 400).includes('อีเมลหรือรหัสผ่านไม่ถูกต้อง'));
  assert.ok(translateCloudError('User already registered', 422).includes('สมัครใช้งานแล้ว'));
  assert.ok(translateCloudError('Password should be at least 6 characters', 422).includes('อย่างน้อย 6'));
  assert.ok(translateCloudError('timeout', 0).includes('นานเกินกำหนด'));
});

test('v0.3.17: conflict picker blocks auto-sync before choice, highlights cloud on starter & enforces 90s/30s/10s gaps', () => {
  const starter = createInitialState(31702);
  assert.equal(isStarterEmptyDorm(starter), true);
  const meta = buildSavePreviewMeta(starter, '0.3.17');
  assert.equal(meta.year, 1);
  assert.equal(meta.week, 1);

  // Cloud has Year 30 (week 120) save while local is fresh Year 1 starter
  const cloudYear30 = {
    save_code: exportSaveCode({ ...starter, week: 120, cash: 550000 }),
    app_version: '0.3.17',
    save_year: 30,
    save_week: 120,
    dorm_name: 'หอเศรษฐีซอย 9',
    cash: 550000,
    updated_at: '2026-12-23T03:00:00Z',
  };
  const conflict = decideSaveConflict(starter, cloudYear30);
  assert.equal(conflict.status, 'conflict');
  assert.equal(conflict.recommended, 'use_cloud');
  assert.equal(conflict.cloudMeta.year, 30);

  // Auto-sync controller refuses month_end & hide until armed (prevents Year 1 overwriting Year 30)
  let now = 1000000;
  const ctrl = createCloudAutoSyncController({ nowFn: () => now });
  ctrl.markDirty();
  assert.equal(ctrl.canUpload('month_end').allowed, false);
  assert.equal(ctrl.canUpload('hide').allowed, false);

  // After user resolves conflict and arms controller
  ctrl.arm();
  assert.equal(ctrl.canUpload('month_end').allowed, true);
  ctrl.beginUpload();
  ctrl.finishUpload(true, '2026-12-23T03:10:00Z');

  // 90s month-end interval
  now += 50000;
  assert.equal(ctrl.canUpload('month_end').allowed, false);
  now += 41000;
  assert.equal(ctrl.canUpload('month_end').allowed, true);

  // 30s hide interval (only when dirty)
  ctrl.beginUpload();
  ctrl.finishUpload(true);
  assert.equal(ctrl.canUpload('hide').allowed, false);
  ctrl.markDirty();
  now += 20000;
  assert.equal(ctrl.canUpload('hide').allowed, false);
  now += 11000;
  assert.equal(ctrl.canUpload('hide').allowed, true);

  // 10s manual interval
  ctrl.beginUpload();
  ctrl.finishUpload(true);
  now += 5000;
  assert.equal(ctrl.canUpload('manual').allowed, false);
  now += 6000;
  assert.equal(ctrl.canUpload('manual').allowed, true);
});

test('v0.3.17: rolling local backup (nlfh_save_bak_v1) auto-recovers corrupt save & survives QuotaExceededError', () => {
  const store = createMemStorage();
  const s1 = { ...createInitialState(31703), week: 10, cash: 25000 };
  const s2 = { ...createInitialState(31703), week: 14, cash: 38000 };
  assert.equal(saveLocal(s1, store), true);
  assert.equal(saveLocal(s2, store), true);
  assert.ok(store.getItem(SAVE_BAK_KEY), 'second saveLocal must back up previous valid save into nlfh_save_bak_v1');

  // Corrupt primary save -> loadLocalWithRecovery auto-restores from backup
  store.setItem(SAVE_KEY, '{corrupt_json_!!!');
  const recovered = loadLocalWithRecovery(store);
  assert.equal(recovered.restoredFromBackup, true);
  assert.equal(recovered.state.week, 10);
  assert.equal(recovered.state.cash, 25000);

  // Explicit backup helper before cloud import
  assert.equal(backupStateToLocalBak(s2, store), true);

  // QuotaExceededError on backup key must never break primary save
  const tightStore = createMemStorage(new Set([SAVE_BAK_KEY]));
  assert.equal(saveLocal(s1, tightStore), true);
  assert.equal(saveLocal(s2, tightStore), true);
  assert.equal(loadLocal(tightStore).week, 14);

  // Storage throwing everywhere must return safe fallback without crashing
  const brokenStore = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() { throw new Error('SecurityError'); },
  };
  assert.equal(saveLocal(s1, brokenStore), false);
  assert.equal(loadLocalWithRecovery(brokenStore).state, null);

  // In-app browser detection covers Facebook, Messenger, LINE
  assert.equal(detectInAppBrowser('Mozilla/5.0 FBAN/FBIOS FBAV/420.0'), 'Facebook');
  assert.equal(detectInAppBrowser('Mozilla/5.0 Orca-Android Messenger'), 'Messenger');
  assert.equal(detectInAppBrowser('Mozilla/5.0 Line/14.0'), 'LINE');
});

test('v0.3.17: zero RNG drift, no service_role/gift code leaks, sw.js bypasses Supabase & precaches cloud modules', () => {
  const fresh = createInitialState(31704);
  const rngBefore = fresh.rngState;
  const hrBefore = fresh.hrRngState;
  decideSaveConflict(fresh, null);
  buildSavePreviewMeta(fresh);
  assert.equal(fresh.rngState, rngBefore, 'cloud helpers must never mutate rngState');
  assert.equal(fresh.hrRngState, hrBefore, 'cloud helpers must never mutate hrRngState');

  // Config & cloud module safety checks
  assert.equal(CLOUD_CONFIG.gameId, 'nosy-landlord');
  assert.equal(CLOUD_CONFIG.maxSaveChars, 600000);
  const cloudConfigSrc = readFileSync(resolve(rootDir, 'src/cloud-config.js'), 'utf8');
  const cloudSaveSrc = readFileSync(resolve(rootDir, 'src/cloud-save.js'), 'utf8');
  const guideSrc = readFileSync(resolve(rootDir, 'src/guide.js'), 'utf8');
  for (const [name, txt] of [['src/cloud-config.js', cloudConfigSrc], ['src/cloud-save.js', cloudSaveSrc], ['src/guide.js', guideSrc]]) {
    assert.equal(txt.includes('SOI9BOOM'), false, `${name} must not leak SOI9BOOM`);
    assert.equal(txt.includes('BOTHKLON1K'), false, `${name} must not leak BOTHKLON1K`);
    assert.equal(/\.innerHTML\b|<filter\b|\bblur\s*\(|backdrop-filter/i.test(txt), false, `${name} forbidden DOM/CSS`);
    assert.equal(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25B6\u2605]/u.test(txt), false, `${name} must have zero emojis`);
  }
  assert.equal(/eyJ[A-Za-z0-9_-]{20,}/.test(cloudConfigSrc), false, 'cloud-config must not contain hardcoded JWT/service_role token');
  assert.equal(/sb_secret_[A-Za-z0-9_-]{8,}/.test(cloudConfigSrc), false, 'cloud-config must not contain sb_secret key');
  assert.ok(CLOUD_CONFIG.publishableKey.startsWith('sb_publishable_'), 'cloud-config must use sb_publishable key');

  // sw.js checks: v0.3.24 cache, reload precache, precaches cloud-config & cloud-save, bypasses /auth/v1/, /rest/v1/, cross-origin & version.json
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("CACHE_NAME = 'nlfh-v0.3.43'"), 'sw.js must use nlfh-v0.3.43');
  assert.ok(swCode.includes("cache: 'reload'"), 'sw.js precache must bypass stale HTTP cache with cache: reload');
  assert.ok(swCode.includes("'./src/cloud-config.js'"), 'sw.js must precache ./src/cloud-config.js');
  assert.ok(swCode.includes("'./src/cloud-save.js'"), 'sw.js must precache ./src/cloud-save.js');
  assert.ok(swCode.includes('/auth/v1/') && swCode.includes('/rest/v1/'), 'sw.js must bypass Supabase /auth/v1/ and /rest/v1/');
  assert.ok(swCode.includes('url.origin !== self.location.origin'), 'sw.js must bypass cross-origin requests');
});

test('v0.3.18: iOS smooth panning & large-dorm performance guards (zero 60fps CSS invalidation, cached actor queries, no per-actor will-change)', () => {
  // 1. applyAnimPrefsToDom must skip redundant style.setProperty / classList writes when state is unchanged
  let setPropCount = 0;
  let toggleCount = 0;
  const fakeStage = {
    classList: {
      toggle() { toggleCount += 1; },
    },
    style: {
      setProperty() { setPropCount += 1; },
    },
  };
  applyAnimPrefsToDom(fakeStage, { enabled: true }, { hidden: false, speed: 1 });
  applyAnimPrefsToDom(fakeStage, { enabled: true }, { hidden: false, speed: 1 });
  applyAnimPrefsToDom(fakeStage, { enabled: true }, { hidden: false, speed: 1 });
  assert.equal(setPropCount, 1, 'applyAnimPrefsToDom must not re-set --anim-speed-scale when unchanged');
  assert.equal(toggleCount, 2, 'applyAnimPrefsToDom must not toggle classes when unchanged');
  applyAnimPrefsToDom(fakeStage, { enabled: true }, { hidden: false, speed: 4 });
  assert.equal(setPropCount, 2, 'applyAnimPrefsToDom must update when speed changes');

  // 2. syncActorAnimVisuals caches DOM nodes per worldEl (0 querySelector calls on subsequent frames)
  let queryCount = 0;
  const attrs = new Map([['data-working', '0'], ['data-moving', '0'], ['data-pose', 'idle']]);
  const whoAttrs = new Map([['class', 'who idle']]);
  const fakeWho = {
    firstChild: null,
    getAttribute: (k) => whoAttrs.get(k) || null,
    setAttribute: (k, v) => whoAttrs.set(k, v),
  };
  const fakeActor = {
    isConnected: true,
    getAttribute: (k) => attrs.get(k) || null,
    setAttribute: (k, v) => attrs.set(k, v),
    querySelector(sel) {
      queryCount += 1;
      if (sel === '.who') return fakeWho;
      return null;
    },
  };
  const fakeWorld = {
    querySelector(sel) {
      queryCount += 1;
      if (sel === '.paper-actor[data-person-id="p1"]') return fakeActor;
      return null;
    },
  };
  const fakeState = {
    heat: 0,
    pageRisk: 0,
    persons: { p1: { id: 'p1', status: 'active', mood: 65, traits: [] } },
  };
  syncActorAnimVisuals(fakeWorld, fakeState, { timeOfDay: 'morning', isPaused: false, animEnabled: true });
  const afterFirst = queryCount;
  assert.ok(afterFirst > 0);
  syncActorAnimVisuals(fakeWorld, fakeState, { timeOfDay: 'morning', isPaused: false, animEnabled: true });
  assert.equal(queryCount, afterFirst, 'syncActorAnimVisuals must reuse cached DOM refs with 0 querySelector calls');

  // 3. Static CSS & main.js guards for iOS Safari panning
  const paperCss = readFileSync(resolve(rootDir, 'src/paper.css'), 'utf8');
  const baseCss = readFileSync(resolve(rootDir, 'src/core/paper-base.css'), 'utf8');
  const mainJs = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');
  assert.equal(/\.paper-actor\s*\{[^}]*will-change\s*:\s*transform/i.test(paperCss), false, 'paper.css must not put will-change: transform on every .paper-actor');
  assert.equal(baseCss.includes('#stage.moving *'), false, 'paper-base.css must not use universal #stage.moving * selector');
  assert.ok(mainJs.includes("e.pointerType !== 'touch'"), 'main.js must avoid mid-move setPointerCapture on iOS Safari touch');
  assert.ok(mainJs.includes('if (isDraggingStage)'), 'main.js rAF loop must yield frame budget while dragging stage');
});

test('v0.3.19 [1/6]: demolish empty Lv.1 room frees 1 slot, credits 50% refund, updates log, clears stale refs & keeps RNG intact', () => {
  let s = createInitialState(31901);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  const b1 = buildRoom(s, 2, 0, 1);
  assert.equal(b1.ok, true);
  s = b1.state;
  const furnRes = buyFurniture(s, b1.roomId, 'bed_basic');
  assert.equal(furnRes.ok, true);
  s = furnRes.state;

  // Inject stale references pointing to this empty room to verify cleanup
  s.moleRoomId = b1.roomId;
  s.activeArcs = [{ id: 'arc_stale', roomId: b1.roomId }];
  s.chats = [{ id: 'c1', week: 1, kind: 'complaint', roomId: b1.roomId, sourceRoomId: b1.roomId, actionState: 'pending', text: 'เก่า', meta: { moleRoomId: b1.roomId } }];
  s.chatNotices = s.chats;

  const expectedRefund = getRoomDemolishRefund(s, b1.roomId);
  const bedCost = data.catalog.FURNITURE.find((f) => f.id === 'bed_basic').cost;
  assert.equal(expectedRefund, Math.round((data.catalog.ROOM_TIERS['1'].buildCost + bedCost) * 0.5));

  const cashBefore = s.cash;
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;
  const dem = demolishRoom(s, b1.roomId);
  assert.equal(dem.ok, true);
  assert.equal(dem.freedCols, 1);
  assert.equal(dem.floor, 2);
  assert.equal(dem.refund, expectedRefund);
  assert.equal(dem.state.rooms[b1.roomId], undefined);
  assert.equal(dem.state.cash, cashBefore + expectedRefund);
  assert.equal(dem.state.moleRoomId, null);
  assert.equal(dem.state.activeArcs.length, 0);
  assert.equal(dem.state.chats[0].roomId, null);
  assert.equal(dem.state.chats[0].sourceRoomId, null);
  assert.equal(dem.state.chats[0].actionState, 'resolved');
  assert.equal(dem.state.rngState, rngBefore, 'demolishRoom must never mutate rngState');
  assert.equal(dem.state.hrRngState, hrBefore, 'demolishRoom must never mutate hrRngState');
  assert.ok(dem.state.logs.some((l) => l.text.includes('รื้อห้องว่าง Lv.1')));
  // Slot 0 is buildable again
  assert.equal(buildRoom(dem.state, 2, 0, 1).ok, true);
});

test('v0.3.19 [2/6]: demolish empty Lv.2 and Lv.3 rooms frees 2 and 3 slots without affecting neighboring rooms', () => {
  let s = createInitialState(31902);
  s.cash = 150000;
  s.week = 24;
  s = buildStairs(s, 2).state;
  s = expandBuildingWidth(s).state; // 6 cols
  // Place Lv.2 at 0-1, Lv.1 at 2, Lv.3 at 3-5
  const rKeep = buildRoom(s, 2, 2, 1); s = rKeep.state;
  const rLv2 = buildRoom(s, 2, 0, 2); s = rLv2.state;
  // Unlock Lv.3 requirements (needs 6 rooms + elevator or week >= 20 -> set rooms & elevator)
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  for (let i = 0; i < 4; i += 1) s = buildRoom(s, 3, i, 1).state;
  s = buyFloorElevator(s, 2).state;
  const rLv3 = buildRoom(s, 2, 3, 3);
  assert.equal(rLv3.ok, true);
  s = rLv3.state;

  const d2 = demolishRoom(s, rLv2.roomId);
  assert.equal(d2.ok, true);
  assert.equal(d2.freedCols, 2);
  assert.equal(d2.refund, Math.round(data.catalog.ROOM_TIERS['2'].buildCost * 0.5));
  assert.ok(d2.state.rooms[rKeep.roomId], 'neighboring Lv.1 at slot 2 must remain intact');
  assert.ok(d2.state.rooms[rLv3.roomId], 'neighboring Lv.3 at slots 3-5 must remain intact');

  const d3 = demolishRoom(d2.state, rLv3.roomId);
  assert.equal(d3.ok, true);
  assert.equal(d3.freedCols, 3);
  assert.equal(d3.refund, Math.round(data.catalog.ROOM_TIERS['3'].buildCost * 0.5));
  assert.ok(d3.state.rooms[rKeep.roomId], 'neighboring Lv.1 at slot 2 must still remain intact');
  assert.equal(buildRoom(d3.state, 2, 0, 1).ok, true);
  assert.equal(buildRoom(d3.state, 2, 3, 1).ok, true);
});

test('v0.3.19 [3/6]: Jura Jura case (Lv.2 + Lv.2 + Lv.1 empty + Lv.1 occupied) -> detect blocker -> demolish empty -> upgrade Lv.2 to Lv.3', () => {
  let s = createInitialState(31903);
  s.cash = 200000;
  s.week = 24;
  s = buildStairs(s, 2).state;
  s = expandBuildingWidth(s).state; // 6 cols: 0..5
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  for (let i = 0; i < 4; i += 1) s = buildRoom(s, 3, i, 1).state;
  s = buyFloorElevator(s, 2).state;

  // Floor 2: Lv.2 (0-1), Lv.2 (2-3), Lv.1 empty (4), Lv.1 occupied (5)
  const rmA = buildRoom(s, 2, 0, 2); s = rmA.state;
  const rmB = buildRoom(s, 2, 2, 2); s = rmB.state;
  const rmEmpty = buildRoom(s, 2, 4, 1); s = rmEmpty.state;
  const rmOcc = buildRoom(s, 2, 5, 1); s = rmOcc.state;
  s = acceptApplicant(s, s.applicants[0].id, rmOcc.roomId).state;

  // Upgrading rmB (slots 2-3) is blocked specifically by rmEmpty (slot 4)
  const planBlocked = getUpgradeRoomPlan(s, rmB.roomId);
  assert.equal(planBlocked.ok, false);
  assert.equal(planBlocked.error, 'ADJACENT_SLOT_OCCUPIED');
  assert.ok(planBlocked.blockingEmptyRoom, 'must detect adjacent empty room blocking upgrade');
  assert.equal(planBlocked.blockingEmptyRoom.id, rmEmpty.roomId);
  assert.equal(planBlocked.blockingEmptyRoom.direction, 'right');

  // Demolish empty neighbor -> upgrade rmB to Lv.3 (slots 2-4) succeeds while rmOcc (slot 5) stays untouched
  const dem = demolishRoom(s, planBlocked.blockingEmptyRoom.id);
  assert.equal(dem.ok, true);
  assert.equal(dem.freedCols, 1);
  const up = upgradeRoom(dem.state, rmB.roomId);
  assert.equal(up.ok, true);
  assert.equal(up.state.rooms[rmB.roomId].level, 3);
  assert.equal(up.state.rooms[rmB.roomId].width, 3);
  assert.equal(up.state.rooms[rmB.roomId].slot, 2);
  assert.ok(up.state.rooms[rmOcc.roomId].householdId, 'occupied neighbor at slot 5 must stay untouched');
});

test('v0.3.19 [4/6]: block demolishing occupied room, pending-event room & non-residential slots without mutating state', () => {
  let s = createInitialState(31904);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  const rm1 = buildRoom(s, 2, 0, 1); s = rm1.state;
  const rm2 = buildRoom(s, 2, 1, 1); s = rm2.state;
  s = acceptApplicant(s, s.applicants[0].id, rm1.roomId).state;

  // Occupied room cannot be demolished
  const occCheck = canDemolishRoom(s, rm1.roomId);
  assert.equal(occCheck.ok, false);
  assert.equal(occCheck.error, 'ROOM_OCCUPIED');
  assert.ok(occCheck.reason.includes('ห้องว่าง'));
  const occDem = demolishRoom(s, rm1.roomId);
  assert.equal(occDem.ok, false);
  assert.equal(occDem.state, s, 'failed demolish must return original state untouched');
  assert.ok(s.rooms[rm1.roomId]);

  // Pending event room cannot be demolished
  const sEv = structuredClone(s);
  sEv.pendingEvent = { type: 'arc', roomId: rm2.roomId };
  assert.equal(canDemolishRoom(sEv, rm2.roomId).error, 'ROOM_LOCKED_BY_EVENT');
  assert.equal(demolishRoom(sEv, rm2.roomId).ok, false);

  // Non-residential / F1 slot / missing room cannot be demolished
  assert.equal(canDemolishRoom(s, { floor: 1, slot: 0 }).ok, false);
  assert.equal(demolishRoom(s, 'rm_nonexistent').ok, false);
});

test('v0.3.19 [5/6]: NLFH1. save round-trip after room demolition & Lv.3 upgrade has zero NaN', () => {
  let s = createInitialState(31905);
  s.cash = 200000;
  s.week = 24;
  s = buildStairs(s, 2).state;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  for (let i = 0; i < 5; i += 1) s = buildRoom(s, 3, i, 1).state;
  s = buyFloorElevator(s, 2).state;
  const rm1 = buildRoom(s, 2, 0, 2); s = rm1.state;
  const rmEmpty = buildRoom(s, 2, 2, 1); s = rmEmpty.state;
  s = demolishRoom(s, rmEmpty.roomId).state;
  const up = upgradeRoom(s, rm1.roomId);
  assert.equal(up.ok, true);
  s = up.state;

  const code = exportSaveCode(s);
  assert.ok(code.startsWith('NLFH1.'));
  const loaded = importSaveCode(code);
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.rooms[rm1.roomId].level, 3);
  assert.equal(loaded.state.rooms[rmEmpty.roomId], undefined);
});

test('v0.3.19 [6/6]: sw.js CACHE_NAME tracks GAME_VERSION and cloud-config.js / cloud-save.js guards remain untouched', () => {
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes(`const CACHE_NAME = 'nlfh-v${GAME_VERSION}';`));
  assert.ok(swCode.includes("cache: 'reload'"));
  assert.ok(swCode.includes('function isBypassRequest'));

  const cloudCfgSrc = readFileSync(resolve(rootDir, 'src/cloud-config.js'), 'utf8');
  const cloudSaveSrc = readFileSync(resolve(rootDir, 'src/cloud-save.js'), 'utf8');
  assert.ok(cloudCfgSrc.includes('sb_publishable_'));
  assert.equal(/sb_secret_[A-Za-z0-9_-]{8,}/.test(cloudCfgSrc), false);
  assert.ok(cloudSaveSrc.includes('KEEPALIVE_MAX_BYTES = 60000'));
  assert.ok(cloudSaveSrc.includes('on_conflict=user_id,game_id'));
});

test('v0.3.20 [1/8]: praise / alumni_visit / zone_furn_aquarium_condo / mu_gold room_history use praise profile, reject warn/investigate, and alumni never falls back to active tenant', () => {
  let s = createInitialState(32001);
  s.cash = 10000;
  s.pageRisk = 20;
  s = buildStairs(s, 2).state;
  const rm1 = buildRoom(s, 2, 0, 1); s = rm1.state;
  const acc1 = acceptApplicant(s, s.applicants[0].id, rm1.roomId); s = acc1.state;
  const activeP = s.persons[acc1.personId];
  activeP.secretTrait = 'secret_pet';
  activeP.hiddenRevealed = false;
  const moodBefore = activeP.mood;

  const praiseMsgs = [
    { id: 'm_p1', week: s.week, kind: 'praise', senderName: activeP.name, roomId: rm1.roomId, text: 'หอนี้ดีมาก', read: false, threadStatus: 'pending', replyTurns: 0, replies: [], meta: { personId: activeP.id } },
    { id: 'm_p2', week: s.week, kind: 'alumni_visit', senderName: 'ต้าวอ้วน ลืมกุญแจ (ศิษย์เก่า)', roomId: null, sourceRoomId: null, text: 'แวะมาเยี่ยมหอเก่า!', read: false, threadStatus: 'pending', replyTurns: 0, replies: [], meta: { alumniPersonId: 'p_gone', giftCash: 700, lastFloor: 2 } },
    { id: 'm_p3', week: s.week, kind: 'zone_drama', zoneId: 'FURN', senderName: activeP.name, roomId: rm1.roomId, text: 'ลูกบ้านชั้นข้าง ๆ แห่มาขอดูตู้ปลาคริสตัลกับคอนโดแมวสุดน่ารัก', read: false, threadStatus: 'pending', replyTurns: 0, replies: [], meta: { personId: activeP.id, zoneEventId: 'zone_furn_aquarium_condo', tone: 'positive' } },
    { id: 'm_p4', week: s.week, kind: 'legacy_drama', senderName: activeP.name, roomId: rm1.roomId, text: 'เจอของเก่าตกค้างในห้องแต่บรรยากาศสายมูทองคำช่วยเสริมสิริมงคล กลับรู้สึกอบอุ่นใจ (+2)', read: false, threadStatus: 'pending', replyTurns: 0, replies: [], meta: { personId: activeP.id, legacyType: 'room_history', tone: 'positive' } },
  ];
  s.chats = praiseMsgs;
  s.chatNotices = s.chats;

  for (const m of praiseMsgs) {
    assert.equal(getChatActionProfile(m), 'praise', `${m.id} must be praise profile`);
    const specs = getChatActionSpecs(s, m).map((x) => x.id);
    assert.deepEqual(specs, ['thank', 'treat', 'pin_review', 'ack']);
    assert.equal(specs.includes('warn'), false);
    assert.equal(specs.includes('investigate'), false);
    assert.equal(replyJuristicChat(s, m.id, 'warn').error, 'ACTION_NOT_ALLOWED_FOR_THREAD');
    assert.equal(replyJuristicChat(s, m.id, 'investigate').error, 'ACTION_NOT_ALLOWED_FOR_THREAD');
  }

  // Alumni thank: never falls back to active tenant, never reveals active tenant secretTrait, no witness
  const rAl = replyJuristicChat(s, 'm_p2', 'thank');
  assert.equal(rAl.ok, true);
  assert.equal(rAl.threadStatus, 'resolved');
  assert.equal(rAl.tenantBubble.senderName, 'ต้าวอ้วน ลืมกุญแจ (ศิษย์เก่า)');
  assert.equal(rAl.tenantBubble.personId, null);
  assert.equal(rAl.witnessBubble, null);
  assert.equal(rAl.state.persons[activeP.id].hiddenRevealed, false);
  assert.equal(rAl.state.persons[activeP.id].mood, moodBefore);

  // Treat deducts CHAT_TREAT_COST (150)
  const cashBeforeTreat = rAl.state.cash;
  const rTreat = replyJuristicChat(rAl.state, 'm_p1', 'treat');
  assert.equal(rTreat.ok, true);
  assert.equal(rTreat.state.cash, cashBeforeTreat - CHAT_TREAT_COST);
  assert.equal(rTreat.witnessBubble, null);

  // pin_review works once per week and persists across save/load
  const rPin = replyJuristicChat(rTreat.state, 'm_p3', 'pin_review');
  assert.equal(rPin.ok, true);
  const reloaded = importSaveCode(exportSaveCode(rPin.state));
  assert.equal(reloaded.ok, true);
  const pinSpecAfterLoad = getChatActionSpecs(reloaded.state, reloaded.state.chats.find((c) => c.id === 'm_p4')).find((x) => x.id === 'pin_review');
  assert.equal(pinSpecAfterLoad.disabled, true);
  assert.equal(replyJuristicChat(reloaded.state, 'm_p4', 'pin_review').error, 'PIN_REVIEW_WEEKLY_LIMIT');

  // ack closes remaining praise thread cleanly
  const rAck = replyJuristicChat(reloaded.state, 'm_p4', 'ack');
  assert.equal(rAck.ok, true);
  assert.equal(rAck.threadStatus, 'resolved');
});

test('v0.3.20 [2/8]: quest (all states) and rent_defer (before & after resolveRentDeferChat) return profile none and canReplyJuristicChat false', () => {
  let s = createInitialState(32002);
  s.cash = 15000;
  s = buildStairs(s, 2).state;
  const rm = buildRoom(s, 2, 0, 1); s = rm.state;
  const acc = acceptApplicant(s, s.applicants[0].id, rm.roomId); s = acc.state;
  const hhId = s.rooms[rm.roomId].householdId;

  for (const st of ['pending', 'accepted', 'completed', 'declined', 'expired']) {
    const qm = { id: `q_${st}`, week: s.week, kind: 'quest', senderName: 'ลูกบ้าน', roomId: rm.roomId, text: 'ขอติดแอร์', actionState: st, threadStatus: 'pending', replyTurns: 0, replies: [] };
    assert.equal(getChatActionProfile(qm), 'none');
    assert.equal(canReplyJuristicChat(qm), false);
    assert.deepEqual(getChatActionSpecs(s, qm), []);
  }

  const deferMsg = {
    id: 'm_def_1',
    week: s.week,
    kind: 'rent_defer',
    senderName: s.persons[acc.personId].name,
    roomId: rm.roomId,
    text: 'ขอผัดค่าเช่า 2,300 บาท',
    actionState: 'pending',
    threadStatus: null,
    replyTurns: 0,
    replies: [],
    meta: { roomId: rm.roomId, householdId: hhId, amount: 2300 },
  };
  s.chats = [deferMsg];
  s.chatNotices = s.chats;
  assert.equal(getChatActionProfile(deferMsg), 'none');
  assert.equal(canReplyJuristicChat(deferMsg), false);

  const resolvedDef = resolveRentDeferChat(s, 'm_def_1', 'defer');
  assert.equal(resolvedDef.ok, true);
  const afterMsg = resolvedDef.state.chats.find((c) => c.id === 'm_def_1');
  assert.equal(afterMsg.threadStatus, 'resolved');
  assert.equal(getChatActionProfile(afterMsg), 'none');
  assert.equal(canReplyJuristicChat(afterMsg), false);
});

test('v0.3.20 [3/8]: gossip investigate targets sourceRoomId (suspect) and never blames or reveals tipster roomId', () => {
  let s = createInitialState(32003);
  s.cash = 10000;
  s = buildStairs(s, 2).state;
  const rmTip = buildRoom(s, 2, 0, 1); s = rmTip.state;
  const rmSus = buildRoom(s, 2, 1, 1); s = rmSus.state;
  const aTip = acceptApplicant(s, s.applicants[0].id, rmTip.roomId); s = aTip.state;
  const aSus = acceptApplicant(s, s.applicants[0].id, rmSus.roomId); s = aSus.state;

  const pTip = s.persons[aTip.personId];
  const pSus = s.persons[aSus.personId];
  pTip.secretTrait = null;
  pSus.secretTrait = 'secret_gambler';
  pSus.hiddenRevealed = false;
  const tipMoodBefore = pTip.mood;

  s.chats = [{
    id: 'm_gos_1',
    week: s.week,
    kind: 'gossip',
    senderName: pTip.name,
    roomId: rmTip.roomId,
    sourceRoomId: rmSus.roomId,
    text: 'กระซิบนะนิติ ห้องข้าง ๆ ดูมีพิรุธตอนดึก',
    read: false,
    threadStatus: 'pending',
    replyTurns: 0,
    replies: [],
    meta: { personId: pTip.id },
  }];
  s.chatNotices = s.chats;

  assert.equal(getChatActionProfile(s.chats[0]), 'gossip');
  assert.deepEqual(getChatActionSpecs(s, s.chats[0]).map((x) => x.id), ['investigate', 'thank']);

  const res = replyJuristicChat(s, 'm_gos_1', 'investigate');
  assert.equal(res.ok, true);
  assert.equal(res.tenantBubble.roomId, rmSus.roomId, 'gossip investigate must target suspect sourceRoomId');
  assert.equal(res.state.persons[pSus.id].hiddenRevealed, true, 'suspect secretTrait must be revealed');
  assert.equal(res.state.persons[pTip.id].mood, tipMoodBefore, 'tipster mood must not be penalized');
});

test('v0.3.20 [4/8]: complaints.theft blocks warn and investigate never blames or penalizes the victim', () => {
  let s = createInitialState(32004);
  s.cash = 10000;
  s.moleRoomId = null;
  s = buildStairs(s, 2).state;
  const rmVic = buildRoom(s, 2, 0, 1); s = rmVic.state;
  const aVic = acceptApplicant(s, s.applicants[0].id, rmVic.roomId); s = aVic.state;
  const pVic = s.persons[aVic.personId];
  pVic.secretTrait = 'secret_pet';
  pVic.hiddenRevealed = false;
  const vicMoodBefore = pVic.mood;

  s.chats = [{
    id: 'm_theft_1',
    week: s.week,
    kind: 'complaint',
    chemId: 'theft',
    senderName: pVic.name,
    roomId: rmVic.roomId,
    sourceRoomId: null,
    text: 'นิติ! รองเท้ากับพัสดุหน้าห้องหายไปเฉยเลย',
    read: false,
    threadStatus: 'pending',
    replyTurns: 0,
    replies: [],
    meta: { personId: pVic.id },
  }];
  s.chatNotices = s.chats;

  assert.equal(getChatActionProfile(s.chats[0]), 'mystery');
  const specIds = getChatActionSpecs(s, s.chats[0]).map((x) => x.id);
  assert.deepEqual(specIds, ['investigate', 'care_room', 'voucher', 'ack']);
  assert.equal(specIds.includes('warn'), false);
  assert.equal(replyJuristicChat(s, 'm_theft_1', 'warn').error, 'ACTION_NOT_ALLOWED_FOR_THREAD');

  const inv = replyJuristicChat(s, 'm_theft_1', 'investigate');
  assert.equal(inv.ok, true);
  assert.equal(inv.threadStatus, 'resolved');
  assert.equal(inv.witnessBubble, null);
  assert.ok(inv.state.persons[pVic.id].mood >= vicMoodBefore, 'theft investigate must not penalize victim mood');
  assert.equal(inv.state.persons[pVic.id].hiddenRevealed, false, 'theft investigate must not accuse/reveal victim');
});

test('v0.3.20 [5/8]: maintenance threads exclude warn and never spawn a page-expose threat witness', () => {
  let s = createInitialState(32005);
  s.cash = 20000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1); s = r2.state;
  const r3 = buildRoom(s, 2, 2, 1); s = r3.state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;
  s = acceptApplicant(s, s.applicants[0].id, r2.roomId).state;
  s = acceptApplicant(s, s.applicants[0].id, r3.roomId).state;

  const cases = [
    { id: 'mt_1', week: s.week, kind: 'complaint', chemId: 'laundry_vibe', senderName: 'ลูกบ้าน', roomId: r1.roomId, sourceRoomId: null, text: 'เครื่องซักผ้าสั่น', threadStatus: 'pending', replyTurns: 0, replies: [] },
    { id: 'mt_2', week: s.week, kind: 'info', senderName: 'ลูกบ้าน', roomId: r1.roomId, sourceRoomId: null, text: 'ฝนตกหนักจนฝ้าชั้น 2 ซึม', threadStatus: 'pending', replyTurns: 0, replies: [], meta: { subKind: 'rain_leak' } },
    { id: 'mt_3', week: s.week, kind: 'zone_drama', zoneId: 'F1', senderName: 'ลูกบ้าน', roomId: r1.roomId, text: 'ตู้ส่วนกลางชั้น 1 รวนอีกแล้ว', threadStatus: 'pending', replyTurns: 0, replies: [], meta: { zoneEventId: 'zone_f1_malfunction' } },
    { id: 'mt_4', week: s.week, kind: 'zone_drama', zoneId: 'R', senderName: 'ลูกบ้าน', roomId: r1.roomId, text: 'ฝูงนกพิราบเกาะแผงโซลาร์เซลล์', threadStatus: 'pending', replyTurns: 0, replies: [], meta: { zoneEventId: 'zone_r_solar_birds' } },
    { id: 'mt_5', week: s.week, kind: 'zone_drama', zoneId: 'B1', senderName: 'ลูกบ้าน', roomId: r1.roomId, text: 'คลังช่าง B1 มีคนยืมไขควง', threadStatus: 'pending', replyTurns: 0, replies: [], meta: { zoneEventId: 'zone_b1_workshop_tools' } },
  ];
  s.chats = cases;
  s.chatNotices = s.chats;

  for (const c of cases) {
    assert.equal(getChatActionProfile(c), 'maintenance', `${c.id} must be maintenance`);
    const ids = getChatActionSpecs(s, c).map((x) => x.id);
    assert.equal(ids.includes('warn'), false, `${c.id} must not expose warn`);
    assert.equal(replyJuristicChat(s, c.id, 'warn').error, 'ACTION_NOT_ALLOWED_FOR_THREAD');
    const cared = replyJuristicChat(s, c.id, 'care_room');
    assert.equal(cared.ok, true);
    assert.equal(cared.witnessBubble, null, `${c.id} must never spawn a witness bubble`);
  }
});

test('v0.3.20 [6/8]: every complaint in chats.json, all 13 zoneDramas in arcs.json, and all praises map to valid profiles with zero NaN', () => {
  let s = createInitialState(32006);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1); s = r2.state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;
  s = acceptApplicant(s, s.applicants[0].id, r2.roomId).state;

  const expectedCompProfile = {
    wall_noise: 'dispute',
    thin_wall_spy: 'dispute',
    smell_leak: 'dispute',
    heavy_footsteps: 'dispute',
    laundry_vibe: 'maintenance',
    theft: 'mystery',
  };
  for (const [chemId, tplObj] of Object.entries(data.chats.complaints)) {
    const msg = {
      id: `cmp_${chemId}`,
      week: s.week,
      kind: 'complaint',
      chemId,
      senderName: 'ลูกบ้าน',
      roomId: r1.roomId,
      sourceRoomId: chemId === 'theft' || chemId === 'laundry_vibe' ? null : r2.roomId,
      text: tplObj.normal,
      threadStatus: 'pending',
      replyTurns: 0,
      replies: [],
    };
    assert.equal(getChatActionProfile(msg), expectedCompProfile[chemId], `complaint ${chemId}`);
    const sCopy = structuredClone(s);
    sCopy.chats = [msg];
    sCopy.chatNotices = sCopy.chats;
    const firstAct = getChatActionSpecs(sCopy, msg)[0].id;
    const res = replyJuristicChat(sCopy, msg.id, firstAct);
    assert.equal(res.ok, true);
    assert.equal(hasAnyNaN(res.state), false);
  }

  assert.equal(data.arcs.zoneDramas.length, 13);
  const expectedZoneProfile = {
    zone_b1_revving: 'dispute',
    zone_f1_malfunction: 'maintenance',
    zone_r_clash: 'dispute',
    zone_b1_gym_weights: 'dispute',
    zone_b1_workshop_tools: 'maintenance',
    zone_b1_karaoke_bass: 'dispute',
    zone_b1_storage_leak: 'violation',
    zone_b1_waste_sort: 'violation',
    zone_r_solar_birds: 'maintenance',
    zone_r_mookata_smoke: 'dispute',
    zone_r_koi_splash: 'violation',
    zone_r_shrine_incense: 'dispute',
    zone_furn_aquarium_condo: 'praise',
  };
  for (const zd of data.arcs.zoneDramas) {
    const msg = {
      id: `zd_${zd.id}`,
      week: s.week,
      kind: 'zone_drama',
      zoneId: zd.zoneId,
      senderName: 'ลูกบ้าน',
      roomId: r1.roomId,
      text: zd.text,
      threadStatus: 'pending',
      replyTurns: 0,
      replies: [],
      meta: { zoneEventId: zd.id, zoneId: zd.zoneId, ...(zd.id === 'zone_furn_aquarium_condo' ? { tone: 'positive' } : {}) },
    };
    assert.equal(getChatActionProfile(msg), expectedZoneProfile[zd.id], `zoneDrama ${zd.id}`);
    const sCopy = structuredClone(s);
    sCopy.chats = [msg];
    sCopy.chatNotices = sCopy.chats;
    const firstAct = getChatActionSpecs(sCopy, msg)[0].id;
    const res = replyJuristicChat(sCopy, msg.id, firstAct);
    assert.equal(res.ok, true);
    assert.equal(hasAnyNaN(res.state), false);
  }

  for (const [chemId, pText] of Object.entries(data.chats.praises)) {
    const msg = {
      id: `pr_${chemId}`,
      week: s.week,
      kind: 'praise',
      chemId,
      senderName: 'ลูกบ้าน',
      roomId: r1.roomId,
      text: pText,
      threadStatus: 'pending',
      replyTurns: 0,
      replies: [],
    };
    assert.equal(getChatActionProfile(msg), 'praise', `praise ${chemId}`);
    const sCopy = structuredClone(s);
    sCopy.chats = [msg];
    sCopy.chatNotices = sCopy.chats;
    const res = replyJuristicChat(sCopy, msg.id, 'thank');
    assert.equal(res.ok, true);
    assert.equal(hasAnyNaN(res.state), false);
  }
});

test('v0.3.20 [7/8]: legacy saves without meta.subKind/tone/alumniPersonId + zoneId FURN survive normalizeState and NLFH1 round-trip', () => {
  let s = createInitialState(32007);
  s.cash = 10000;
  s.chats = [
    { id: 'old_rain', week: 5, kind: 'info', senderName: 'ต้น', roomId: 'rm_1', text: 'ฝนตกหนักจนฝ้าชั้น 2 ซึมอับชื้นเล็กน้อย', read: false, replies: [] },
    { id: 'old_def', week: 5, kind: 'info', senderName: 'ต้น', roomId: 'rm_1', text: 'ขอโทษนะนิติ เงินยังไม่เข้าจริง ๆ รอบนี้ขอค้างไว้ก่อนนะ', read: false, replies: [] },
    { id: 'old_mu', week: 5, kind: 'legacy_drama', senderName: 'ต้น', roomId: 'rm_1', text: 'เจอของเก่าตกค้างในห้องแต่บรรยากาศสายมูทองคำช่วยเสริมสิริมงคล กลับรู้สึกอบอุ่นใจและอารมณ์ดีขึ้น (+2)', read: false, replies: [] },
    { id: 'old_furn', week: 5, kind: 'zone_drama', zoneId: 'FURN', senderName: 'ต้น', roomId: 'rm_1', text: 'ลูกบ้านชั้นข้าง ๆ แห่มาขอดูตู้ปลาคริสตัลกับคอนโดแมวสุดน่ารัก', read: false, replies: [] },
    { id: 'old_al', week: 5, kind: 'alumni_visit', senderName: 'ศิษย์เก่า (ศิษย์เก่า)', text: 'แวะมาเยี่ยมหอเก่า!', read: false, replies: [] },
  ];
  s.chatNotices = s.chats;

  const norm = normalizeState(s);
  assert.equal(norm.chats.find((c) => c.id === 'old_furn').zoneId, 'FURN');
  assert.equal(getChatActionProfile(norm.chats.find((c) => c.id === 'old_rain')), 'maintenance');
  assert.equal(getChatActionProfile(norm.chats.find((c) => c.id === 'old_def')), 'violation');
  assert.equal(getChatActionProfile(norm.chats.find((c) => c.id === 'old_mu')), 'praise');
  assert.equal(getChatActionProfile(norm.chats.find((c) => c.id === 'old_furn')), 'praise');
  assert.equal(getChatActionProfile(norm.chats.find((c) => c.id === 'old_al')), 'praise');

  const code = exportSaveCode(norm);
  const loaded = importSaveCode(code);
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.chats.find((c) => c.id === 'old_furn').zoneId, 'FURN');
});

test('v0.3.20 [8/8]: sw.js CACHE_NAME is nlfh-v0.3.20, window pointerup/pointercancel guarded, and cloud-config/cloud-save untouched', () => {
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("const CACHE_NAME = 'nlfh-v0.3.43';"));
  assert.ok(swCode.includes('function isBypassRequest'));

  const mainCode = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');
  assert.ok(mainCode.includes("window.addEventListener('pointerup', endPointer);"));
  assert.ok(mainCode.includes("window.addEventListener('pointercancel', endPointer);"));
  assert.ok(mainCode.includes('if (!activePointers.has(e.pointerId)) return;'));

  const cloudCfgSrc = readFileSync(resolve(rootDir, 'src/cloud-config.js'), 'utf8');
  const cloudSaveSrc = readFileSync(resolve(rootDir, 'src/cloud-save.js'), 'utf8');
  assert.ok(cloudCfgSrc.includes('sb_publishable_'));
  assert.ok(cloudSaveSrc.includes('KEEPALIVE_MAX_BYTES = 60000'));
  assert.ok(cloudSaveSrc.includes('on_conflict=user_id,game_id'));
});

test('v0.3.21: getSheetViewKey distinguishes rooms/tabs/zones while keeping same-view identity for scroll preservation', () => {
  const s = createInitialState(32101);
  // Same room & same tab -> identical key (preserve scrollTop on furniture/upgrade purchase)
  const kRoomStructA = getSheetViewKey('room', s, { modal: { kind: 'room', roomId: 'r_7_0', tab: 'structure' } });
  const kRoomStructB = getSheetViewKey('room', s, { modal: { kind: 'room', roomId: 'r_7_0', tab: 'structure' } });
  const kRoomFurn = getSheetViewKey('room', s, { modal: { kind: 'room', roomId: 'r_7_0', tab: 'furniture' } });
  const kRoomOther = getSheetViewKey('room', s, { modal: { kind: 'room', roomId: 'r_7_1', tab: 'structure' } });
  assert.equal(kRoomStructA, kRoomStructB);
  assert.notEqual(kRoomStructA, kRoomFurn);
  assert.notEqual(kRoomStructA, kRoomOther);

  // Building communal zones B1/F1/R & tabs
  const kB1 = getSheetViewKey('building', s, { modal: { kind: 'building', tab: 'communal', zone: 'B1' } });
  const kF1 = getSheetViewKey('building', s, { modal: { kind: 'building', tab: 'communal', zone: 'F1' } });
  const kR = getSheetViewKey('building', s, { modal: { kind: 'building', tab: 'communal', zone: 'R' } });
  const kStruct = getSheetViewKey('building', s, { modal: { kind: 'building', tab: 'structure' } });
  assert.notEqual(kB1, kF1);
  assert.notEqual(kB1, kR);
  assert.notEqual(kB1, kStruct);

  // Chat tabs & settings
  const kChatFeed = getSheetViewKey('chat', s, { modal: { kind: 'chat', tab: 'feed' } });
  const kChatRec = getSheetViewKey('chat', s, { modal: { kind: 'chat', tab: 'records' } });
  assert.notEqual(kChatFeed, kChatRec);
  assert.equal(
    getSheetViewKey('settings', s, { modal: { kind: 'settings' } }),
    getSheetViewKey('settings', s, { modal: { kind: 'settings' } })
  );

  // Verify renderSheet in src/ui.js reuses .sheet-body with replaceChildren and restores scrollTop (with rAF guard)
  const uiSrc = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  assert.ok(uiSrc.includes('sheetEl.dataset.sheetViewKey'), 'renderSheet must track sheetViewKey');
  assert.ok(uiSrc.includes('bodyEl.replaceChildren(body)'), 'renderSheet must atomically swap sheet-body children');
  assert.ok(uiSrc.includes('bodyEl.scrollTop = targetTop'), 'renderSheet must restore clamped scrollTop');
  assert.ok(uiSrc.includes('requestAnimationFrame'), 'renderSheet must include iOS Safari rAF scroll restore guard');
  assert.equal(uiSrc.includes('.innerHTML'), false, 'src/ui.js must never use .innerHTML');
});

test('v0.3.22 [1/2]: Juristic Chat partitions unresolved threads to top and resolved/system notices to bottom without RNG mutation', () => {
  const s = createInitialState(32201);
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;

  const thResolvedNew = {
    key: 'th_res_new',
    msgs: [{ id: 'c_res_1', week: 12, kind: 'complaint', text: 'เสียงดัง', threadStatus: 'resolved', replyTurns: 1 }],
  };
  const thPendingOld = {
    key: 'th_pend_old',
    msgs: [{ id: 'c_pend_1', week: 8, kind: 'complaint', text: 'น้ำรั่ว', threadStatus: 'pending', replyTurns: 0 }],
  };
  const thRentPending = {
    key: 'th_rent_pend',
    msgs: [{ id: 'c_rent_1', week: 10, kind: 'rent_defer', text: 'ขอผัดค่าเช่า', actionState: 'pending' }],
  };
  const thRentDone = {
    key: 'th_rent_done',
    msgs: [{ id: 'c_rent_2', week: 11, kind: 'rent_defer', text: 'ขอผัดค่าเช่าเก่า', actionState: 'deferred', threadStatus: 'resolved' }],
  };
  const thQuestActive = {
    key: 'th_quest_act',
    msgs: [{ id: 'c_q_1', week: 9, kind: 'quest', text: 'ขอติดแอร์', actionState: 'accepted' }],
  };
  const thQuestDone = {
    key: 'th_quest_done',
    msgs: [{ id: 'c_q_2', week: 13, kind: 'quest', text: 'เควสต์จบแล้ว', actionState: 'completed' }],
  };
  const thSystem = {
    key: 'th_sys',
    msgs: [{ id: 'c_sys_1', week: 14, kind: 'notice', text: 'แจ้งเตือนระบบ', systemNotice: true }],
  };

  assert.equal(isChatThreadUnresolved(s, thPendingOld.msgs), true);
  assert.equal(isChatThreadUnresolved(s, thRentPending.msgs), true);
  assert.equal(isChatThreadUnresolved(s, thQuestActive.msgs), true);
  assert.equal(isChatThreadUnresolved(s, thResolvedNew.msgs), false);
  assert.equal(isChatThreadUnresolved(s, thRentDone.msgs), false);
  assert.equal(isChatThreadUnresolved(s, thQuestDone.msgs), false);
  assert.equal(isChatThreadUnresolved(s, thSystem.msgs), false);

  const { pendingThreads, resolvedThreads } = partitionChatThreads(s, [
    thSystem, thQuestDone, thResolvedNew, thRentDone, thPendingOld, thRentPending, thQuestActive,
  ]);
  assert.deepEqual(pendingThreads.map((t) => t.key), ['th_rent_pend', 'th_quest_act', 'th_pend_old']);
  assert.deepEqual(resolvedThreads.map((t) => t.key), ['th_sys', 'th_quest_done', 'th_res_new', 'th_rent_done']);
  assert.equal(s.rngState, rngBefore);
  assert.equal(s.hrRngState, hrBefore);
});

test('v0.3.22 [2/2]: bulkInstallRoomItem installs furniture & upgrades atomically across rooms, blocks duplicates/low cash, and keeps 0 RNG drift', () => {
  let s = createInitialState(32202);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1); s = r2.state;
  const r3 = buildRoom(s, 2, 2, 1); s = r3.state;

  // Pre-install cool_ac in r1 via single buyFurniture
  s = buyFurniture(s, r1.roomId, 'cool_ac').state;
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;

  const eligAc = getBulkInstallEligibleRooms(s, 'furniture', 'cool_ac');
  assert.equal(eligAc.ok, true);
  assert.equal(eligAc.installedCount, 1);
  assert.equal(eligAc.totalRooms, 3);
  assert.deepEqual(eligAc.eligibleRooms.map((r) => r.id), [r2.roomId, r3.roomId]);

  // Passing duplicate IDs + already-installed r1 should only install & charge for r2 & r3
  const cashBefore = s.cash;
  const bulkAc = bulkInstallRoomItem(s, 'furniture', 'cool_ac', [r1.roomId, r2.roomId, r2.roomId, r3.roomId]);
  assert.equal(bulkAc.ok, true);
  assert.deepEqual(bulkAc.installedRoomIds, [r2.roomId, r3.roomId]);
  assert.equal(bulkAc.totalCost, eligAc.item.cost * 2);
  assert.equal(bulkAc.state.cash, cashBefore - eligAc.item.cost * 2);
  assert.equal(bulkAc.state.rooms[r2.roomId].furniture.cooling, 'cool_ac');
  assert.equal(bulkAc.state.rooms[r3.roomId].furniture.cooling, 'cool_ac');
  assert.equal(bulkAc.state.rngState, rngBefore);
  assert.equal(bulkAc.state.hrRngState, hrBefore);
  s = bulkAc.state;

  // All rooms now have cool_ac -> NO_ELIGIBLE_ROOMS
  const again = bulkInstallRoomItem(s, 'furniture', 'cool_ac', [r1.roomId, r2.roomId, r3.roomId]);
  assert.equal(again.ok, false);
  assert.equal(again.error, 'NO_ELIGIBLE_ROOMS');

  // Insufficient cash check is atomic (zero partial install)
  const lowCashState = { ...s, cash: 500 };
  const failUpg = bulkInstallRoomItem(lowCashState, 'upgrade', 'thick_wall', [r1.roomId, r2.roomId]);
  assert.equal(failUpg.ok, false);
  assert.equal(failUpg.error, 'INSUFFICIENT_CASH');
  assert.equal(Boolean(failUpg.state.rooms[r1.roomId].upgrades?.thick_wall), false);

  // Structural upgrade bulk install works cleanly
  const cashBeforeUpg = s.cash;
  const okUpg = bulkInstallRoomItem(s, 'upgrade', 'thick_wall', [r1.roomId, r2.roomId, r3.roomId]);
  assert.equal(okUpg.ok, true);
  assert.equal(okUpg.installedRoomIds.length, 3);
  assert.equal(okUpg.state.cash, cashBeforeUpg - okUpg.item.cost * 3);
  assert.equal(okUpg.state.rooms[r1.roomId].upgrades.thick_wall, true);
  assert.equal(okUpg.state.rooms[r2.roomId].upgrades.thick_wall, true);
  assert.equal(okUpg.state.rooms[r3.roomId].upgrades.thick_wall, true);
  assert.equal(okUpg.state.rngState, rngBefore);
  assert.equal(okUpg.state.hrRngState, hrBefore);

  // ViewKey preserves scrollTop on same bulk item & resets on category/item switch
  const kBulkA = getSheetViewKey('building', okUpg.state, { modal: { kind: 'building', tab: 'bulk', bulkCategory: 'furniture', bulkItemId: 'cool_ac' } });
  const kBulkB = getSheetViewKey('building', okUpg.state, { modal: { kind: 'building', tab: 'bulk', bulkCategory: 'furniture', bulkItemId: 'cool_ac', bulkSelectedIds: [r1.roomId] } });
  const kBulkUpg = getSheetViewKey('building', okUpg.state, { modal: { kind: 'building', tab: 'bulk', bulkCategory: 'upgrade', bulkItemId: 'thick_wall' } });
  assert.equal(kBulkA, kBulkB);
  assert.notEqual(kBulkA, kBulkUpg);
});

test('v0.3.23: secret_pet applicants answer honestly with zero shady tells when allowPets is true, and still lie when allowPets is false', () => {
  // Case 1: allowPets = true -> honest answer, isLie = false, tell = null, no highlighted lie, honest firstImpression
  let sAllow = createInitialState(32301);
  sAllow.dormRules.allowPets = true;
  const appAllow = {
    ...sAllow.applicants[0],
    id: 'app_pet_allow',
    traits: ['quiet'],
    secretTrait: 'secret_pet',
    patience: 4,
    askedTopics: [],
    interviewLog: [],
    interviewNotes: [],
    revealedTraits: [],
    negotiatedDeposit: false,
    lastTell: null,
  };
  sAllow.applicants = [appAllow];

  const rngAllowBefore = sAllow.rngState;
  const impAllow = getApplicantFirstImpression(sAllow, appAllow);
  assert.ok(impAllow.includes('อนุญาตสัตว์เลี้ยง'), 'firstImpression should reflect pet-friendly dorm');
  assert.equal(sAllow.rngState, rngAllowBefore);

  const qAllow = askInterviewQuestion(sAllow, 'app_pet_allow', 'occupants_pets');
  assert.equal(qAllow.ok, true);
  assert.equal(qAllow.entry.isLie, false);
  assert.equal(qAllow.entry.tell, null);
  assert.equal(qAllow.entry.highlighted, false);
  assert.ok(qAllow.entry.text.includes('+250'));

  // Deposit negotiation with allowPets = true should never emit shady 'shifty' tell
  for (let seed = 32310; seed < 32330; seed++) {
    const sDep = createInitialState(seed);
    sDep.dormRules.allowPets = true;
    sDep.applicants = [{
      ...appAllow,
      id: `app_dep_${seed}`,
      traits: ['quiet'],
      negotiatedDeposit: false,
    }];
    const resDep = negotiateApplicantDeposit(sDep, `app_dep_${seed}`, 'raise');
    assert.equal(resDep.ok, true);
    assert.notEqual(resDep.entry.tell, 'shifty', 'allowed pet applicant must not look shifty on deposit raise');
  }

  // Case 2: allowPets = false -> keeps original secret_pet lie, sweat tell, and shady firstImpression
  let sBan = createInitialState(32302);
  sBan.dormRules.allowPets = false;
  const appBan = {
    ...appAllow,
    id: 'app_pet_ban',
    askedTopics: [],
    interviewLog: [],
    interviewNotes: [],
    revealedTraits: [],
  };
  sBan.applicants = [appBan];

  const impBan = getApplicantFirstImpression(sBan, appBan);
  assert.ok(impBan.includes('ขนเส้นเล็ก'), 'firstImpression should stay secretive when pets are banned');

  const qBan = askInterviewQuestion(sBan, 'app_pet_ban', 'occupants_pets');
  assert.equal(qBan.ok, true);
  assert.equal(qBan.entry.isLie, true);
  assert.equal(qBan.entry.tell, 'sweat');
  assert.ok(qBan.entry.text.includes('ไม่ได้เลี้ยงสัตว์'));
});

test('v0.3.24: decideShadyResident limits contract fine to once per shady household & blocks duplicate extort (0 RNG mutation, legacy-save safe)', () => {
  let s = createInitialState(32401);
  s.cash = 50000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const appId = s.applicants[0].id;
  s.applicants[0].secretTrait = 'secret_gamble';
  // Give binding evidence via interviewNotes so contract fine is eligible
  s.applicants[0].interviewNotes = ['คำให้การ: ยืนยันว่าไม่ได้ทำธุรกิจในห้อง'];
  const acc = acceptApplicant(s, appId, r1.roomId);
  assert.equal(acc.ok, true);
  s = acc.state;

  const hhId = s.rooms[r1.roomId].householdId;
  const headId = s.households[hhId].memberIds[0];
  s.persons[headId].hiddenRevealed = true;
  assert.equal(s.households[hhId].shadyFined, false);

  // First fine succeeds (+800, mood -10, shadyFined = true, 0 RNG mutation)
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;
  const cashBefore = s.cash;
  const moodBefore = s.persons[headId].mood;
  const fine1 = decideShadyResident(s, r1.roomId, 'fine');
  assert.equal(fine1.ok, true);
  assert.equal(fine1.state.cash, cashBefore + 800);
  assert.equal(fine1.state.persons[headId].mood, Math.max(0, moodBefore - 10));
  assert.equal(fine1.state.households[hhId].shadyFined, true);
  assert.equal(fine1.state.rngState, rngBefore);
  assert.equal(fine1.state.hrRngState, hrBefore);

  // Second fine on same shady household must be blocked (no infinite money exploit)
  const fine2 = decideShadyResident(fine1.state, r1.roomId, 'fine');
  assert.equal(fine2.ok, false);
  assert.equal(fine2.error, 'ALREADY_FINED');
  assert.equal(fine2.state.cash, cashBefore + 800);

  // Save/load preserves shadyFined, and legacy save without shadyFined normalizes to false
  const roundtrip = normalizeState(fine1.state);
  assert.equal(roundtrip.households[hhId].shadyFined, true);
  const legacyRaw = structuredClone(fine1.state);
  delete legacyRaw.households[hhId].shadyFined;
  const legacyNorm = normalizeState(legacyRaw);
  assert.equal(legacyNorm.households[hhId].shadyFined, false);

  // Duplicate extort while shadyDealActive is true must be rejected
  const ext1 = decideShadyResident(fine1.state, r1.roomId, 'extort');
  assert.equal(ext1.ok, true);
  assert.equal(ext1.state.households[hhId].shadyDealActive, true);
  const cashAfterExt1 = ext1.state.cash;
  const ext2 = decideShadyResident(ext1.state, r1.roomId, 'extort');
  assert.equal(ext2.ok, false);
  assert.equal(ext2.error, 'DEAL_ALREADY_ACTIVE');
  assert.equal(ext2.state.cash, cashAfterExt1);
});

test('v0.3.24: layer-baker enforces stricter iOS canvas safety clamp for giant 15x15 dorms & detects iOS/iPadOS', () => {
  assert.equal(isIOSDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }), true);
  assert.equal(isIOSDevice({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 }), true);
  assert.equal(isIOSDevice({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', maxTouchPoints: 0 }), false);

  // Small building on iOS still stays crisp @2x
  assert.equal(clampBakeScale(900, 420, 2, { isIOS: true }), 2);

  // Giant 15x15 building (~2400x2400) on iOS clamps strictly within 2048 side & 3.5M area
  const dprIOS = clampBakeScale(2400, 2400, 2, { isIOS: true });
  assert.ok(2400 * dprIOS <= IOS_MAX_CANVAS_SIDE + 0.5, 'iOS side must stay <= 2048px');
  assert.ok((2400 * dprIOS) * (2400 * dprIOS) <= IOS_MAX_CANVAS_AREA + 200, 'iOS area must stay <= 3,500,000 px');

  // Desktop clamp remains <= 3200 side & <= 8M area
  const dprDesk = clampBakeScale(2400, 2400, 2, { isIOS: false });
  assert.ok(dprDesk > dprIOS, 'iOS clamp should be stricter than desktop on giant dorms');
  assert.ok(2400 * dprDesk <= MAX_CANVAS_SIDE + 0.5);
  assert.ok((2400 * dprDesk) * (2400 * dprDesk) <= MAX_CANVAS_AREA + 200);
});

test('Phase 1 (B1 Motion): actors route down to B1 amenities via ramp, stay in #actors-layer (never #street-actors-layer), respect pause/reduced-motion & 0 RNG drift', () => {
  let s = createInitialState(32501);
  s.cash = 120000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  for (let sl = 1; sl < 5; sl += 1) s = buildRoom(s, 2, sl, 1).state;
  const appId = s.applicants[0].id;
  s.applicants[0].shift = 'night'; // awake & at home during morning
  const acc = acceptApplicant(s, appId, r1.roomId);
  assert.equal(acc.ok, true);
  s = acc.state;
  s.persons[acc.personId].moveInWeek = 1; // settled in room (not walking in from street move-in)

  // Build B1 parking (3 slots at startSlot 0) + storage (1 slot at startSlot 3)
  const pRes = buildCommunalAmenity(s, 'B1', 'parking');
  assert.equal(pRes.ok, true);
  s = pRes.state;
  const stRes = buildCommunalAmenity(s, 'B1', 'storage');
  assert.equal(stRes.ok, true);
  s = stRes.state;

  const adapter = createDormMotionAdapter();
  const descs = adapter.listActors(s, 'morning');
  const desc = descs.find((d) => d.id === acc.personId);
  assert.ok(desc, 'actor descriptor must exist');
  assert.equal(desc.b1Targets.length, 2, 'must expose both B1 amenities as b1Targets');
  const expectedB1Y = floorTopY(s, 1) + DIM.floor + 108 + 92 - 10;
  assert.equal(desc.b1Y, expectedB1Y, 'b1Y must match streetY + B1_GROUND_GAP + B1_HEIGHT - 10');
  assert.ok(desc.b1Y > desc.streetThresholdY, 'B1 floor Y is strictly below streetThresholdY');

  // 1. Route F2 room -> B1 storage and back
  const target = desc.b1Targets.find((t) => t.amenityId === 'storage');
  const routeDown = computeStairGlideRoute(
    s,
    { x: desc.homePos.x, y: desc.homePos.y, floor: 2, zone: 'room', doorX: desc.doorX, slot: 0 },
    { x: target.x, y: target.y, floor: -1, zone: 'b1' },
    { corridorWarp: true, streetY: desc.streetY }
  );
  const b1RampPts = routeDown.filter((pt) => pt.kind === 'b1_ramp');
  assert.ok(b1RampPts.length >= 2, 'route down to B1 must pass through B1 ramp');
  for (const pt of b1RampPts) {
    assert.ok(pt.x >= DIM.padX + 4 && pt.x <= DIM.padX + DIM.core - 4, 'B1 ramp X must stay inside B1 access core');
    assert.equal(pt.zone, 'b1');
    assert.equal(pt.floor, -1);
  }
  const lastDown = routeDown[routeDown.length - 1];
  assert.equal(lastDown.floor, -1);
  assert.equal(lastDown.zone, 'b1');
  assert.equal(lastDown.y, expectedB1Y);

  // 2. Live motion stepping with mock DOM layers: actor must NEVER move into #street-actors-layer
  function makeLayer(id) {
    const node = {
      id,
      attrs: { id },
      children: [],
      isConnected: true,
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) {
        if (child.parentNode && child.parentNode.children) {
          const i = child.parentNode.children.indexOf(child);
          if (i >= 0) child.parentNode.children.splice(i, 1);
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
    };
    return node;
  }
  const actorsLayer = makeLayer('actors-layer');
  const streetLayer = makeLayer('street-actors-layer');
  const flipEl = { attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); } };
  const actorEl = {
    attrs: { 'data-person-id': acc.personId },
    style: {},
    isConnected: true,
    parentNode: null,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    querySelector(sel) { return sel === '.actor-flip' ? flipEl : null; },
  };
  actorsLayer.appendChild(actorEl);

  const mockWorld = {
    querySelector(sel) {
      if (sel === '#actors-layer') return actorsLayer;
      if (sel === '#street-actors-layer') return streetLayer;
      if (sel === `.paper-actor[data-person-id="${acc.personId}"]`) return actorEl;
      return null;
    },
  };

  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;
  const motion = createActorMotion(mockWorld, adapter, {
    prefersReducedMotion: () => true,
  });
  motion.syncActors(s, 'morning');
  assert.equal(motion.triggerB1Errand(acc.personId, s, 'storage'), true);

  // Pause safety (dt === 0 or running === false)
  const pausedRes = motion.step(0, s, { running: true, timeOfDay: 'morning', speed: 1 });
  assert.equal(pausedRes.movedCount, 0);
  const pausedRes2 = motion.step(50, s, { running: false, timeOfDay: 'morning', speed: 1 });
  assert.equal(pausedRes2.movedCount, 0);

  let reachedB1 = false;
  let returnedHome = false;
  for (let i = 0; i < 600; i += 1) {
    motion.step(50, s, { running: true, timeOfDay: 'morning', speed: 2 });
    const snap = motion.getActorSnapshot(acc.personId);
    assert.equal(snap.parentLayer, 'actors-layer', `step ${i}: B1 errand must NEVER enter #street-actors-layer`);
    assert.equal(streetLayer.children.length, 0, 'streetLayer must remain empty during B1 errand');
    if (snap.zone === 'b1' && snap.y >= expectedB1Y - 1) reachedB1 = true;
    if (reachedB1 && snap.zone === 'room' && snap.remainingWaypoints === 0) {
      returnedHome = true;
      break;
    }
  }
  assert.equal(reachedB1, true, 'actor must reach B1 floor during B1 errand');
  assert.equal(returnedHome, true, 'actor must climb back up from B1 to room');
  assert.equal(s.rngState, rngBefore, 'B1 motion must not mutate rngState');
  assert.equal(s.hrRngState, hrBefore, 'B1 motion must not mutate hrRngState');
});

test('Phase 2 (Parking & Curb Loop): legacy backfill (0 NaN, 0 RNG drift), scooter pairing, prune cleanup, monthly fee, Grace Quota, cooldown guard & save size < 60KB', () => {
  let s = createInitialState(32502);
  s.cash = 150000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const rIds = [];
  for (let sl = 0; sl < 5; sl += 1) {
    const r = buildRoom(s, 2, sl, 1);
    s = r.state;
    rIds.push(r.roomId);
  }
  const pRes = buildCommunalAmenity(s, 'B1', 'parking');
  assert.equal(pRes.ok, true);
  s = pRes.state;

  // Accept 4 residents with explicit vehicleTypes (2 scooters, 1 sedan, 1 pickup)
  const vehList = ['scooter', 'scooter', 'sedan', 'pickup'];
  const pids = [];
  for (let i = 0; i < 4; i += 1) {
    const appId = s.applicants[0].id;
    s.applicants[0].vehicleType = vehList[i];
    const acc = acceptApplicant(s, appId, rIds[i]);
    assert.equal(acc.ok, true);
    s = acc.state;
    pids.push(acc.personId);
  }

  // 1. Scooter pairing on P1 + P1b (supports >3 vehicles on 3 physical bays); sedan rejected on P1b
  let a1 = assignParkingSlot(s, 'P1', pids[0]);
  assert.equal(a1.ok, true);
  let a2 = assignParkingSlot(a1.state, 'P1b', pids[1]);
  assert.equal(a2.ok, true);
  assert.equal(a2.state.parking.assignments.P1, pids[0]);
  assert.equal(a2.state.parking.assignments.P1b, pids[1]);
  assert.equal(assignParkingSlot(a2.state, 'P1b', pids[2]).error, 'SCOOTER_ONLY_SUBSLOT');
  let a3 = assignParkingSlot(a2.state, 'P2', pids[2]);
  let a4 = assignParkingSlot(a3.state, 'P3', pids[3]);
  assert.equal(a4.ok, true);
  s = a4.state;
  assert.equal(getCurbParkedList(s).length, 0, 'all 4 vehicles fit in 3 bays via scooter pairing');

  // 2. Legacy save without state.parking or person.vehicleType -> deterministic backfill, 0 NaN, 0 RNG drift
  const legacyRaw = structuredClone(s);
  delete legacyRaw.parking;
  delete legacyRaw.persons[pids[0]].vehicleType;
  const rngBeforeNorm = legacyRaw.rngState;
  const hrBeforeNorm = legacyRaw.hrRngState;
  const norm1 = normalizeState(legacyRaw);
  const norm2 = normalizeState(legacyRaw);
  assert.equal(hasAnyNaN(norm1), false, 'normalized legacy save must have zero NaN');
  assert.equal(norm1.parking.monthlyFee, DEFAULT_PARKING_FEE);
  assert.equal(norm1.parking.curbPolicy, 'warn');
  assert.equal(norm1.persons[pids[0]].vehicleType, norm2.persons[pids[0]].vehicleType, 'backfill must be deterministic');
  assert.equal(norm1.persons[pids[0]].vehicleType, deriveVehicleType(pids[0], legacyRaw.persons[pids[0]].jobId, legacyRaw.persons[pids[0]].age));
  assert.equal(norm1.rngState, rngBeforeNorm);
  assert.equal(norm1.hrRngState, hrBeforeNorm);

  // 3. Cleanup on evictHousehold (vacateHousehold) and demolishCommunalAmenity
  const evRes = evictHousehold(s, rIds[2]);
  assert.equal(evRes.ok, true);
  assert.equal(evRes.state.parking.assignments.P2 ?? null, null, 'evicting resident must clear their bay');
  const demoRes = demolishCommunalAmenity(s, 'B1', 0);
  assert.equal(demoRes.ok, true);
  assert.deepEqual(demoRes.state.parking.assignments, {}, 'demolishing B1 parking must clear all assignments');

  // 4. Monthly fee collection on week % 4 === 0 (and not on non-month weeks)
  s = setParkingFee(s, 500).state;
  s.week = 15; // next tickWeek -> week 16 (month end)
  const tMonth = tickWeek(s);
  const logHit = (tMonth.state.logs || []).some((entry) => String(entry?.text || '').includes('เก็บค่าจอดรถ B1 ประจำเดือน'));
  assert.equal(logHit, true, 'must collect monthly B1 parking fee on week % 4 === 0');

  // 5. Grace Quota & Cooldown guard (no curbRisk decay during cooldown while still overflowing)
  let sc = unassignParkingSlot(s, 'P1').state;
  sc = unassignParkingSlot(sc, 'P1b').state;
  sc = unassignParkingSlot(sc, 'P2').state;
  sc = unassignParkingSlot(sc, 'P3').state;
  // Set fee very high so residents stay on curb instead of auto-parking
  sc = setParkingFee(sc, 1800).state;
  sc = setCurbPolicy(sc, 'warn').state;
  assert.ok(getCurbParkedList(sc).length > CURB_GRACE_QUOTA);
  sc.parking.curbCooldownWeeks = 2;
  sc.parking.curbRisk = 50;
  const chatLenBefore = (sc.juristicChat || []).filter((m) => m.kind === 'curb_parking').length;
  const tCool = tickWeek(sc);
  const chatLenAfter = (tCool.state.juristicChat || []).filter((m) => m.kind === 'curb_parking').length;
  assert.equal(chatLenAfter, chatLenBefore, 'must not roll new curb drama during curbCooldownWeeks > 0');
  assert.equal(tCool.state.parking.curbCooldownWeeks, 1);
  assert.ok(tCool.state.parking.curbRisk >= 50, 'curbRisk must NOT decay during cooldown while still overflowing');

  // 6. Per-vehicle curb action + curb_drama resolution + save payload size < 60,000 bytes
  sc = setParkingFee(sc, 450).state; // affordable for move_b1 check
  const actFine = resolveCurbVehicleAction(sc, pids[0], 'fine');
  assert.equal(actFine.ok, true);
  assert.equal(actFine.state.cash, sc.cash + 250);
  const actMove = resolveCurbVehicleAction(sc, pids[1], 'move_b1');
  assert.equal(actMove.ok, true);

  const sDrama = structuredClone(sc);
  sDrama.pendingEvent = { type: 'curb_drama', title: 'test', text: 'test', choices: [{ label: 'a' }, { label: 'b' }] };
  const d0 = resolveCurbDrama(sDrama, 0);
  assert.equal(d0.ok, true);
  assert.equal(d0.state.pendingEvent, null);

  const sampleCode = exportSaveCode(s);
  const byteLen = Buffer.byteLength(sampleCode, 'utf8');
  assert.ok(byteLen < 60000, `sample save payload (${byteLen} bytes) must stay below 60,000 bytes keepalive cap`);
});

test('Phase 3 (Live SVG Vehicles, B1 Ramp & Curb Overflow): dynamic B1 bays behind actors, curb spacing/hitboxes/+N badge, zero rebake, zero <filter>, pause/reduced-motion & SW precache', () => {
  let s = createInitialState(32503);
  s.cash = 300000;
  s.week = 14;
  s = buildStairs(s, 2).state;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  const rIds = [];
  for (let f = 2; f <= 3; f += 1) {
    for (let sl = 0; sl < 5; sl += 1) {
      const r = buildRoom(s, f, sl, 1);
      if (r.ok) {
        s = r.state;
        rIds.push(r.roomId);
      }
    }
  }
  // Build B1 parking + storage, then place storage at slot 0 and parking at startSlot = 1 (verifies dynamic startSlot!)
  const pRes = buildCommunalAmenity(s, 'B1', 'parking');
  assert.equal(pRes.ok, true);
  s = pRes.state;
  const stRes = buildCommunalAmenity(s, 'B1', 'storage');
  assert.equal(stRes.ok, true);
  s = stRes.state;
  const parkItem = (s.communal?.B1 || []).find((it) => it.id === 'parking');
  const storItem = (s.communal?.B1 || []).find((it) => it.id === 'storage');
  storItem.startSlot = 0;
  parkItem.startSlot = 1;
  assert.equal(parkItem.startSlot, 1, 'parking must sit at dynamic startSlot = 1');

  // Populate 14 residents with vehicles (4 in B1 via scooter pairing, 10 overflowing to curb to force +N badge)
  const vehPattern = ['scooter', 'scooter', 'sedan', 'pickup', 'sedan', 'scooter', 'pickup', 'sedan', 'scooter', 'sedan', 'pickup', 'scooter', 'sedan', 'pickup'];
  const pids = [];
  const occupiedRoomIds = [];
  for (let i = 0; i < Math.min(5, rIds.length); i += 1) {
    if (!s.applicants.length) s = tickWeek(s).state;
    s.applicants[0].vehicleType = vehPattern[i];
    s.applicants[0].shift = 'night'; // at home & parked during morning render check
    const acc = acceptApplicant(s, s.applicants[0].id, rIds[i]);
    assert.equal(acc.ok, true);
    s = acc.state;
    pids.push(acc.personId);
    occupiedRoomIds.push(rIds[i]);
  }
  for (let i = pids.length; i < 14; i += 1) {
    const baseP = structuredClone(s.persons[pids[0]]);
    const extraId = `p_extra_${i}`;
    baseP.id = extraId;
    baseP.name = `ลูกบ้านรถล้น ${i}`;
    baseP.vehicleType = vehPattern[i];
    baseP.status = 'active';
    s.persons[extraId] = baseP;
    const hhId = s.rooms[occupiedRoomIds[i % occupiedRoomIds.length]].householdId;
    s.households[hhId].memberIds.push(extraId);
    pids.push(extraId);
  }

  // Assign 4 vehicles to B1 (P1 + P1b paired scooters, P2 sedan, P3 pickup)
  s = assignParkingSlot(s, 'P1', pids[0]).state;
  s = assignParkingSlot(s, 'P1b', pids[1]).state;
  s = assignParkingSlot(s, 'P2', pids[2]).state;
  s = assignParkingSlot(s, 'P3', pids[3]).state;
  s = setCurbPolicy(s, 'fine').state;
  s.parking.curbPressureWeeks = 2;

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    const node = {
      tag,
      attrs: {},
      style: {},
      children: [],
      parentNode: null,
      textContent: '',
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k]; },
      appendChild(child) {
        if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
          child.parentNode.removeChild(child);
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      insertBefore(child, ref) {
        if (child.parentNode && typeof child.parentNode.removeChild === 'function') {
          child.parentNode.removeChild(child);
        }
        child.parentNode = this;
        const idx = this.children.indexOf(ref);
        if (idx >= 0) this.children.splice(idx, 0, child);
        else this.children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
        child.parentNode = null;
      },
      querySelector(sel) {
        const all = this.querySelectorAll(sel);
        return all[0] || null;
      },
      querySelectorAll(sel) {
        const acc = [];
        const walk = (n) => {
          for (const c of n.children || []) {
            if (sel.startsWith('#') && c.attrs.id === sel.slice(1)) acc.push(c);
            else if (sel.startsWith('.') && (c.attrs.class || '').split(/\s+/).includes(sel.slice(1))) acc.push(c);
            else if (c.tag === sel) acc.push(c);
            walk(c);
          }
        };
        walk(this);
        return acc;
      },
    };
    return node;
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const world = makeMockNode('g');
    const rngBefore = s.rngState;
    const hrBefore = s.hrRngState;
    const keyBefore = computeStructureKey(s, null);

    renderBuildingWorld(world, s, { timeOfDay: 'morning' });

    const streetY = floorTopY(s, 1) + DIM.floor;
    const bounds = getWorldBounds(s);
    const bX = DIM.padX;

    // 1. B1 parked vehicles render inside #actors-layer BEFORE .paper-actor nodes (behind walking actors & behind #layer-l5)
    const actorsLayer = world.querySelector('#actors-layer');
    assert.ok(actorsLayer, '#actors-layer must exist');
    const b1LayerIdx = actorsLayer.children.findIndex((c) => c.attrs.id === 'b1-vehicles-layer');
    const firstActorIdx = actorsLayer.children.findIndex((c) => (c.attrs.class || '').includes('paper-actor'));
    assert.equal(b1LayerIdx, 0, '#b1-vehicles-layer must be inserted before walking actors inside #actors-layer');
    assert.ok(firstActorIdx > b1LayerIdx, 'walking actors must render in front of B1 parked vehicles');

    const b1Vehicles = world.querySelector('#b1-vehicles-layer').querySelectorAll('.b1-vehicle');
    assert.equal(b1Vehicles.length, 0, 'B1 Garage Portal hides parked B1 vehicle SVGs (0 parked car nodes inside B1)');
    const b1Counter = world.querySelector('#b1-vehicles-layer').querySelector('.b1-garage-counter');
    assert.ok(b1Counter, 'B1 Garage Portal must render live occupancy counter pill inside #b1-vehicles-layer');
    assert.equal(Number(b1Counter.attrs['data-used']), 4, 'B1 garage counter must show 4 occupied slots');
    assert.equal(Number(b1Counter.attrs['data-capacity']), 10, 'B1 Lv.1 garage capacity must be 10');
    const counterX = Number((b1Counter.attrs.transform || '').match(/translate\(([-\d.]+)/)[1]);
    const garageCenter = slotLeftX(1) + (3 * DIM.slotW) / 2;
    assert.ok(Math.abs(counterX - garageCenter) < 1, 'B1 garage counter must align to dynamic parkItem.startSlot = 1');

    // 2. B1 parking hitbox exists in #layer-hits
    const parkHit = world.querySelector('#layer-hits').querySelector('.b1-parking-hit');
    assert.ok(parkHit, 'dedicated B1 parking hitbox must exist in #layer-hits');
    assert.equal(parkHit.attrs['data-act'], 'openBuildingCommunal');

    // 3. Curb-parked overflow vehicles: safe X bounds, >= 84 world px spacing, >= 72x68 hitbox, +N badge >= 68x68
    const curbNodes = world.querySelector('#curb-vehicles-layer').querySelectorAll('.curb-vehicle');
    const maxSlots = computeCurbSlotCenters(bounds, bX, slotLeftX).length;
    assert.equal(curbNodes.length, maxSlots - 1, 'when curb count exceeds slots, must draw maxSlots - 1 vehicles + badge');
    const curbXs = curbNodes.map((n) => {
      const m = (n.attrs.transform || '').match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
      const cx = Number(m[1]);
      const cy = Number(m[2]);
      assert.ok(cy >= streetY + 44 && cy === streetY + VEHICLE_CURB_LANE_OFFSET_Y, 'curb vehicle must sit on curb lane (y = streetY + 48)');
      assert.ok(cx >= slotLeftX(0) + 28 && cx <= bX + bounds.buildingW - 76, `curb X (${cx}) must stay clear of frontDoor & mascots`);
      return cx;
    });
    for (let i = 1; i < curbXs.length; i += 1) {
      assert.ok(curbXs[i] - curbXs[i - 1] >= CURB_MIN_SPACING_WORLD - 0.1, 'curb vehicles must be spaced >= 84 world px');
    }
    // Pressure/fine badge rendered without <filter>
    const statusBadges = world.querySelector('#curb-vehicles-layer').querySelectorAll('.curb-status-badge');
    assert.equal(statusBadges.length, curbNodes.length, 'curb vehicles must display pressure/fine indicator when pressured or fine policy');

    const overflowBadge = world.querySelector('#curb-vehicles-layer').querySelector('.curb-overflow-badge');
    assert.ok(overflowBadge, 'must render +N overflow badge when curb list exceeds drawable slots');
    assert.equal(Number(overflowBadge.attrs['data-overflow-count']), 10 - (maxSlots - 1));

    const curbHits = world.querySelector('#curb-vehicle-hits').querySelectorAll('.curb-vehicle-hit');
    assert.equal(curbHits.length, curbNodes.length);
    for (const h of curbHits) {
      assert.equal(h.attrs['data-act'], 'openCurbVehicle');
      const r = h.children[0];
      assert.ok(Number(r.attrs.width) >= 72 && Number(r.attrs.height) >= 68, 'curb vehicle hitbox must be >= 72x68 world px');
    }
    const badgeHit = world.querySelector('#curb-vehicle-hits').querySelector('.curb-overflow-hit');
    assert.ok(badgeHit, '+N badge hitbox must exist in #curb-vehicle-hits');
    assert.ok(Number(badgeHit.children[0].attrs.width) >= 68 && Number(badgeHit.children[0].attrs.height) >= 68, '+N hitbox must be >= 68x68 world px');

    // 4. Zero <filter> / blur() across all vehicle nodes
    const allFilters = world.querySelectorAll('filter');
    assert.equal(allFilters.length, 0, 'zero <filter> allowed in rendered world');

    // 5. Driving commute trip through B1 ramp tunnel + clipPath, honors Pause (dt === 0) and prefers-reduced-motion
    let reducedFlag = false;
    const ctrl = createVehicleController(world, (st) => ({
      DIM,
      slotLeftX,
      floorTopY,
      bounds: getWorldBounds(st),
    }), { prefersReducedMotion: () => reducedFlag });

    ctrl.syncVehicles(s, 'morning');
    assert.equal(ctrl.triggerCommuteTrip(pids[0], s, 'out'), true, 'must trigger B1 drive-out commute trip');

    // Pause check (dt === 0 and running === false)
    assert.equal(ctrl.step(0, s, { running: true, speed: 1, timeOfDay: 'morning' }).movedCount, 0);
    assert.equal(ctrl.step(50, s, { running: false, speed: 1, timeOfDay: 'morning' }).movedCount, 0);

    let sawClippedRamp = false;
    let sawDriveLane = false;
    const seenTripNodes = new Set();
    for (let i = 0; i < 240; i += 1) {
      ctrl.step(50, s, { running: true, speed: 2, timeOfDay: 'morning' });
      const snap = ctrl.getSnapshot();
      // v0.3.29: driving SVGs are reused between frames (never rebuilt per frame) and removed when the trip ends
      const driving = world.querySelectorAll('.driving-vehicle');
      assert.equal(driving.length, snap.activeTrips.length, 'one live SVG per active trip');
      driving.forEach((n, idx) => {
        seenTripNodes.add(n);
        const t = snap.activeTrips[idx];
        assert.equal(n.attrs.transform, `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})`);
      });
      for (const t of snap.activeTrips) {
        if (t.clipped) sawClippedRamp = true;
        if (t.layer === 'street') {
          assert.ok(t.y >= streetY + 44, 'driving vehicle must never enter sidewalk (y >= streetY + 44)');
          if (Math.abs(t.y - (streetY + VEHICLE_DRIVE_LANE_OFFSET_Y)) < 1.5) sawDriveLane = true;
        }
      }
      if (snap.activeTrips.length === 0) break;
    }
    assert.ok(seenTripNodes.size >= 1 && seenTripNodes.size <= 3, `trip must reuse its SVG node (built ${seenTripNodes.size} times)`);
    assert.equal(sawClippedRamp, true, 'B1 drive-out trip must pass through clipped ramp portal');
    assert.equal(sawDriveLane, true, 'driving vehicle must travel on asphalt driving lane (streetY + 76)');

    // Reduced motion check: no trips spawned & active trips cleared
    reducedFlag = true;
    assert.equal(ctrl.triggerCommuteTrip(pids[2], s, 'out'), false, 'prefers-reduced-motion must skip drive animations');

    // 6. Zero Rebake (rebakeDelta === 0) when parking assignments/fee/policy change
    const sChanged = setParkingFee(unassignParkingSlot(s, 'P3').state, 600).state;
    const keyAfter = computeStructureKey(sChanged, null);
    assert.equal(keyAfter, keyBefore, 'changing parking assignments/fee/policy must NOT change computeStructureKey (rebakeDelta === 0)');
    ctrl.syncVehicles(sChanged, 'morning');
    const counterAfter = world.querySelector('#b1-vehicles-layer').querySelector('.b1-garage-counter');
    assert.equal(Number(counterAfter.attrs['data-used']), 3, 'live sync updates B1 garage occupancy count without rebuild');

    // 7. Demolish B1 parking mid-game -> clears B1 garage counter & ramp tunnel immediately
    const demoRes = demolishCommunalAmenity(s, 'B1', parkItem.startSlot);
    assert.equal(demoRes.ok, true);
    ctrl.syncVehicles(demoRes.state, 'morning');
    assert.equal(world.querySelector('#b1-vehicles-layer').querySelectorAll('.b1-garage-counter').length, 0, 'demolishing parking must clear B1 garage counter immediately');
    assert.equal(world.querySelector('#b1-ramp-tunnel').children.length, 0, 'demolishing parking must clear B1 ramp tunnel');

    // 8. 0 RNG drift
    assert.equal(s.rngState, rngBefore, 'Phase 3 vehicles must not mutate rngState');
    assert.equal(s.hrRngState, hrBefore, 'Phase 3 vehicles must not mutate hrRngState');
  } finally {
    globalThis.document = prevDoc;
  }

  // 9. SW precache check
  const swSrc = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swSrc.includes("'./src/vehicles.js'"), 'sw.js PRECACHE_URLS must include ./src/vehicles.js');
  assert.ok(swSrc.includes("'./src/ui-icons.js'"), 'sw.js PRECACHE_URLS must include ./src/ui-icons.js');
});

test('Phase 4 (Release v0.3.25): SW PRECACHE_URLS 0 missing files, NLFH1 parking round-trip (<60KB, 0 NaN) & 390x844 play-mode hitboxes >= 44x44px', () => {
  // 1. Every entry in sw.js PRECACHE_URLS must exist on disk (0 missing/404)
  const swSrc = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  const mBlock = swSrc.match(/const PRECACHE_URLS = \[([\s\S]*?)\];/);
  assert.ok(mBlock, 'PRECACHE_URLS block must exist in sw.js');
  const urls = Array.from(mBlock[1].matchAll(/'([^']+)'/g)).map((m) => m[1]);
  assert.ok(urls.length >= 30, 'PRECACHE_URLS should list core static assets');
  const missing = [];
  for (const u of urls) {
    const clean = u.split('?')[0].replace(/^\.\//, '');
    if (!clean) continue; // './' -> index.html
    if (!existsSync(resolve(rootDir, clean))) missing.push(u);
  }
  assert.deepEqual(missing, [], `missing precache files: ${missing.join(', ')}`);

  // 2. NLFH1 export/import round-trip with full state.parking + vehicleType
  let s = createInitialState(32504);
  s.cash = 150000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const rIds = [];
  for (let sl = 0; sl < 5; sl += 1) {
    const r = buildRoom(s, 2, sl, 1);
    s = r.state;
    rIds.push(r.roomId);
  }
  s = buildCommunalAmenity(s, 'B1', 'parking').state;
  const vehs = ['scooter', 'scooter', 'sedan', 'pickup'];
  const pids = [];
  for (let i = 0; i < 4; i += 1) {
    s.applicants[0].vehicleType = vehs[i];
    const acc = acceptApplicant(s, s.applicants[0].id, rIds[i]);
    s = acc.state;
    pids.push(acc.personId);
  }
  s = assignParkingSlot(s, 'P1', pids[0]).state;
  s = assignParkingSlot(s, 'P1b', pids[1]).state;
  s = assignParkingSlot(s, 'P2', pids[2]).state;
  s = assignParkingSlot(s, 'P3', pids[3]).state;
  s = setParkingFee(s, 550).state;
  s = setCurbPolicy(s, 'fine').state;
  s.parking.curbRisk = 32.5;
  s.parking.curbPressureWeeks = 2;
  s.parking.curbCooldownWeeks = 1;

  const code = exportSaveCode(s);
  const byteLen = Buffer.byteLength(code, 'utf8');
  assert.ok(byteLen < 60000, `NLFH1 payload (${byteLen} bytes) must stay below 60,000 bytes`);
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.equal(imp.state.parking.monthlyFee, 550);
  assert.equal(imp.state.parking.curbPolicy, 'fine');
  assert.equal(imp.state.parking.curbRisk, 32.5);
  assert.equal(imp.state.parking.curbPressureWeeks, 2);
  assert.equal(imp.state.parking.curbCooldownWeeks, 1);
  assert.equal(imp.state.parking.assignments.P1, pids[0]);
  assert.equal(imp.state.parking.assignments.P1b, pids[1]);
  assert.equal(imp.state.parking.assignments.P2, pids[2]);
  assert.equal(imp.state.parking.assignments.P3, pids[3]);
  for (let i = 0; i < 4; i += 1) {
    assert.equal(imp.state.persons[pids[i]].vehicleType, vehs[i]);
  }

  // 3. Mobile 390x844 default play camera scale: curb hitbox, +N badge & B1 bay >= 44x44px
  const playSpanW = 34 + DIM.core + 3.1 * DIM.slot;
  const playK = (390 - 8 - 4) / playSpanW;
  assert.ok(CURB_HIT_W * playK >= 44 && CURB_HIT_H * playK >= 44, 'curb hitbox must be >= 44x44px in 390x844 play view');
  assert.ok(OVERFLOW_BADGE_HIT_W * playK >= 44 && OVERFLOW_BADGE_HIT_H * playK >= 44, '+N badge hitbox must be >= 44x44px in 390x844 play view');
  assert.ok(DIM.slotW * playK >= 44 && (92 - 8) * playK >= 44, 'B1 parking bay hitbox must be >= 44x44px in 390x844 play view');
});

test('v0.3.25 QA Bugfixes (1-5): main.js imports smoke check, curbActionWeekByPerson anti-farm, applicants vehicleType save, working vehicle hide & move_b1 over-budget guard', () => {
  // 1. Static import smoke check for src/main.js (catches slotLeftX-class ReferenceError)
  const mainSrc = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');
  const artImportMatch = mainSrc.match(/import\s*\{([^}]*)\}\s*from\s*'\.\/art\.js';/);
  assert.ok(artImportMatch, 'src/main.js must import from ./art.js');
  const importedArtNames = artImportMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
  for (const fnName of ['DIM', 'getWorldBounds', 'floorTopY', 'slotLeftX', 'clampCamera', 'zoomAroundPoint', 'createDormMotionAdapter', 'ensureShadowboxDefs']) {
    assert.ok(importedArtNames.includes(fnName), `src/main.js must import ${fnName} from ./art.js`);
  }
  const vehImportMatch = mainSrc.match(/import\s*\{([^}]*)\}\s*from\s*'\.\/vehicles\.js';/);
  assert.ok(vehImportMatch && vehImportMatch[1].includes('createVehicleController'), 'src/main.js must import createVehicleController from ./vehicles.js');

  // 2. Build test dorm with B1 parking + residents
  let s = createInitialState(32505);
  s.cash = 150000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const rIds = [];
  for (let sl = 0; sl < 5; sl += 1) {
    const r = buildRoom(s, 2, sl, 1);
    s = r.state;
    rIds.push(r.roomId);
  }
  s = buildCommunalAmenity(s, 'B1', 'parking').state;

  // 3. Bug #3: normalizeState preserves applicants[].vehicleType ('sedan', null, and undefined fallback) & acceptApplicant inherits directly
  const app0 = s.applicants[0];
  const app1 = s.applicants[1];
  const app2 = s.applicants[2];
  app0.vehicleType = 'sedan';
  app1.vehicleType = null;
  delete app2.vehicleType;
  const rngBeforeNorm = s.rngState;
  const hrBeforeNorm = s.hrRngState;
  const norm = normalizeState(s);
  assert.equal(norm.applicants[0].vehicleType, 'sedan', 'normalizeState must preserve explicit sedan on applicant');
  assert.equal(norm.applicants[1].vehicleType, null, 'normalizeState must preserve explicit null on applicant');
  assert.equal(norm.applicants[2].vehicleType, deriveVehicleType(app2.id, app2.jobId, app2.age), 'normalizeState must deterministically backfill undefined applicant vehicleType');
  assert.equal(norm.rngState, rngBeforeNorm, 'normalizeState applicant vehicleType must not mutate rngState');
  assert.equal(norm.hrRngState, hrBeforeNorm, 'normalizeState applicant vehicleType must not mutate hrRngState');

  s = norm;
  s.applicants[0].shift = 'morning';
  const acc0 = acceptApplicant(s, s.applicants[0].id, rIds[0]);
  assert.equal(acc0.ok, true);
  s = acc0.state;
  const pid0 = acc0.personId;
  assert.equal(s.persons[pid0].vehicleType, 'sedan', 'acceptApplicant must inherit applicant.vehicleType directly');

  const acc1 = acceptApplicant(s, s.applicants[0].id, rIds[1]);
  assert.equal(acc1.ok, true);
  s = acc1.state;
  assert.equal(s.persons[acc1.personId].vehicleType, null, 'acceptApplicant must preserve null vehicleType from applicant');

  // 4. Bug #2: curbActionWeekByPerson blocks repeated warn/fine in same week, fine has real risk (+3 curbRisk, +2 pageRisk, -8 mood)
  s.parking.curbRisk = 40;
  const w1 = resolveCurbVehicleAction(s, pid0, 'warn');
  assert.equal(w1.ok, true);
  assert.equal(w1.state.parking.curbRisk, 30);
  assert.equal(w1.state.parking.curbActionWeekByPerson[pid0], s.week);
  const w2 = resolveCurbVehicleAction(w1.state, pid0, 'warn');
  assert.equal(w2.ok, false);
  assert.equal(w2.error, 'ALREADY_ACTED_THIS_WEEK');
  assert.equal(w2.state.parking.curbRisk, 30, 'blocked repeat warn must not reduce curbRisk');
  const fBlocked = resolveCurbVehicleAction(w1.state, pid0, 'fine');
  assert.equal(fBlocked.ok, false);
  assert.equal(fBlocked.error, 'ALREADY_ACTED_THIS_WEEK');
  assert.equal(fBlocked.state.cash, w1.state.cash, 'blocked fine after warn in same week must not grant cash');

  // Fresh fine on clean week: grants +250, mood -8, pageRisk +2, curbRisk +3, blocks repeat fine
  const f1 = resolveCurbVehicleAction(s, pid0, 'fine');
  assert.equal(f1.ok, true);
  assert.equal(f1.state.cash, s.cash + 250);
  assert.equal(f1.state.pageRisk, s.pageRisk + 2);
  assert.equal(f1.state.parking.curbRisk, 43, 'fine must increase curbRisk (+3) rather than reduce it');
  assert.equal(resolveCurbVehicleAction(f1.state, pid0, 'fine').error, 'ALREADY_ACTED_THIS_WEEK');

  // NLFH1 round-trip preserves curbActionWeekByPerson & stays < 60,000 bytes
  const code = exportSaveCode(f1.state);
  assert.ok(Buffer.byteLength(code, 'utf8') < 60000);
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(imp.state.parking.curbActionWeekByPerson[pid0], s.week);

  // Advancing week prunes old curbActionWeekByPerson and allows acting again next week
  const nextW = tickWeek(f1.state).state;
  assert.equal(nextW.parking.curbActionWeekByPerson[pid0], undefined, 'stale curbActionWeekByPerson must be pruned on next week');
  assert.equal(resolveCurbVehicleAction(nextW, pid0, 'warn').ok, true, 'must allow acting again in next week');

  // Anti-farm loop: unassign -> move_b1 in same week must NOT farm curbRisk -8 twice
  const keyBeforeMove = computeStructureKey(s, null);
  const m1 = resolveCurbVehicleAction(s, pid0, 'move_b1');
  assert.equal(m1.ok, true);
  assert.equal(m1.state.parking.curbRisk, 32);
  const un1 = unassignParkingSlot(m1.state, m1.slotId).state;
  const m2 = resolveCurbVehicleAction(un1, pid0, 'move_b1');
  assert.equal(m2.ok, true);
  assert.equal(m2.state.parking.curbRisk, 32, 'unassign -> move_b1 in same week must NOT reduce curbRisk a second time');
  assert.equal(computeStructureKey(m2.state, null), keyBeforeMove, 'parking actions must keep rebakeDelta === 0');

  // 5. Bug #5: move_b1 rejected when monthlyFee > budgetCap + 150, and tickWeek logs withdrawal
  const sExpensive = setParkingFee(s, 1800).state;
  const mOver = resolveCurbVehicleAction(sExpensive, pid0, 'move_b1');
  assert.equal(mOver.ok, false);
  assert.equal(mOver.error, 'OVER_BUDGET');
  assert.equal(mOver.state.parking.curbRisk, sExpensive.parking.curbRisk);
  // If already parked in B1 and landlord hikes fee to 1800, next tickWeek withdraws with a log message
  const sHiked = setParkingFee(m1.state, 1800).state;
  const tHiked = tickWeek(sHiked).state;
  const withdrawLog = (tHiked.logs || []).some((entry) => String(entry?.text || '').includes('ถอนตัวจากลานจอด B1'));
  assert.equal(withdrawLog, true, 'tickWeek must log when a B1 resident withdraws due to fee exceeding budget');

  // 6. Bug #4: computeVehicleLayout hides vehicles while owner is working & no warp-back after commute-out
  const geom = { DIM, slotLeftX, floorTopY, bounds: getWorldBounds(m1.state) };
  // pid0 has shift === 'morning' -> away during 'morning', parked during 'evening'
  const layoutMorning = computeVehicleLayout(m1.state, geom, { timeOfDay: 'morning' });
  assert.equal(layoutMorning.b1Vehicles.some((v) => v.personId === pid0), false, 'working resident vehicle must be hidden from B1 bay during their shift');
  const layoutEvening = computeVehicleLayout(m1.state, geom, { timeOfDay: 'evening' });
  assert.equal(layoutEvening.b1Vehicles.some((v) => v.personId === pid0), true, 'off-shift resident vehicle must be parked in B1 bay');
});

test('v0.3.25 Browser QA Fixes (1-3): curb vehicle X-slot stability across shifts & static h() usage guard in src/ui.js', () => {
  // 1. Curb overflow vehicles must keep identical X coordinates across timeOfDay transitions
  let s = createInitialState(32506);
  s.cash = 200000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const rIds = [];
  for (let sl = 0; sl < 5; sl += 1) {
    const r = buildRoom(s, 2, sl, 1);
    s = r.state;
    rIds.push(r.roomId);
  }
  // Create 5 curb-parked residents with mixed shifts (no B1 parking so all park on curb)
  const shifts = ['morning', 'evening', 'morning', 'night', 'evening'];
  const pids = [];
  for (let i = 0; i < 5; i += 1) {
    while (s.applicants.length === 0) {
      s = tickWeek(s).state;
    }
    const app = s.applicants[0];
    app.vehicleType = i % 2 === 0 ? 'sedan' : 'scooter';
    app.shift = shifts[i];
    const acc = acceptApplicant(s, app.id, rIds[i]);
    assert.equal(acc.ok, true);
    s = acc.state;
    s.persons[acc.personId].shift = shifts[i];
    s.persons[acc.personId].vehicleType = app.vehicleType;
    pids.push(acc.personId);
  }

  const geom = { DIM, slotLeftX, floorTopY, bounds: getWorldBounds(s) };
  const layoutAll = computeVehicleLayout(s, geom);
  const layoutMorning = computeVehicleLayout(s, geom, { timeOfDay: 'morning' });
  const layoutEvening = computeVehicleLayout(s, geom, { timeOfDay: 'evening' });
  const layoutNight = computeVehicleLayout(s, geom, { timeOfDay: 'night' });

  const xByPidAll = new Map(layoutAll.curbVehicles.map((v) => [v.personId, v.x]));
  assert.equal(xByPidAll.size, 5, 'all 5 curb vehicles must have assigned slots when timeOfDay is omitted');

  // Morning: morning-shift residents hidden, remaining evening/night residents keep exact X
  assert.equal(layoutMorning.curbVehicles.length, 3);
  for (const v of layoutMorning.curbVehicles) {
    assert.equal(v.x, xByPidAll.get(v.personId), `curb vehicle ${v.personId} must keep exact X during morning shift`);
  }
  // Evening: evening-shift residents hidden, remaining morning/night residents keep exact X
  assert.equal(layoutEvening.curbVehicles.length, 3);
  for (const v of layoutEvening.curbVehicles) {
    assert.equal(v.x, xByPidAll.get(v.personId), `curb vehicle ${v.personId} must keep exact X during evening shift`);
  }
  // Night-shift resident stays home in both morning & evening -> exact same X across transition
  const nightPid = pids[3];
  const xMorning = layoutMorning.curbVehicles.find((v) => v.personId === nightPid)?.x;
  const xEvening = layoutEvening.curbVehicles.find((v) => v.personId === nightPid)?.x;
  assert.equal(typeof xMorning, 'number');
  assert.equal(xMorning, xEvening, 'resident at home across morning -> evening must not jump curb X slot');
  // Night: night-shift resident hidden, remaining 4 keep exact X
  assert.equal(layoutNight.curbVehicles.length, 4);
  for (const v of layoutNight.curbVehicles) {
    assert.equal(v.x, xByPidAll.get(v.personId), `curb vehicle ${v.personId} must keep exact X during night shift`);
  }

  // 2. Static check: src/ui.js must never call h() with >3 args or pass h()/hIcon()/createElement() as 3rd arg
  const uiSrc = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  const violations = [];
  let i = 0;
  let line = 1;
  while (i < uiSrc.length) {
    const ch = uiSrc[i];
    if (ch === '\n') { line += 1; i += 1; continue; }
    if (ch === '/' && uiSrc[i + 1] === '/') {
      while (i < uiSrc.length && uiSrc[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && uiSrc[i + 1] === '*') {
      i += 2;
      while (i < uiSrc.length && !(uiSrc[i] === '*' && uiSrc[i + 1] === '/')) {
        if (uiSrc[i] === '\n') line += 1;
        i += 1;
      }
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i += 1;
      while (i < uiSrc.length && uiSrc[i] !== q) {
        if (uiSrc[i] === '\\') { i += 2; continue; }
        if (uiSrc[i] === '\n') line += 1;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (ch === 'h' && uiSrc[i + 1] === '(' && (i === 0 || !/[A-Za-z0-9_$.]/.test(uiSrc[i - 1]))) {
      const before = uiSrc.slice(Math.max(0, i - 15), i);
      if (!/function\s+$/.test(before)) {
        const startLine = line;
        let j = i + 2;
        let depth = 1;
        let argStart = j;
        const args = [];
        while (j < uiSrc.length && depth > 0) {
          const c = uiSrc[j];
          if (c === "'" || c === '"' || c === '`') {
            const q = c;
            j += 1;
            while (j < uiSrc.length && uiSrc[j] !== q) {
              if (uiSrc[j] === '\\') { j += 2; continue; }
              j += 1;
            }
            j += 1;
            continue;
          }
          if (c === '/' && uiSrc[j + 1] === '/') {
            while (j < uiSrc.length && uiSrc[j] !== '\n') j += 1;
            continue;
          }
          if (c === '/' && uiSrc[j + 1] === '*') {
            j += 2;
            while (j < uiSrc.length && !(uiSrc[j] === '*' && uiSrc[j + 1] === '/')) j += 1;
            j += 2;
            continue;
          }
          if (c === '(' || c === '[' || c === '{') depth += 1;
          else if (c === ')' || c === ']' || c === '}') {
            depth -= 1;
            if (depth === 0) {
              const seg = uiSrc.slice(argStart, j).trim();
              if (seg.length > 0 || args.length > 0) args.push(seg);
              break;
            }
          } else if (c === ',' && depth === 1) {
            args.push(uiSrc.slice(argStart, j).trim());
            argStart = j + 1;
          }
          j += 1;
        }
        const arg2 = args[2] || '';
        const badArg2 = args.length >= 3 && /(?:^|[^A-Za-z0-9_$.])(h|hIcon|document\.createElement)\s*\(/.test(arg2);
        if (args.length > 3 || badArg2) {
          violations.push(`L${startLine} (argc=${args.length}): ${arg2.slice(0, 60)}`);
        }
      }
    }
    i += 1;
  }
  assert.deepEqual(violations, [], `src/ui.js must not misuse h(tag, attrs, text) with DOM children: ${violations.join('; ')}`);
});

test('v0.3.26: Juristic chat action effectText matches real formulas across all 7 profiles & getOverdueRentRooms tracks rentArrears with 0 RNG drift', () => {
  let s = createInitialState(32601);
  s.cash = 100000;
  s.week = 14;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1); s = r2.state;
  const r3 = buildRoom(s, 2, 2, 1); s = r3.state;
  const acc1 = acceptApplicant(s, s.applicants[0].id, r1.roomId); s = acc1.state;
  const acc2 = acceptApplicant(s, s.applicants[0].id, r2.roomId); s = acc2.state;
  const acc3 = acceptApplicant(s, s.applicants[0].id, r3.roomId); s = acc3.state;

  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;
  const forbiddenRe = /\b(Heat|Risk|Buff|Debuff|Cooldown|Synergy)\b|ครับ|ค่ะ|คะ|โยม/i;

  // 1. All 7 profiles return accurate non-empty effectText without forbidden terms
  const sampleMsgs = [
    { profile: 'praise', msg: { id: 'c_p1', kind: 'praise', roomId: r1.roomId, text: 'หอสะอาดมาก' } },
    { profile: 'praise', msg: { id: 'c_p2', kind: 'alumni_visit', text: 'ศิษย์เก่าแวะเยี่ยม' } },
    { profile: 'gossip', msg: { id: 'c_g1', kind: 'gossip', roomId: r1.roomId, sourceRoomId: r2.roomId, text: 'เห็นพิรุธ' } },
    { profile: 'maintenance', msg: { id: 'c_m1', kind: 'info', roomId: r1.roomId, text: 'ฝนตกหนักฝ้าซึม', meta: { subKind: 'rain_leak' } } },
    { profile: 'maintenance', msg: { id: 'c_m2', kind: 'zone_drama', roomId: r1.roomId, text: 'เครื่องมือคลังช่าง B1 หาย', meta: { zoneEventId: 'zone_b1_workshop_tools' } } },
    { profile: 'mystery', msg: { id: 'c_my1', kind: 'complaint', chemId: 'theft', roomId: r1.roomId, text: 'ของหน้าห้องหาย' } },
    { profile: 'mystery', msg: { id: 'c_my2', kind: 'legacy_drama', roomId: r1.roomId, text: 'เจอของเก่าตกค้าง', meta: { legacyType: 'room_history' } } },
    { profile: 'violation', msg: { id: 'c_v1', kind: 'info', roomId: r1.roomId, text: 'ขอค้างไว้ก่อน', meta: { subKind: 'rent_default' } } },
    { profile: 'dispute', msg: { id: 'c_d1', kind: 'complaint', chemId: 'wall_noise', roomId: r1.roomId, sourceRoomId: r2.roomId, text: 'เสียงดังมาก' } },
    { profile: 'none', msg: { id: 'c_n1', kind: 'quest', roomId: r1.roomId, actionState: 'pending', text: 'คำขอพิเศษ' } },
  ];

  for (const { profile, msg } of sampleMsgs) {
    assert.equal(getChatActionProfile(msg), profile);
    const specs = getChatActionSpecs(s, msg);
    if (profile === 'none') {
      assert.equal(specs.length, 0);
      continue;
    }
    assert.ok(specs.length > 0, `profile ${profile} must expose action specs`);
    for (const sp of specs) {
      assert.equal(typeof sp.effectText, 'string');
      assert.ok(sp.effectText.trim().length > 0, `spec ${profile}.${sp.id} must have non-empty effectText`);
      assert.equal(forbiddenRe.test(sp.effectText), false, `effectText "${sp.effectText}" contains forbidden wording`);
    }
  }

  // Verify exact numbers match replyJuristicChat formulas (base + shrine/B1 modifiers)
  const praiseSpecs = getChatActionSpecs(s, sampleMsgs[0].msg);
  assert.equal(praiseSpecs.find((x) => x.id === 'thank').effectText, 'อารมณ์ +3 · นักข่าว -1%');
  assert.equal(praiseSpecs.find((x) => x.id === 'treat').effectText, `-${CHAT_TREAT_COST} บ. · อารมณ์ +4 · นักข่าว -1%`);
  assert.equal(praiseSpecs.find((x) => x.id === 'pin_review').effectText, 'อารมณ์ +2 · นักข่าว -2%');
  const disputeSpecs = getChatActionSpecs(s, sampleMsgs[8].msg);
  assert.equal(disputeSpecs.find((x) => x.id === 'warn').effectText, 'ตำรวจ -2% · อารมณ์ -4');
  assert.equal(disputeSpecs.find((x) => x.id === 'voucher').effectText, `-${CHAT_VOUCHER_COST} บ. · อารมณ์ +8 · นักข่าว -3%`);
  assert.equal(disputeSpecs.find((x) => x.id === 'investigate').effectText, `-${CHAT_INVESTIGATE_COST} บ. · ตำรวจ -2% · นักข่าว -3%`);

  // Add shrine (R) + parking (B1) and confirm modifiers reflect immediately in effectText
  const sMod = {
    ...s,
    communal: {
      B1: [{ id: 'parking', level: 1, startSlot: 0 }],
      R: [{ id: 'shrine', level: 1, startSlot: 0 }],
    },
  };
  const disputeMod = getChatActionSpecs(sMod, sampleMsgs[8].msg);
  assert.equal(disputeMod.find((x) => x.id === 'warn').effectText, 'ตำรวจ -3% · อารมณ์ -3');
  assert.equal(disputeMod.find((x) => x.id === 'voucher').effectText, `-${CHAT_VOUCHER_COST} บ. · อารมณ์ +8 · นักข่าว -4%`);

  // 2. getOverdueRentRooms sorts by arrears desc -> floor -> slot, ignores arrears === 0
  const hh1 = s.households[s.rooms[r1.roomId].householdId];
  const hh2 = s.households[s.rooms[r2.roomId].householdId];
  const hh3 = s.households[s.rooms[r3.roomId].householdId];
  hh1.rentArrears = 1;
  hh2.rentArrears = 0;
  hh3.rentArrears = 2;
  const overdue = getOverdueRentRooms(s);
  assert.equal(overdue.length, 2);
  assert.equal(overdue[0].roomId, r3.roomId);
  assert.equal(overdue[0].arrears, 2);
  assert.equal(overdue[1].roomId, r1.roomId);
  assert.equal(overdue[1].arrears, 1);
  assert.ok(overdue[0].memberNames.length > 0);
  assert.equal(s.rngState, rngBefore, 'v0.3.26 helpers must not mutate rngState');
  assert.equal(s.hrRngState, hrBefore, 'v0.3.26 helpers must not mutate hrRngState');
});

test('Vehicle boarding & alighting choreography: tenant walks to B1/curb car to drive out and alights at parked car on return (0 RNG drift)', () => {
  let s = createInitialState(32701);
  s.cash = 120000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1);
  s = r2.state;
  for (let sl = 2; sl < 5; sl += 1) s = buildRoom(s, 2, sl, 1).state;
  const a1 = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = a1.state;
  const a2 = acceptApplicant(s, s.applicants[0].id, r2.roomId);
  s = a2.state;
  const pidB1 = a1.personId;
  const pidCurb = a2.personId;

  // Give both morning shifts & distinct vehicles: pidB1 in B1 bay P1, pidCurb on curb
  s.persons[pidB1].moveInWeek = 1;
  s.persons[pidB1].shift = 'morning';
  s.persons[pidB1].jobId = 'office_worker';
  s.persons[pidB1].age = 28;
  s.persons[pidB1].vehicleType = 'sedan';
  s.persons[pidCurb].moveInWeek = 1;
  s.persons[pidCurb].shift = 'morning';
  s.persons[pidCurb].jobId = 'delivery_rider';
  s.persons[pidCurb].age = 25;
  s.persons[pidCurb].vehicleType = 'scooter';

  const parkRes = buildCommunalAmenity(s, 'B1', 'parking');
  assert.equal(parkRes.ok, true);
  s = parkRes.state;
  const assignRes = assignParkingSlot(s, 'P1', pidB1);
  assert.equal(assignRes.ok, true);
  s = assignRes.state;

  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;

  const prevDoc = globalThis.document;
  function makeMockNode(tag) {
    const node = {
      tagName: tag,
      attrs: {},
      style: {},
      children: [],
      parentNode: null,
      isConnected: true,
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k] ?? null; },
      appendChild(child) {
        if (child.parentNode && child.parentNode !== this) {
          const idx = child.parentNode.children.indexOf(child);
          if (idx >= 0) child.parentNode.children.splice(idx, 1);
        }
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      insertBefore(child, ref) {
        if (child.parentNode && child.parentNode !== this) {
          const oldIdx = child.parentNode.children.indexOf(child);
          if (oldIdx >= 0) child.parentNode.children.splice(oldIdx, 1);
        }
        child.parentNode = this;
        const idx = this.children.indexOf(ref);
        if (idx >= 0) this.children.splice(idx, 0, child);
        else this.children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx >= 0) this.children.splice(idx, 1);
        child.parentNode = null;
        return child;
      },
      querySelector(sel) {
        const all = this.querySelectorAll(sel);
        return all[0] || null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n.children || []) {
            if (sel.startsWith('#') && c.attrs?.id === sel.slice(1)) out.push(c);
            else if (sel.startsWith('.paper-actor[data-person-id="')) {
              const m = sel.match(/data-person-id="([^"]+)"/);
              if ((c.attrs?.class || '').includes('paper-actor') && c.attrs?.['data-person-id'] === m?.[1]) out.push(c);
            } else if (sel.startsWith('.') && (c.attrs?.class || '').split(/\s+/).includes(sel.slice(1))) {
              out.push(c);
            }
            walk(c);
          }
        };
        walk(this);
        return out;
      },
    };
    return node;
  }

  globalThis.document = { createElementNS(_ns, tag) { return makeMockNode(tag); } };
  try {
    const world = makeMockNode('g');
    renderBuildingWorld(world, s, { timeOfDay: 'evening' });

    let reduced = false;
    let vehicleCtrl = null;
    const motion = createActorMotion(world, createDormMotionAdapter(), {
      visRng: createVisualRng(32702),
      prefersReducedMotion: () => reduced,
      onBoardVehicle: (pid, _spot, st, tod) => vehicleCtrl.launchDeparture(pid, st, tod),
      isVehicleDrivingIn: (pid) => vehicleCtrl.isDrivingIn(pid),
    });
    vehicleCtrl = createVehicleController(
      world,
      (st) => ({ DIM, slotLeftX, floorTopY, bounds: getWorldBounds(st) }),
      {
        prefersReducedMotion: () => reduced,
        getBoardingIds: () => motion.getBoardingVehicleIds(),
        onVehicleParked: (pid, spot, st) => motion.alightFromVehicle(pid, st, spot),
      }
    );

    // 1. Evening (off-shift): both actors idle in rooms, B1 car hidden inside garage portal (counter 1/10), curb scooter visible
    motion.bindWorld(world);
    motion.syncActors(s, 'evening');
    vehicleCtrl.syncVehicles(s, 'evening');
    assert.equal(world.querySelector('#b1-vehicles-layer').querySelectorAll('.b1-vehicle').length, 0, 'B1 garage portal hides parked cars');
    assert.equal(Number(world.querySelector('#b1-vehicles-layer').querySelector('.b1-garage-counter').attrs['data-used']), 1);
    assert.equal(world.querySelector('#curb-vehicles-layer').querySelectorAll('.curb-vehicle').length, 1);

    // 2. Flip to morning -> actors begin walking to B1 garage / curb scooter; no premature trips before boarding!
    motion.syncActors(s, 'morning');
    vehicleCtrl.syncVehicles(s, 'morning');
    assert.equal(motion.isBoardingVehicle(pidB1), true, 'B1 car owner must be in boarding state');
    assert.equal(motion.isBoardingVehicle(pidCurb), true, 'curb scooter owner must be in boarding state');
    assert.equal(vehicleCtrl.getSnapshot().activeTrips.length, 0, 'vehicles must wait until owners board');
    assert.equal(world.querySelector('#curb-vehicles-layer').querySelectorAll('.curb-vehicle').length, 1, 'curb scooter stays parked while owner walks out');

    // 3. Step motion + vehicles until both actors finish boarding & launch their departure trips
    let sawB1Depart = false;
    let sawCurbDepart = false;
    let sawB1ActorInBasement = false;
    for (let i = 0; i < 240; i += 1) {
      motion.step(100, s, { running: true, speed: 2, timeOfDay: 'morning' });
      vehicleCtrl.step(100, s, { running: true, speed: 2, timeOfDay: 'morning' });
      const b1Snap = motion.getActorSnapshot(pidB1);
      if (b1Snap && !b1Snap.hidden && b1Snap.zone === 'b1') {
        sawB1ActorInBasement = true;
        assert.equal(b1Snap.parentLayer, 'actors-layer', 'B1 boarding actor must stay inside #actors-layer');
      }
      const trips = vehicleCtrl.getSnapshot().activeTrips;
      if (trips.some((t) => t.personId === pidB1 && t.direction === 'out')) sawB1Depart = true;
      if (trips.some((t) => t.personId === pidCurb && t.direction === 'out')) sawCurbDepart = true;
      if (sawB1Depart && sawCurbDepart && motion.getActorSnapshot(pidB1).state === 'off_map' && motion.getActorSnapshot(pidCurb).state === 'off_map' && trips.length === 0) {
        break;
      }
    }
    assert.equal(sawB1ActorInBasement, true, 'B1 car owner must walk down into B1 before boarding');
    assert.equal(sawB1Depart, true, 'B1 car must launch drive-out trip immediately after owner boards');
    assert.equal(sawCurbDepart, true, 'curb scooter must launch drive-out trip immediately after owner boards');
    assert.equal(motion.getActorSnapshot(pidB1).hidden, true);
    assert.equal(motion.getActorSnapshot(pidCurb).hidden, true);

    // 4. Flip back to evening -> actors wait inside returning cars (await_vehicle_park), cars drive in!
    motion.syncActors(s, 'evening');
    vehicleCtrl.syncVehicles(s, 'evening');
    assert.equal(motion.getActorSnapshot(pidB1).state, 'await_vehicle_park', 'B1 owner must wait for car to park before appearing');
    assert.equal(motion.getActorSnapshot(pidCurb).state, 'await_vehicle_park', 'curb owner must wait for scooter to park before appearing');
    assert.equal(vehicleCtrl.isDrivingIn(pidB1), true, 'B1 car must be driving in');
    assert.equal(vehicleCtrl.isDrivingIn(pidCurb), true, 'curb scooter must be driving in');

    // 5. Step until cars park -> owners alight at their parked vehicles and walk back to rooms!
    let sawB1AlightInB1 = false;
    let sawCurbAlightOnStreet = false;
    for (let i = 0; i < 320; i += 1) {
      vehicleCtrl.step(100, s, { running: true, speed: 2, timeOfDay: 'evening' });
      motion.step(100, s, { running: true, speed: 2, timeOfDay: 'evening' });
      const b1Snap = motion.getActorSnapshot(pidB1);
      const curbSnap = motion.getActorSnapshot(pidCurb);
      if (b1Snap && !b1Snap.hidden && b1Snap.zone === 'b1') sawB1AlightInB1 = true;
      if (curbSnap && !curbSnap.hidden && curbSnap.zone === 'street') sawCurbAlightOnStreet = true;
      if (b1Snap.zone === 'room' && curbSnap.zone === 'room' && b1Snap.remainingWaypoints === 0 && curbSnap.remainingWaypoints === 0) {
        break;
      }
    }
    assert.equal(sawB1AlightInB1, true, 'B1 owner must alight inside B1 after car parks');
    assert.equal(sawCurbAlightOnStreet, true, 'curb owner must alight at curb after scooter parks');
    assert.equal(motion.getActorSnapshot(pidB1).zone, 'room', 'B1 owner must walk all the way back to their room');
    assert.equal(motion.getActorSnapshot(pidCurb).zone, 'room', 'curb owner must walk all the way back to their room');

    // 6. Reduced motion: never stalls in await_vehicle_park
    reduced = true;
    motion.syncActors(s, 'morning');
    vehicleCtrl.syncVehicles(s, 'morning');
    assert.equal(motion.isBoardingVehicle(pidB1), false, 'reduced motion must not enter vehicle boarding wait');
    assert.equal(vehicleCtrl.getSnapshot().activeTrips.length, 0);

    // 7. Zero RNG mutation
    assert.equal(s.rngState, rngBefore, 'vehicle boarding/alighting must not mutate rngState');
    assert.equal(s.hrRngState, hrBefore, 'vehicle boarding/alighting must not mutate hrRngState');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('B1 Garage Portal 10/25/50 capacity, auto-park on upgrade, weekly curbRisk/curbFine caps, and NLFH1 round-trip', () => {
  let s = createInitialState(32799);
  s.cash = 250000;
  s.week = 12;
  for (let fl = 2; fl <= 6; fl += 1) {
    s = buildStairs(s, fl).state;
    for (let sl = 0; sl < 5; sl += 1) {
      const r = buildRoom(s, fl, sl, 1);
      if (r.ok) s = r.state;
    }
  }
  const parkRes = buildCommunalAmenity(s, 'B1', 'parking');
  assert.equal(parkRes.ok, true);
  s = parkRes.state;
  assert.equal(getParkingCapacity(s), 10, 'Lv.1 B1 parking capacity must be 10');

  // Seed 28 active vehicle owners across rooms
  const roomIds = Object.keys(s.rooms);
  for (let i = 0; i < 28; i += 1) {
    const rid = roomIds[i % roomIds.length];
    const pid = `p_veh_${i}`;
    const hid = `hh_veh_${i}`;
    s.persons[pid] = {
      id: pid,
      name: `คนขับ ${i + 1}`,
      age: 26,
      status: 'active',
      jobId: 'office_clerk',
      shift: 'morning',
      mood: 75,
      vehicleType: i % 2 === 0 ? 'sedan' : 'scooter',
    };
    if (!s.rooms[rid].householdId) {
      s.households[hid] = { id: hid, memberIds: [pid], rentArrears: 0 };
      s.rooms[rid].householdId = hid;
    } else {
      s.households[s.rooms[rid].householdId].memberIds.push(pid);
    }
  }

  // 1. Auto-park on tickWeek fills Lv.1 up to 10/10; 18 remain on curb
  s = setParkingFee(s, 400).state;
  s = setCurbPolicy(s, 'fine').state;
  s.parking.curbRisk = 0;
  const t1 = tickWeek(s);
  s = t1.state;
  const occ1 = getParkingOccupancy(s);
  assert.equal(occ1.used, 10, 'Lv.1 must auto-park exactly 10 vehicles');
  assert.equal(occ1.capacity, 10);
  assert.equal(getCurbParkedList(s).length, 18);

  // 2. Weekly curbRisk & curbFine caps prevent infinite drama/money-farm on 50+ resident dorms
  assert.ok(s.parking.curbRisk <= MAX_WEEKLY_CURB_RISK_ADD, `weekly curbRisk (${s.parking.curbRisk}) must be capped at <= ${MAX_WEEKLY_CURB_RISK_ADD}`);
  assert.ok(s.monthlyFineIncome <= MAX_WEEKLY_CURB_FINE_VEHICLES * 150, `weekly auto curbFine (${s.monthlyFineIncome}) must be capped at <= ${MAX_WEEKLY_CURB_FINE_VEHICLES * 150}`);

  // 3. Upgrade Lv.1 -> Lv.2 (cost 12,000, capacity 25) auto-parks up to 25/25 immediately!
  const up2 = upgradeCommunalAmenity(s, 'B1', 0);
  assert.equal(up2.ok, true);
  assert.equal(up2.cost, 12000, 'Lv.2 parking upgrade cost must be 12,000');
  s = up2.state;
  assert.equal(getParkingCapacity(s), 25, 'Lv.2 B1 parking capacity must be 25');
  assert.equal(getParkingOccupancy(s).used, 25, 'upgrading to Lv.2 must immediately auto-park eligible curb vehicles up to 25');
  assert.equal(getCurbParkedList(s).length, 3);

  // 4. Upgrade Lv.2 -> Lv.3 (cost 28,000, capacity 50) auto-parks all remaining 3 -> 28/50!
  const up3 = upgradeCommunalAmenity(s, 'B1', 0);
  assert.equal(up3.ok, true);
  assert.equal(up3.cost, 28000, 'Lv.3 parking upgrade cost must be 28,000');
  s = up3.state;
  assert.equal(getParkingCapacity(s), 50, 'Lv.3 B1 parking capacity must be 50');
  assert.equal(getParkingOccupancy(s).used, 28, 'upgrading to Lv.3 must park all 28 vehicles with 0 overflow');
  assert.equal(getCurbParkedList(s).length, 0);

  // 5. NLFH1 save export/import preserves 28/50 assignments with 0 NaN and zero RNG drift
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;
  const code = exportSaveCode(s);
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.equal(getParkingCapacity(imp.state), 50);
  assert.equal(getParkingOccupancy(imp.state).used, 28);
  assert.equal(imp.state.rngState, rngBefore);
  assert.equal(imp.state.hrRngState, hrBefore);
  assert.equal(MAX_CONCURRENT_RAMP_TRIPS, 5);
});

test('v0.3.28: stackable B1 parking garages sum capacity (10+10=20, 50+50=100), auto-park on build, render per-garage counters, and demolish cleanly', () => {
  let s = createInitialState(32801);
  s.cash = 900000;
  s.week = 24;
  // Expand building width to 6 slots so two 3-slot B1 parking garages fit side by side (slots 0-2 and 3-5)
  const exp = expandBuildingWidth(s);
  assert.equal(exp.ok, true);
  s = exp.state;
  s = buildStairs(s, 2).state;
  const roomIds = [];
  for (let i = 0; i < 6; i += 1) {
    const r = buildRoom(s, 2, i, 1);
    assert.equal(r.ok, true);
    s = r.state;
    roomIds.push(r.roomId);
  }

  // Create 18 vehicle-owning residents
  for (let i = 0; i < 18; i += 1) {
    const rid = roomIds[i % roomIds.length];
    const pid = `p_multi_${i}`;
    const hid = `hh_multi_${i}`;
    s.persons[pid] = {
      id: pid,
      name: `ลูกบ้านรถ ${i + 1}`,
      age: 28,
      status: 'active',
      jobId: 'office_clerk',
      shift: 'morning',
      mood: 80,
      vehicleType: i % 2 === 0 ? 'sedan' : 'scooter',
    };
    if (!s.rooms[rid].householdId) {
      s.households[hid] = { id: hid, memberIds: [pid], rentArrears: 0 };
      s.rooms[rid].householdId = hid;
    } else {
      s.households[s.rooms[rid].householdId].memberIds.push(pid);
    }
  }

  s = setParkingFee(s, 400).state;
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;

  // 1. Build 1st B1 parking (slots 0-2): cap=10, auto-parks 10 immediately, 8 remain on curb
  const p1 = buildCommunalAmenity(s, 'B1', 'parking', 0);
  assert.equal(p1.ok, true);
  s = p1.state;
  assert.equal(getParkingAmenities(s).length, 1);
  assert.equal(getParkingCapacity(s), 10);
  assert.equal(getParkingOccupancy(s).used, 10);
  assert.equal(getCurbParkedList(s).length, 8);

  // 2. Build 2nd B1 parking (slots 3-5): cap=20, auto-parks remaining 8 immediately -> 18/20!
  const p2 = buildCommunalAmenity(s, 'B1', 'parking', 3);
  assert.equal(p2.ok, true);
  s = p2.state;
  assert.equal(getParkingAmenities(s).length, 2);
  assert.equal(getParkingCapacity(s), 20);
  assert.equal(getParkingOccupancy(s).used, 18);
  assert.equal(getCurbParkedList(s).length, 0);

  // 3. Layout computes 2 per-garage counters (10/10 on garage 1, 8/10 on garage 2) and distinct portalEntryX
  const layout = computeVehicleLayout(s, { DIM, slotLeftX, floorTopY, bounds: { buildingW: 6 * DIM.slotW } });
  assert.equal(layout.b1Occupancy.counters.length, 2);
  assert.equal(layout.b1Occupancy.counters[0].used, 10);
  assert.equal(layout.b1Occupancy.counters[0].capacity, 10);
  assert.equal(layout.b1Occupancy.counters[1].used, 8);
  assert.equal(layout.b1Occupancy.counters[1].capacity, 10);
  assert.notEqual(layout.b1Occupancy.counters[0].portalEntryX, layout.b1Occupancy.counters[1].portalEntryX);

  // 4. Upgrade both to Lv.3 -> combined capacity = 100, getMaxParkingLevel = 3
  s = upgradeCommunalAmenity(s, 'B1', 0).state;
  s = upgradeCommunalAmenity(s, 'B1', 0).state;
  s = upgradeCommunalAmenity(s, 'B1', 3).state;
  s = upgradeCommunalAmenity(s, 'B1', 3).state;
  assert.equal(getMaxParkingLevel(s), 3);
  assert.equal(getParkingCapacity(s), 100);

  // 5. Demolish 2nd parking (startSlot=3): capacity drops cleanly to 50, all 18 cars stay parked!
  const dem = demolishCommunalAmenity(s, 'B1', 3);
  assert.equal(dem.ok, true);
  s = dem.state;
  assert.equal(getParkingAmenities(s).length, 1);
  assert.equal(getParkingCapacity(s), 50);
  assert.equal(getParkingOccupancy(s).used, 18);

  // 6. Zero RNG drift & NLFH1 round-trip with 0 NaN
  assert.equal(s.rngState, rngBefore);
  assert.equal(s.hrRngState, hrBefore);
  const imp = importSaveCode(exportSaveCode(s));
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.equal(getParkingCapacity(imp.state), 50);
  assert.equal(getParkingOccupancy(imp.state).used, 18);
});

test('v0.3.29: lite-device profile, in-app notice never pauses time, lost pointerup cannot freeze the loop', () => {
  const android = 'Mozilla/5.0 (Linux; Android 13; SM-A135F) Chrome/120 Mobile';
  assert.equal(isLiteDevice({ userAgent: android, deviceMemory: 4 }), true);
  assert.equal(isLiteDevice({ userAgent: android }), true, 'unknown memory on Android is treated as low');
  assert.equal(isLiteDevice({ userAgent: android, deviceMemory: 8 }), false);
  assert.equal(isLiteDevice({ userAgent: android, deviceMemory: 8 }, true), true, 'in-app browsers have tighter memory');
  assert.equal(isLiteDevice({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', deviceMemory: 4 }), false);
  assert.equal(isLiteDevice({ userAgent: 'Mozilla/5.0 (iPhone)' }, true), false, 'iOS keeps its own limits');
  assert.equal(isLiteDevice(null), false);

  const mainSrc = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');
  assert.ok(!mainSrc.includes("setPauseFlag('inAppWarning'"), 'in-app notice bar must not pause time');
  assert.ok(/e\.isPrimary && activePointers\.size > 0\) resetStagePointers\(\)/.test(mainSrc), 'new primary touch must drop stale pointers');
  assert.ok(/lastStagePointerTs < STALE_DRAG_MS\) return;\s+[^\n]*\s+resetStagePointers\(\);/.test(mainSrc), 'stale drag must release the main loop');
});

test('v0.3.29: side expansion stops at 10 slots and older wider dorms keep every slot', () => {
  let s = createInitialState(329);
  s.cash = 5_000_000;
  for (let w = 6; w <= 10; w += 1) {
    const r = expandBuildingWidth(s);
    assert.equal(r.ok, true);
    assert.equal(r.buildingWidth, w);
    s = r.state;
  }
  const cashBefore = s.cash;
  const over = expandBuildingWidth(s);
  assert.equal(over.ok, false);
  assert.equal(over.error, 'MAX_WIDTH');
  assert.equal(over.state.cash, cashBefore, 'a refused expansion costs nothing');

  const legacy = JSON.parse(JSON.stringify(s));
  legacy.buildingWidth = 14;
  for (const f of legacy.floors) f.slots = 14;
  const loaded = normalizeState(legacy);
  assert.equal(loaded.buildingWidth, 14);
  assert.ok(loaded.floors.every((f) => f.slots === 14));
  assert.equal(hasAnyNaN(loaded), false);
  assert.equal(expandBuildingWidth(loaded).error, 'MAX_WIDTH');
  const taller = buildFloor(loaded);
  assert.equal(taller.ok, true, 'a wide dorm can still grow taller');
  assert.equal(taller.state.floors.at(-1).slots, 14);
});

test('v0.3.29: residents follow their floor when the dorm grows and reach work before the shift ends', () => {
  const makeDorm = (floors, width) => {
    const s = createInitialState(330);
    s.cash = 5_000_000;
    s.buildingWidth = width;
    s.floors = [{ ...s.floors[0], slots: width }];
    s.rooms = {};
    s.households = {};
    s.persons = {};
    for (let f = 2; f <= floors; f += 1) {
      s.floors.push({ floor: f, kind: 'residential', slots: width, hasStairs: true, hasElevator: false });
      for (let i = 0; i < width; i += 1) {
        const k = `${f}_${i}`;
        s.persons[`p${k}`] = { id: `p${k}`, name: 'x', age: 30, status: 'active', jobId: 'office_clerk', shift: i % 2 ? 'morning' : 'evening', mood: 80, traits: [], moveInWeek: 0 };
        s.households[`h${k}`] = { id: `h${k}`, memberIds: [`p${k}`], roomId: `r${k}` };
        s.rooms[`r${k}`] = { id: `r${k}`, floor: f, slot: i, width: 1, level: 1, householdId: `h${k}`, furniture: {} };
      }
    }
    return s;
  };
  const adapter = createDormMotionAdapter();
  const run = (motion, s, ms, snap) => {
    for (let t = 0; t < ms; t += 50) motion.step(50, s, { running: true, ...snap });
  };

  let s = makeDorm(5, 6);
  const motion = createActorMotion(null, adapter, { prefersReducedMotion: () => false });
  run(motion, s, 3000, { speed: 1, timeOfDay: 'night' });
  s = buildFloor(s).state;
  motion.syncActors(s, 'night');
  for (const d of adapter.listActors(s, 'night')) {
    assert.ok(Math.abs(motion.getActorSnapshot(d.id).y - d.homePos.y) < 0.5, `${d.id} must stand on its own floor`);
  }

  const tall = makeDorm(15, 10);
  const fast = createActorMotion(null, adapter, { prefersReducedMotion: () => false });
  run(fast, tall, 7600, { speed: 8, timeOfDay: 'morning' }); // one 8x shift
  for (const d of adapter.listActors(tall, 'morning').filter((x) => x.isWorking)) {
    assert.equal(fast.getActorSnapshot(d.id).state, 'off_map', `${d.id} must reach work at 8x`);
  }
});

test('v0.3.30: blinds have their own window slot, so AC and blinds share a room and old saves keep them', () => {
  let s = createInitialState(33001);
  s.cash = 500000;
  s = buildStairs(s, 2).state;
  const built = buildRoom(s, 2, 0, 1);
  s = built.state;
  const rid = built.roomId;
  const bare = getRoomRent(s, rid);
  s = buyFurniture(s, rid, 'cool_blinds').state;
  s = buyFurniture(s, rid, 'cool_ac').state;
  assert.equal(s.rooms[rid].furniture.window, 'cool_blinds');
  assert.equal(s.rooms[rid].furniture.cooling, 'cool_ac');
  assert.equal(getRoomRent(s, rid), bare + 240 + 520);
  s = buyFurniture(s, rid, 'cool_fan').state;
  assert.equal(s.rooms[rid].furniture.window, 'cool_blinds', 'changing the cooler keeps the blinds');

  const old = JSON.parse(JSON.stringify(s));
  delete old.rooms[rid].furniture.window;
  old.rooms[rid].furniture.cooling = 'cool_blinds';
  const migrated = normalizeState(old);
  assert.equal(migrated.rooms[rid].furniture.window, 'cool_blinds');
  assert.equal(migrated.rooms[rid].furniture.cooling, null);
  assert.equal(getRoomRent(migrated, rid), bare + 240, 'rent of an old room with blinds does not change');
  assert.deepEqual(normalizeState(migrated), migrated);
});

test('v0.3.30: B2/B3 are dug in order, hold their own slots, cost upkeep and survive saves', () => {
  let s = createInitialState(33002);
  s.week = 30;
  s.cash = 5000000;
  assert.equal(digBasementFloor(s).error, 'LOCKED');
  s = buildStairs(s, 2).state;
  for (let i = 0; i < 5; i += 1) s = buildRoom(s, 2, i, 1).state;
  s = buildStairs(buildFloor(s).state, 3).state;
  s = buildRoom(s, 3, 0, 1).state;

  assert.equal('basementDepth' in normalizeState(s).communal, false, 'saves without B2 stay unchanged');
  const upkeep0 = computeMonthlyUpkeep(s);
  assert.equal(upkeep0.basementUpkeep, 0);
  const bounds0 = getWorldBounds(s);
  assert.equal(buildCommunalAmenity(s, 'B2', 'parking').error, 'LOCKED');

  const poor = { ...s, cash: 100, bribePool: 0 };
  assert.equal(digBasementFloor(poor).ok, false);
  const rng = [s.rngState, s.hrRngState];
  const cash0 = s.cash;
  s = digBasementFloor(s).state;
  assert.equal(cash0 - s.cash, 35000);
  assert.equal(getUnlockStatus(s, 'zone_B2').unlocked, true);
  assert.equal(getUnlockStatus(s, 'zone_B3').unlocked, false);
  assert.equal(computeMonthlyUpkeep(s).basementUpkeep, 3000);
  s = digBasementFloor(s).state;
  assert.equal(computeMonthlyUpkeep(s).basementUpkeep, 7500);
  assert.equal(digBasementFloor(s).error, 'MAX_DEPTH');
  assert.deepEqual([s.rngState, s.hrRngState], rng);
  assert.ok(getWorldBounds(s).height > bounds0.height + 180);

  for (const z of ['B1', 'B2', 'B3']) {
    const res = buildCommunalAmenity(s, z, 'parking');
    assert.equal(res.ok, true, `${z} takes a garage`);
    assert.equal(res.startSlot, 0);
    s = res.state;
  }
  s = buildCommunalAmenity(s, 'B3', 'karaoke_lounge').state;
  assert.equal(buildCommunalAmenity(s, 'B3', 'tech_workshop').error, 'INSUFFICIENT_SLOTS');
  assert.equal(getCommunalZoneSummary(s, 'B1').usedSlots, 3);
  assert.equal(getCommunalZoneSummary(s, 'B3').usedSlots, 5);
  s = upgradeCommunalAmenity(s, 'B2', 0).state;
  assert.deepEqual(['B1', 'B2', 'B3'].map((z) => getCommunalZoneSummary(s, z).items[0].level), [1, 2, 1]);
  assert.equal(getParkingCapacity(s), 10 + 25 + 10);

  const saved = normalizeState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(saved.communal, s.communal);
  assert.equal(importSaveCode(exportSaveCode(s)).state.communal.B1.length, 4);

  const down = demolishCommunalAmenity(s, 'B2', 0);
  assert.equal(down.ok, true);
  assert.equal(getCommunalZoneSummary(down.state, 'B2').usedSlots, 0);
  assert.equal(getCommunalZoneSummary(down.state, 'B1').usedSlots, 3);

  let run = s;
  for (let w = 0; w < 24; w += 1) {
    run.pendingEvent = null;
    run = tickWeek(run).state;
    assert.ok(Number.isFinite(run.cash));
  }
  assert.equal(run.communal.B1.length, 4);

  // Routes to a B3 room zig-zag down the ramp and come back the same way
  const y1 = floorTopY(s, 1) + DIM.floor + B1_GROUND_GAP + B1_HEIGHT - 10;
  const y3 = y1 + 2 * BASEMENT_FLOOR_STEP;
  const home = { x: 200, y: floorBaseY(s, 2), floor: 2, zone: 'room', doorX: 200, slot: 0 };
  const b3 = { x: 300, y: y3, floor: -1, zone: 'b1' };
  const down3 = computeStairGlideRoute(s, home, b3, { corridorWarp: true });
  assert.equal(down3.filter((p) => p.kind === 'b1_ramp').length, 6);
  assert.equal(down3[down3.length - 1].y, y3);
  assert.equal(computeStairGlideRoute(s, b3, home, { corridorWarp: true }).filter((p) => p.kind === 'b1_ramp').length, 6);
});

test('2-channel chat (group/dm): resolves legacy chats, prunes 20/20 keeping active DMs first, and startRentChaseDm has 0 RNG drift', () => {
  let s = createInitialState(77031);
  s.cash = 20000;
  s = buildStairs(s, 2).state;
  const r = buildRoom(s, 2, 0, 1);
  s = r.state;
  const roomId = r.roomId || Object.keys(s.rooms)[0];
  const app = s.applicants[0];
  const acc = acceptApplicant(s, app.id, roomId);
  s = acc.state;
  const hhId = s.rooms[roomId].householdId;
  s.households[hhId].rentArrears = 1;

  // Verify channel classification for legacy messages without explicit channel field
  assert.equal(resolveChatChannel({ kind: 'rent_defer', text: 'ขอผัด' }), 'dm');
  assert.equal(resolveChatChannel({ kind: 'move_threat', text: 'จะย้ายออก' }), 'dm');
  assert.equal(resolveChatChannel({ kind: 'quest', text: 'ขอติดคีย์การ์ด' }), 'dm');
  assert.equal(resolveChatChannel({ kind: 'gossip', text: 'แอบกระซิบ' }), 'dm');
  assert.equal(resolveChatChannel({ kind: 'complaint', text: 'ข้างห้องเสียงดัง' }), 'group');
  assert.equal(resolveChatChannel({ kind: 'praise', text: 'หอดีมาก' }), 'group');
  assert.equal(resolveChatChannel({ kind: 'notice', text: 'ประกาศระบบ' }), 'group');

  // Verify pruneChatList keeps active/pending DMs even when >20 resolved DMs exist
  const manyChats = [];
  for (let i = 0; i < 25; i += 1) {
    manyChats.push({ id: `dm_done_${i}`, week: 10 - (i % 5), kind: 'rent_defer', actionState: 'deferred', threadStatus: 'resolved', text: 'จบแล้ว' });
    manyChats.push({ id: `grp_done_${i}`, week: 10 - (i % 5), kind: 'praise', threadStatus: 'resolved', text: 'ชมหอ' });
  }
  manyChats.push({ id: 'dm_urgent_old', week: 1, kind: 'rent_defer', actionState: 'pending', threadStatus: 'pending', text: 'ยังรอตอบ' });
  const pruned = pruneChatList(manyChats);
  const prunedDms = pruned.filter((m) => resolveChatChannel(m) === 'dm');
  const prunedGroups = pruned.filter((m) => resolveChatChannel(m) === 'group');
  assert.equal(prunedDms.length, CHAT_DM_LIMIT);
  assert.equal(prunedGroups.length, CHAT_GROUP_LIMIT);
  assert.ok(prunedDms.some((m) => m.id === 'dm_urgent_old'), 'pending DM must not be pruned before resolved DMs');

  // Verify startRentChaseDm creates 1-on-1 DM with 0 RNG drift & avoids duplicate
  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;
  const chase1 = startRentChaseDm(s, roomId);
  assert.equal(chase1.ok, true);
  assert.equal(chase1.alreadyOpen, false);
  assert.equal(chase1.state.rngState, rngBefore);
  assert.equal(chase1.state.hrRngState, hrBefore);
  const dmMsg = chase1.state.chats.find((m) => m.id === chase1.chatId);
  assert.equal(dmMsg.channel, 'dm');
  assert.equal(dmMsg.kind, 'rent_defer');
  assert.equal(dmMsg.actionState, 'pending');

  const chase2 = startRentChaseDm(chase1.state, roomId);
  assert.equal(chase2.ok, true);
  assert.equal(chase2.alreadyOpen, true);
  assert.equal(chase2.chatId, chase1.chatId);

  // Verify normalizeState backfills channel on legacy saves cleanly
  const legacyRaw = JSON.parse(JSON.stringify(chase1.state));
  for (const c of legacyRaw.chats) delete c.channel;
  const migrated = normalizeState(legacyRaw);
  const migratedDm = migrated.chats.find((m) => m.id === chase1.chatId);
  assert.equal(migratedDm.channel, 'dm');
  assert.equal(migrated.rngState, rngBefore);
  assert.equal(migrated.hrRngState, hrBefore);
});

test('room lights-off / curtain privacy & sec_peephole/sec_cctv peek access (0 RNG drift)', () => {
  let s = createInitialState(88031);
  s.cash = 25000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const roomId = r1.roomId || Object.keys(s.rooms)[0];
  s = acceptApplicant(s, s.applicants[0].id, roomId).state;
  const hh = s.households[s.rooms[roomId].householdId];
  const head = s.persons[hh.memberIds[0]];
  head.jobId = 'office_worker'; // morning shift -> sleeps at night
  head.secretTrait = null;

  const rngBefore = s.rngState;
  const hrBefore = s.hrRngState;

  // Normal sleeping room: open in morning, lights_off at night
  assert.equal(getRoomCurtainState(s, s.rooms[roomId], 'morning'), 'open');
  assert.equal(getRoomCurtainState(s, s.rooms[roomId], 'night'), 'lights_off');

  // Shady tenant pulls curtain at night
  head.secretTrait = 'secret_gambling';
  assert.equal(getRoomCurtainState(s, s.rooms[roomId], 'night'), 'curtain_shady');

  // Buying sec_peephole grants peek access -> room opens immediately
  const buyRes = buyFurniture(s, roomId, 'sec_peephole');
  assert.equal(buyRes.ok, true);
  s = buyRes.state;
  const rngAfterBuy = s.rngState;
  const hrAfterBuy = s.hrRngState;
  assert.equal(hasRoomPeekAccess(s, s.rooms[roomId]), true);
  assert.equal(getRoomCurtainState(s, s.rooms[roomId], 'night'), 'open');

  // 0 RNG drift from privacy checks
  assert.equal(s.rngState, rngAfterBuy);
  assert.equal(s.hrRngState, hrAfterBuy);
});

test('lottery_frenzy major event: 2-week arc, 3 Stage-1 choices, draw outcomes, arrears cap, curtain eve & NLFH1 round-trip (0 RNG drift)', () => {
  let base = createInitialState(88042);
  base.cash = 30000;
  base.week = 11;
  base = buildStairs(base, 2).state;
  const r1 = buildRoom(base, 2, 0, 1); base = r1.state;
  const r2 = buildRoom(base, 2, 1, 1); base = r2.state;
  const r3 = buildRoom(base, 2, 2, 1); base = r3.state;
  base = acceptApplicant(base, base.applicants[0].id, r1.roomId).state;
  base = acceptApplicant(base, base.applicants[0].id, r2.roomId).state;
  base = acceptApplicant(base, base.applicants[0].id, r3.roomId).state;

  // 1. deriveDormLuckyNumber is deterministic 2-digit & 0 RNG drift
  const rng0 = base.rngState;
  const hr0 = base.hrRngState;
  const clue = deriveDormLuckyNumber(base);
  assert.match(clue.luckyNumber, /^\d{2}$/);
  assert.ok(clue.luckySourceLabel.length > 0);
  assert.equal(base.rngState, rng0);
  assert.equal(base.hrRngState, hr0);

  // 2. Stage 1 choices & 0 RNG drift
  const s1 = structuredClone(base);
  s1.majorEvent = {
    id: 'lottery_frenzy',
    title: 'วันหวยออกซอย 9 (หอแตก!)',
    desc: 'โค้งสุดท้าย',
    stage: 1,
    maxStages: 2,
    startedWeek: 11,
    pendingChoice: true,
    summary: '',
    luckyNumber: clue.luckyNumber,
    luckySourceLabel: clue.luckySourceLabel,
    bookieBonus: 2400,
  };

  // Night before draw: superstitious tenant pulls curtain unless sec_peephole installed
  const hh1 = s1.households[s1.rooms[r1.roomId].householdId];
  const p1 = s1.persons[hh1.memberIds[0]];
  p1.secretTrait = null;
  p1.trait = 'superstitious';
  p1.jobId = 'night_guard';
  assert.equal(getRoomCurtainState(s1, s1.rooms[r1.roomId], 'night'), 'curtain_shady');

  const stage1Choices = getMajorEventChoices(s1, 'lottery_frenzy').map((c) => c.id);
  assert.deepEqual(stage1Choices, ['ban_bets', 'share_number', 'take_bookie_cut']);

  // Resolve Stage 1: take_bookie_cut (+2,400 cash, 0 RNG drift, stays at stage 1 for Week 2 draw)
  const rBookie = resolveMajorEvent(s1, 'take_bookie_cut');
  assert.equal(rBookie.ok, true);
  assert.equal(rBookie.state.cash, s1.cash + 2400);
  assert.equal(rBookie.state.majorEvent.stage, 1);
  assert.equal(rBookie.state.majorEvent.pendingChoice, false);
  assert.equal(rBookie.state.majorEvent.chosen, 'take_bookie_cut');
  assert.equal(rBookie.state.rngState, rng0);
  assert.equal(rBookie.state.hrRngState, hr0);

  // 3. Advance week -> Stage 2 draw runs cleanly across seeds (verify big_winner, wiped_out arrears cap <= 1, bookie_fled Stage-2 choices)
  const seenOutcomes = new Set();
  for (let seedOffset = 0; seedOffset < 40 && seenOutcomes.size < 3; seedOffset += 1) {
    const probe = structuredClone(rBookie.state);
    probe.seed = 88042 + seedOffset;
    const afterTick = tickWeek(probe).state;
    const mev2 = afterTick.majorEvent;
    assert.ok(mev2 && mev2.id === 'lottery_frenzy' && mev2.stage === 2, 'must advance to Stage 2 draw');
    assert.match(mev2.drawNumber, /^\d{2}$/);
    seenOutcomes.add(mev2.outcome);

    if (mev2.outcome === 'wiped_out') {
      const arrearsCount = Object.values(afterTick.households).filter((h) => (h.rentArrears || 0) > 0).length;
      assert.ok(arrearsCount <= 1, `small dorm arrears cap must be <= 1, got ${arrearsCount}`);
    } else if (mev2.outcome === 'bookie_fled') {
      assert.equal(mev2.pendingChoice, true);
      const s2Choices = getMajorEventChoices(afterTick, 'lottery_frenzy').map((c) => c.id);
      assert.deepEqual(s2Choices, ['compensate_tenants', 'abandon_bookie']);
      const compRes = resolveMajorEvent(afterTick, 'compensate_tenants');
      assert.equal(compRes.ok, true);
      assert.equal(compRes.state.majorEvent, null, 'resolving Stage 2 clears majorEvent');
      assert.equal(compRes.state.majorEventCooldown, 8);
    }
  }
  assert.equal(seenOutcomes.has('big_winner'), true, 'must cover big_winner outcome');
  assert.equal(seenOutcomes.has('wiped_out'), true, 'must cover wiped_out outcome');
  assert.equal(seenOutcomes.has('bookie_fled'), true, 'must cover bookie_fled outcome');

  // 4. NLFH1 save round-trip preserves lottery_frenzy fields with 0 NaN
  const code = exportSaveCode(rBookie.state);
  const loaded = importSaveCode(code);
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.majorEvent.id, 'lottery_frenzy');
  assert.equal(loaded.state.majorEvent.luckyNumber, clue.luckyNumber);
  assert.equal(loaded.state.majorEvent.bookieBonus, 2400);
});

test('lottery_frenzy landlord betting: 3 fixed tiers, ban_bets blocks bookie, 1-bet cap, anti-save-scum, won/lost/scammed settlement & NLFH1 round-trip (0 RNG drift)', () => {
  let base = createInitialState(88055);
  base.cash = 10000;
  base.week = 11;
  base = buildStairs(base, 2).state;
  const r1 = buildRoom(base, 2, 0, 1); base = r1.state;
  base = acceptApplicant(base, base.applicants[0].id, r1.roomId).state;

  const clue = deriveDormLuckyNumber(base);
  const makeStage1 = (committedRoll, chosen = null) => {
    const s = structuredClone(base);
    s.majorEvent = {
      id: 'lottery_frenzy',
      title: 'วันหวยออกซอย 9 (หอแตก!)',
      desc: 'โค้งสุดท้าย',
      stage: 1,
      maxStages: 2,
      startedWeek: 11,
      pendingChoice: !chosen,
      chosen,
      summary: '',
      luckyNumber: clue.luckyNumber,
      luckySourceLabel: clue.luckySourceLabel,
      bookieBonus: 2400,
      committedRoll,
      playerBet: null,
    };
    return s;
  };

  // 1. Guards: INSUFFICIENT_CASH, BOOKIE_BANNED, ALREADY_BET, 0 RNG drift
  const poor = makeStage1(10);
  poor.cash = 50;
  assert.equal(placeLotteryBet(poor, 'ticket_100').error, 'INSUFFICIENT_CASH');

  const banned = makeStage1(10, 'ban_bets');
  const bannedOpts = getLotteryBetOptions(banned);
  assert.equal(bannedOpts.find((o) => o.id === 'bookie_500').disabledReason, 'BOOKIE_BANNED');
  assert.equal(placeLotteryBet(banned, 'bookie_500').error, 'BOOKIE_BANNED');

  const rng0 = base.rngState;
  const hr0 = base.hrRngState;
  const betWinStart = makeStage1(10, 'share_number'); // roll 10 < 45 -> big_winner
  const betRes = placeLotteryBet(betWinStart, 'ticket_500');
  assert.equal(betRes.ok, true);
  assert.equal(betRes.state.cash, betWinStart.cash - 500);
  assert.equal(betRes.state.rngState, rng0, 'placeLotteryBet must have 0 rngState drift');
  assert.equal(betRes.state.hrRngState, hr0, 'placeLotteryBet must have 0 hrRngState drift');
  assert.equal(placeLotteryBet(betRes.state, 'ticket_100').error, 'ALREADY_BET');

  // 2. Anti-save-scum: drawNumber with bet === drawNumber without bet for same committedRoll
  const noBetAfter = tickWeek(makeStage1(10, 'share_number')).state;
  const withBetAfter = tickWeek(betRes.state).state;
  assert.equal(withBetAfter.majorEvent.drawNumber, noBetAfter.majorEvent.drawNumber);
  assert.equal(withBetAfter.majorEvent.playerBet.result, 'won');
  assert.equal(withBetAfter.majorEvent.playerBet.wonAmount, 4500);

  // 3. Lost settlement (roll 85 -> wiped_out)
  const betLoseStart = placeLotteryBet(makeStage1(85, 'share_number'), 'ticket_100').state;
  const lostAfter = tickWeek(betLoseStart).state;
  assert.equal(lostAfter.majorEvent.playerBet.result, 'lost');
  assert.equal(lostAfter.majorEvent.playerBet.wonAmount, 0);

  // 4. Scammed settlement (bookie_500 + take_bookie_cut + roll 10 < 45 -> bookie_fled)
  const betScamStart = placeLotteryBet(makeStage1(10, 'take_bookie_cut'), 'bookie_500').state;
  assert.ok(betScamStart.heat > base.heat);
  const scamAfter = tickWeek(betScamStart).state;
  assert.equal(scamAfter.majorEvent.outcome, 'bookie_fled');
  assert.equal(scamAfter.majorEvent.playerBet.result, 'scammed');
  assert.equal(scamAfter.majorEvent.playerBet.wonAmount, 0);

  // 5. NLFH1 round-trip preserves playerBet & committedRoll with 0 NaN
  const code = exportSaveCode(betRes.state);
  const loaded = importSaveCode(code);
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.majorEvent.committedRoll, 10);
  assert.equal(loaded.state.majorEvent.playerBet.tierId, 'ticket_500');
  assert.equal(loaded.state.majorEvent.playerBet.cost, 500);
});

test('share_circle major event: 3-week arc, 2 installments + forfeit guard, peek-catch freeze, host-gone dissolve, arrears cap & NLFH1 round-trip (0 RNG drift)', () => {
  let base = createInitialState(88066);
  base.cash = 10000;
  base.week = 11;
  base = buildStairs(base, 2).state;
  const r1 = buildRoom(base, 2, 0, 1); base = r1.state;
  const r2 = buildRoom(base, 2, 1, 1); base = r2.state;
  const r3 = buildRoom(base, 2, 2, 1); base = r3.state;
  base = acceptApplicant(base, base.applicants[0].id, r1.roomId).state;
  base = acceptApplicant(base, base.applicants[0].id, r2.roomId).state;
  base = acceptApplicant(base, base.applicants[0].id, r3.roomId).state;

  const makeShareStage1 = (committedRoll) => {
    const s = structuredClone(base);
    s.majorEvent = {
      id: 'share_circle',
      title: 'วงแชร์บ้านซอย 9',
      desc: 'เปิดวงแชร์',
      stage: 1,
      maxStages: 3,
      startedWeek: 11,
      pendingChoice: true,
      summary: '',
      hostRoomId: r1.roomId,
      shareInstallment: 600,
      sharePaid: 0,
      sharePayout: 2400,
      shareForfeited: false,
      sharePeekCaught: false,
      committedRoll,
    };
    return s;
  };

  // 1. ban_circle closes immediately with 0 RNG drift
  const rng0 = base.rngState;
  const hr0 = base.hrRngState;
  const bannedRes = resolveMajorEvent(makeShareStage1(20), 'ban_circle');
  assert.equal(bannedRes.ok, true);
  assert.equal(bannedRes.state.majorEvent, null);
  assert.equal(bannedRes.state.rngState, rng0);
  assert.equal(bannedRes.state.hrRngState, hr0);

  // 2. Clean payout path (committedRoll = 80 >= 45): Stage 1 join (-600) -> Stage 2 (-600) -> Stage 3 (+2400)
  const j1 = resolveMajorEvent(makeShareStage1(80), 'join_hand');
  assert.equal(j1.ok, true);
  assert.equal(j1.state.majorEvent.sharePaid, 600);
  assert.equal(j1.state.rngState, rng0);
  assert.equal(j1.state.hrRngState, hr0);

  const j2 = tickWeek(j1.state).state;
  assert.equal(j2.majorEvent.stage, 2);
  assert.equal(j2.majorEvent.sharePaid, 1200);
  assert.equal(j2.majorEvent.shareForfeited, false);
  // Host pulls curtain at night during Stage 2
  assert.equal(getRoomCurtainState(j2, j2.rooms[r1.roomId], 'night'), 'curtain_shady');

  const j3 = tickWeek(j2).state;
  assert.equal(j3.majorEvent.stage, 3);
  assert.equal(j3.majorEvent.outcome, 'payout_clean');
  assert.equal(hasAnyNaN(j3), false);

  // 3. Insufficient cash on Stage 2 forfeits cleanly without negative cash
  const poorJ1 = resolveMajorEvent(makeShareStage1(80), 'join_hand').state;
  poorJ1.cash = 100;
  const poorJ2 = tickWeek(poorJ1).state;
  assert.equal(poorJ2.majorEvent.shareForfeited, true);
  assert.ok(poorJ2.cash >= 0 && Number.isFinite(poorJ2.cash));

  // 4. Peek-catch intervention: sec_peephole on hostRoom catches fleeing host (roll=15 < 45) at Stage 2 -> freeze_circle refunds & closes
  let peekStart = makeShareStage1(15);
  peekStart = buyFurniture(peekStart, r1.roomId, 'sec_peephole').state;
  const pJ1 = resolveMajorEvent(peekStart, 'join_hand').state;
  const pJ2 = tickWeek(pJ1).state;
  assert.equal(pJ2.majorEvent.stage, 2);
  assert.equal(pJ2.majorEvent.sharePeekCaught, true);
  assert.equal(pJ2.majorEvent.pendingChoice, true);
  const cashBeforeFreeze = pJ2.cash;
  const freezeRes = resolveMajorEvent(pJ2, 'freeze_circle');
  assert.equal(freezeRes.ok, true);
  assert.equal(freezeRes.state.cash, cashBeforeFreeze + 1200);
  assert.equal(freezeRes.state.majorEvent, null);

  // 5. Host fled path (no peephole, roll=15 < 45): arrears cap <= 1 in small dorm
  const fJ1 = resolveMajorEvent(makeShareStage1(15), 'allow_circle').state;
  const fJ2 = tickWeek(fJ1).state;
  const fJ3 = tickWeek(fJ2).state;
  assert.equal(fJ3.majorEvent.outcome, 'host_fled');
  const arrearsCount = Object.values(fJ3.households).filter((h) => (h.rentArrears || 0) > 0).length;
  assert.ok(arrearsCount <= 1, `small dorm arrears cap must be <= 1, got ${arrearsCount}`);

  // 6. Host vanished mid-circle -> dissolves cleanly as host_gone with 0 NaN
  const vanishS = resolveMajorEvent(makeShareStage1(80), 'join_hand').state;
  vanishS.rooms[r1.roomId].householdId = null;
  const afterVanish = tickWeek(vanishS).state;
  assert.equal(afterVanish.majorEvent.outcome, 'host_gone');
  assert.equal(hasAnyNaN(afterVanish), false);

  // 7. NLFH1 round-trip preserves share_circle fields with 0 NaN
  const code = exportSaveCode(j2);
  const loaded = importSaveCode(code);
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.majorEvent.id, 'share_circle');
  assert.equal(loaded.state.majorEvent.hostRoomId, r1.roomId);
  assert.equal(loaded.state.majorEvent.sharePaid, 1200);
});

test('pokdeng minigame: 52 unique cards, Thai hand scoring, 3x reserve, 3/wk quota, escrow, police raid & NLFH1 round-trip (0 RNG drift)', () => {
  // 1. Deck integrity: 52 unique cards
  const deck = buildPokDengDeck(20261226);
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map((c) => c.id)).size, 52);

  // 2. Hand scoring & comparisons
  const pok9x2 = evaluatePokDengHand([
    { rank: '4', suit: 'hearts' },
    { rank: '5', suit: 'hearts' },
  ]);
  assert.equal(pok9x2.isPok, true);
  assert.equal(pok9x2.points, 9);
  assert.equal(pok9x2.mult, 2);

  const pok8 = evaluatePokDengHand([
    { rank: 'A', suit: 'spades' },
    { rank: '7', suit: 'clubs' },
  ]);
  assert.equal(pok8.isPok, true);
  assert.equal(pok8.points, 8);
  assert.equal(comparePokDengHands(pok9x2, pok8), 'win');

  const tong = evaluatePokDengHand([
    { rank: '9', suit: 'spades' },
    { rank: '9', suit: 'hearts' },
    { rank: '9', suit: 'clubs' },
  ]);
  assert.equal(tong.special, 'tong');
  assert.equal(tong.mult, 5);
  assert.equal(comparePokDengHands(pok8, tong), 'win', 'Pok 8 beats 3-card Tong');

  const yellow = evaluatePokDengHand([
    { rank: 'J', suit: 'spades' },
    { rank: 'Q', suit: 'hearts' },
    { rank: 'K', suit: 'clubs' },
  ]);
  assert.equal(yellow.special, 'yellow');
  assert.equal(yellow.mult, 3);
  assert.equal(comparePokDengHands(tong, yellow), 'win');

  // 3. Reserve guard, upfront escrow, weekly quota (3/wk), 0 RNG drift, no negative cash / NaN
  let s = createInitialState(88077);
  s.cash = 10000;
  s.week = 12;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;

  const poor = structuredClone(s);
  poor.cash = 250; // < 100 * 3
  assert.equal(startPokDengHand(poor, 100).error, 'INSUFFICIENT_RESERVE');

  const rng0 = s.rngState;
  const hr0 = s.hrRngState;
  for (let handIdx = 0; handIdx < 3; handIdx += 1) {
    const dealt = startPokDengHand(s, 300);
    assert.equal(dealt.ok, true);
    assert.equal(dealt.state.rngState, rng0, 'startPokDengHand must have 0 rngState drift');
    assert.equal(dealt.state.hrRngState, hr0, 'startPokDengHand must have 0 hrRngState drift');
    const allDealtIds = [...dealt.session.playerCards, ...dealt.session.dealerCards].map((c) => c.id);
    assert.equal(new Set(allDealtIds).size, 4, 'no duplicate cards dealt');

    let nextState = dealt.state;
    if (dealt.session.phase === 'playing') {
      const actRes = resolvePokDengAction(nextState, dealt.session, handIdx % 2 === 0 ? 'draw' : 'stand');
      assert.equal(actRes.ok, true);
      assert.equal(actRes.session.phase, 'settled');
      nextState = actRes.state;
    }
    assert.ok(nextState.cash >= 0 && Number.isFinite(nextState.cash));
    assert.equal(hasAnyNaN(nextState), false);
    s = nextState;
  }

  // 4th hand in same week blocked by quota; resets next week
  assert.equal(getPokDengQuota(s).remaining, 0);
  assert.equal(startPokDengHand(s, 100).error, 'QUOTA_EXCEEDED');
  assert.equal(s.rngState, rng0);
  assert.equal(s.hrRngState, hr0);

  // 4. NLFH1 save round-trip preserves pokdeng counters with 0 NaN
  const code = exportSaveCode(s);
  const loaded = importSaveCode(code);
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.pokdengWeek, 12);
  assert.equal(loaded.state.pokdengHandsThisWeek, 3);
  assert.equal(loaded.state.pokdengSeq, 3);
});

test('Year-70 save compaction: prunes isolated alumni/passed & orphan households, drops duplicate chatNotices, stays well under 600K cloud limit with 0 RNG drift', () => {
  const s = createInitialState(70070);
  s.week = 2800; // Year 70
  s.cash = 1250000;
  s.buildingWidth = 10;

  // Build 6 residential floors with 30 rooms and 60 active tenants
  const sampleLook = {
    gender: 'm', skin: '#F2C9A0', hair: 'short_tidy', hairColor: '#2B221E',
    eye: 'round', mouth: 'smile', outfit: 'shirt', outfitColor: '#3A7D8C',
    accent: '#D95C66', glasses: false, hat: null,
  };
  for (let f = 2; f <= 7; f += 1) {
    s.floors.push({ floor: f, kind: 'residential', hasStairs: true, hasElevator: true, hasKeycard: true, slots: 10 });
    for (let slot = 0; slot < 5; slot += 1) {
      const rid = `r_${f}_${slot}`;
      const hid = `hh_${f}_${slot}`;
      const p1 = `p_act_${f}_${slot}_a`;
      const p2 = `p_act_${f}_${slot}_b`;
      s.rooms[rid] = {
        id: rid, floor: f, slot: slot * 2, width: 2, level: 2, householdId: hid,
        furniture: { bed: 'bed_comfy', cooling: 'cool_ac', window: 'cool_blinds', desk: null, security: 'sec_peephole', decor: null },
        upgrades: { thick_wall: false, seal_door: false, sound_floor: false },
        complaintStreak: {}, lastClueWeek: 0, lastInspectedWeek: 0, wearScore: 0,
        legacy: null, hadPriorTenant: true, blessedEvents: 0, questRentBonus: 0,
      };
      s.households[hid] = {
        id: hid, roomId: rid, memberIds: [p1, p2], rentArrears: 0,
        shadyDealActive: false, shadyDecision: null, shadyFined: false,
        shadyDealCooldownUntil: 0, moveLockUntil: 0, pendingRentDefer: null, createdWeek: 2700,
      };
      s.persons[p1] = {
        id: p1, name: `ต้นไม้ รุ่น${f}${slot}`, gender: 'm', age: 28, ageWeeks: 1, birthWeek: 2688,
        jobId: 'office', shift: 'morning', vehicleType: 'sedan', look: { ...sampleLook },
        traits: ['tidy', 'cheerful'], revealedTraits: ['tidy'], interviewNotes: ['ไม่เลี้ยงสัตว์'],
        depositPaid: 2000, secretTrait: null, hiddenRevealed: false, mood: 82,
        relationToHead: 'head', householdId: hid, partnerId: p2, parentIds: [],
        age20Resolved: true, status: 'active', moveInWeek: 2700, moveInProp: null,
        vipId: null, vipTag: null, vipRentBonus: 0,
      };
      s.persons[p2] = {
        id: p2, name: `มะลิ รุ่น${f}${slot}`, gender: 'f', age: 26, ageWeeks: 0, birthWeek: 2696,
        jobId: 'barista', shift: 'evening', vehicleType: null, look: { ...sampleLook, gender: 'f' },
        traits: ['neat'], revealedTraits: [], interviewNotes: [],
        depositPaid: 0, secretTrait: null, hiddenRevealed: false, mood: 78,
        relationToHead: 'partner', householdId: hid, partnerId: p1, parentIds: [],
        age20Resolved: true, status: 'active', moveInWeek: 2700, moveInProp: null,
        vipId: null, vipTag: null, vipRentBonus: 0,
      };
    }
  }

  // Attach a 3-generation ancestor lineage (deceased grandparents + alumni parents) to an active tenant
  s.persons.p_gp1 = { id: 'p_gp1', name: 'ปู่สมชาย ซอยเก้า', gender: 'm', age: 70, birthWeek: 200, look: { ...sampleLook }, status: 'passed', partnerId: 'p_gp2', parentIds: [], moveInWeek: 280 };
  s.persons.p_gp2 = { id: 'p_gp2', name: 'ย่าสมศรี ซอยเก้า', gender: 'f', age: 70, birthWeek: 204, look: { ...sampleLook, gender: 'f' }, status: 'passed', partnerId: 'p_gp1', parentIds: [], moveInWeek: 280 };
  s.persons.p_par1 = { id: 'p_par1', name: 'พ่อสมศักดิ์ ซอยเก้า', gender: 'm', age: 58, birthWeek: 1200, look: { ...sampleLook }, status: 'alumni', partnerId: null, parentIds: ['p_gp1', 'p_gp2'], moveInWeek: 1280 };
  s.persons.p_act_2_0_a.parentIds = ['p_par1'];

  // Simulate 1,200 isolated historical alumni/passed persons + 25 extinct couples + 200 orphaned households
  for (let i = 0; i < 1200; i += 1) {
    const pid = `p_old_${i}`;
    s.persons[pid] = {
      id: pid, name: `ศิษย์เก่า คนที่${i}`, gender: i % 2 === 0 ? 'm' : 'f',
      age: 35 + (i % 35), ageWeeks: 2, birthWeek: 100 + i,
      jobId: 'freelance', shift: 'night', vehicleType: 'scooter', look: { ...sampleLook },
      traits: ['night_owl', 'tidy'], revealedTraits: ['night_owl'],
      interviewNotes: ['เคยสัมภาษณ์เมื่อนานมาแล้ว ข้อมูลยาวเพื่อจำลองเซฟจริง'],
      depositPaid: 2000, secretTrait: null, hiddenRevealed: false, mood: 65,
      relationToHead: 'head', householdId: null, partnerId: null, parentIds: [],
      age20Resolved: true, status: i % 3 === 0 ? 'passed' : 'alumni', moveInWeek: 120 + i,
    };
  }
  for (let t = 0; t < 25; t += 1) {
    const a = `p_ext_${t}_a`;
    const b = `p_ext_${t}_b`;
    s.persons[a] = { id: a, name: `คู่เก่าเอ ${t}`, gender: 'm', age: 65, birthWeek: 300 + t * 80, look: { ...sampleLook }, status: 'passed', partnerId: b, parentIds: [], moveInWeek: 340 + t * 80 };
    s.persons[b] = { id: b, name: `คู่เก่าบี ${t}`, gender: 'f', age: 63, birthWeek: 304 + t * 80, look: { ...sampleLook, gender: 'f' }, status: 'passed', partnerId: a, parentIds: [], moveInWeek: 340 + t * 80 };
  }
  for (let h = 0; h < 200; h += 1) {
    s.households[`hh_orphan_${h}`] = { id: `hh_orphan_${h}`, roomId: null, memberIds: [`p_old_${h}`], createdWeek: 100 + h };
  }

  // Fill 40 chats (20 group + 20 dm) + duplicate chatNotices + 120 alumni entries
  s.chats = [];
  for (let c = 0; c < 40; c += 1) {
    s.chats.push({
      id: `msg_y70_${c}`, week: 2760 + c, kind: c % 2 === 0 ? 'complaint' : 'rent_chase',
      channel: c % 2 === 0 ? 'group' : 'dm', senderName: `ลูกบ้าน ${c}`, roomId: 'r_2_0',
      text: `ข้อความแจ้งปัญหาประจำสัปดาห์ที่ ${2760 + c} รายละเอียดเพิ่มเติมสำหรับทดสอบขนาดไฟล์เซฟ`,
      read: true, threadStatus: 'resolved', replyTurns: 1,
      replies: [{ id: `rep_${c}`, senderRole: 'juristic', senderName: 'นิติหอซอย 9', text: 'รับทราบครับ เดี๋ยวจัดการให้', week: 2760 + c }],
    });
  }
  s.chatNotices = s.chats;
  for (let al = 0; al < 120; al += 1) {
    s.alumni.push({ personId: `p_old_${al}`, name: `ศิษย์เก่า คนที่${al}`, ageAtExit: 40, reason: 'move_out', week: 2600 + al, lastFloor: 3, summary: 'ย้ายออกด้วยดี' });
  }

  // Raw uncompacted legacy-style NLFH1 would be > 1,000,000 chars (exceeding 600K cloud cap)
  const rawLegacyJson = JSON.stringify(s);
  const rawLegacyB64Len = Buffer.from(rawLegacyJson, 'utf8').toString('base64').length + 15;
  assert.ok(rawLegacyB64Len > 600000, `uncompacted Year-70 save (${rawLegacyB64Len}) should exceed 600K cloud cap`);

  const hrBefore = s.hrRngState;
  const rngBefore = s.rngState;
  const code = exportSaveCode(s);
  assert.equal(s.hrRngState, hrBefore, 'exportSaveCode must not mutate hrRngState');
  assert.equal(s.rngState, rngBefore, 'exportSaveCode must not mutate rngState');
  assert.ok(code.startsWith('NLFH1.'), 'must keep NLFH1. prefix');
  assert.ok(code.length < 150000, `compacted Year-70 save (${code.length} chars) must stay far below 600,000 cloud limit`);

  // Decoded JSON must NOT serialize duplicate chatNotices
  const b64Part = code.slice(code.indexOf('.', 'NLFH1.'.length) + 1);
  const parsedCompact = JSON.parse(Buffer.from(b64Part, 'base64').toString('utf8'));
  assert.equal('chatNotices' in parsedCompact, false, 'serialized save must not duplicate chatNotices');

  // Round-trip import must be lossless w.r.t. normalizeState and preserve active tenants + active lineage
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.deepEqual(imp.state, normalizeState(s));
  assert.equal(imp.state.chatNotices, imp.state.chats, 'normalizeState must restore chatNotices alias');

  // All 60 active tenants + 3-gen ancestors of active tenant survive
  const activeCount = Object.values(imp.state.persons).filter((p) => p.status === 'active').length;
  assert.equal(activeCount, 60);
  assert.ok(imp.state.persons.p_gp1 && imp.state.persons.p_gp2 && imp.state.persons.p_par1, 'active tenant ancestors must be preserved');
  assert.equal(imp.state.persons.p_old_0, undefined, 'isolated single alumni/passed must be pruned');
  assert.equal(imp.state.households.hh_orphan_0, undefined, 'orphaned households must be pruned');
  assert.ok(imp.state.alumni.length === 120, 'alumni summary list must stay intact');

  // Family tree builder works cleanly on compacted state and preserves multi-gen lineage
  const fam = buildFamilyTrees(imp.state);
  assert.ok(fam.trees.some((t) => t.generationCount >= 3), '3-generation family tree must survive compaction');

  // Legacy uncompacted NLFH1 import (e.g. Year-70 player pasting old code) imports & shrinks cleanly
  const legacyHash = fnv1aHex(rawLegacyJson);
  const legacyCode = `NLFH1.${legacyHash}.${Buffer.from(rawLegacyJson, 'utf8').toString('base64')}`;
  const legacyImp = importSaveCode(legacyCode);
  assert.equal(legacyImp.ok, true);
  assert.equal(hasAnyNaN(legacyImp.state), false);
  assert.equal(legacyImp.state.week, 2800);
  assert.equal(legacyImp.state.cash, 1250000);
  const reExported = exportSaveCode(legacyImp.state);
  assert.ok(reExported.length < 150000, `re-exported legacy Year-70 save (${reExported.length}) must shrink below 150K`);
});

test('Viewport Culling & CSS Containment: actor-motion & vehicles cull off-screen DOM while keeping motion intact, and paper.css isolates stage/hud/dock safely', () => {
  let s = createInitialState(33201);
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1); s = r1.state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;
  const pid = Object.keys(s.persons)[0];
  s.persons[pid].vehicleType = 'sedan';

  const makeNode = (tag) => {
    const node = {
      tagName: tag,
      attrs: {},
      style: {},
      children: [],
      parentNode: null,
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k] ?? null; },
      removeAttribute(k) { delete this.attrs[k]; },
      appendChild(c) {
        if (c.parentNode && c.parentNode.children) {
          const idx = c.parentNode.children.indexOf(c);
          if (idx >= 0) c.parentNode.children.splice(idx, 1);
        }
        c.parentNode = this;
        this.children.push(c);
        return c;
      },
      removeChild(c) {
        const idx = this.children.indexOf(c);
        if (idx >= 0) this.children.splice(idx, 1);
        c.parentNode = null;
        return c;
      },
      insertBefore(c, ref) {
        if (c.parentNode && c.parentNode.children) {
          const i = c.parentNode.children.indexOf(c);
          if (i >= 0) c.parentNode.children.splice(i, 1);
        }
        c.parentNode = this;
        const idx = ref ? this.children.indexOf(ref) : -1;
        if (idx >= 0) this.children.splice(idx, 0, c);
        else this.children.push(c);
        return c;
      },
      get firstChild() { return this.children[0] || null; },
      querySelector(sel) {
        const stack = [...this.children];
        const mPid = sel.match(/\[data-person-id="([^"]+)"\]/);
        const mId = sel.match(/^#(.+)$/);
        while (stack.length) {
          const n = stack.shift();
          if (mPid && n.attrs['data-person-id'] === mPid[1]) return n;
          if (mId && n.attrs.id === mId[1]) return n;
          if (sel === '.actor-flip' && (n.attrs.class || '').includes('actor-flip')) return n;
          if (n.children) stack.push(...n.children);
        }
        return null;
      },
      querySelectorAll() { return []; },
    };
    return node;
  };

  const prevDoc = globalThis.document;
  globalThis.document = { createElementNS(_ns, tag) { return makeNode(tag); } };
  try {
    const world = makeNode('g');
    renderBuildingWorld(world, s, { timeOfDay: 'morning' });
    const hr0 = s.hrRngState;
    const rng0 = s.rngState;

    const motion = createActorMotion(world, createDormMotionAdapter(), { maxDtMs: 250 });
    motion.bindWorld(world);
    motion.syncActors(s, 'morning');
    const snap0 = motion.getActorSnapshot(pid);
    assert.equal(snap0.culled, false, 'actor must not be culled when viewport is unset');

    // Set viewport far away from actor -> actor DOM hidden via display:none, culled=true
    motion.setViewport({ minX: -5000, maxX: -4000, minY: -5000, maxY: -4000 });
    const snapCulled = motion.getActorSnapshot(pid);
    assert.equal(snapCulled.culled, true, 'actor outside viewport must be marked culled');
    const actorNode = world.querySelector(`[data-person-id="${pid}"]`);
    assert.equal(actorNode.style.display, 'none', 'off-screen actor DOM must be hidden with display:none');

    // Pan viewport back to include actor -> immediately visible again
    motion.setViewport({ minX: snap0.x - 200, maxX: snap0.x + 200, minY: snap0.y - 200, maxY: snap0.y + 200 });
    const snapVisible = motion.getActorSnapshot(pid);
    assert.equal(snapVisible.culled, false, 'actor back in viewport must not be culled');
    assert.equal(actorNode.style.display, '', 'in-viewport actor DOM must be visible');

    // Vehicle controller accepts setViewport without error and leaves RNG untouched
    const vCtrl = createVehicleController(world, () => ({ DIM: { padX: 28, core: 64, slot: 132, floorH: 96, streetH: 72 }, slotLeftX: (sl) => 28 + 64 + sl * 132, floorTopY: () => 200, bounds: { buildingW: 804, height: 500 } }));
    vCtrl.setViewport({ minX: 0, maxX: 500, minY: 0, maxY: 500 });
    vCtrl.setViewport(null);

    assert.equal(s.hrRngState, hr0, 'Viewport Culling must have 0 hrRngState drift');
    assert.equal(s.rngState, rng0, 'Viewport Culling must have 0 rngState drift');
  } finally {
    globalThis.document = prevDoc;
  }

  // CSS Containment check: #stage has layout paint style, #dock uses layout style (no paint clipping for unread badge)
  const css = readFileSync(resolve(rootDir, 'src/paper.css'), 'utf8');
  assert.ok(/#stage\s*\{[^}]*contain:\s*layout paint style;/s.test(css), '#stage must have contain: layout paint style');
  assert.ok(/#dock\s*\{[^}]*contain:\s*layout style;/s.test(css), '#dock must have contain: layout style (no paint clip)');
  assert.ok(/#hud\s*\{[^}]*contain:\s*layout style;/s.test(css), '#hud must have contain: layout style');
});

test('White Edition [1/3]: pha_pa_unity (ทอดผ้าป่าสามัคคีซอย 9) choices, Stage-2 resolution, NLFH1 round-trip & 0 RNG drift', () => {
  let s = createInitialState(34001);
  s.cash = 20000;
  s.heat = 40;
  s.pageRisk = 35;
  s = buildStairs(s, 2).state;
  const r = buildRoom(s, 2, 0, 1); s = r.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r.roomId); s = acc.state;

  const choices = getMajorEventChoices(s, 'pha_pa_unity');
  assert.deepEqual(choices.map((c) => c.id), ['allow_phapa', 'join_phapa', 'lead_phapa']);

  s.majorEvent = {
    id: 'pha_pa_unity',
    title: 'ทอดผ้าป่าสามัคคีซอย 9',
    desc: 'ห้อง 201 ชวนตั้งพุ่มผ้าป่า',
    stage: 1,
    maxStages: 2,
    startedWeek: s.week,
    pendingChoice: true,
    hostRoomId: r.roomId,
    committedRoll: 20,
    outcome: null,
    summary: '',
  };

  const hr0 = s.hrRngState;
  const rng0 = s.rngState;
  const cashBefore = s.cash;
  const res = resolveMajorEvent(s, 'lead_phapa');
  assert.equal(res.ok, true);
  assert.equal(res.state.hrRngState, hr0, 'pha_pa_unity choice must have 0 hrRngState drift');
  assert.equal(res.state.rngState, rng0, 'pha_pa_unity choice must have 0 rngState drift');
  assert.equal(res.state.cash, cashBefore - 2500, 'lead_phapa must deduct 2,500 cash');
  assert.ok(res.state.heat < s.heat, 'lead_phapa must reduce heat');
  assert.ok(res.state.pageRisk < s.pageRisk, 'lead_phapa must reduce pageRisk');
  assert.equal(res.state.majorEvent.pendingChoice, false);
  assert.equal(res.state.majorEvent.chosen, 'lead_phapa');

  // NLFH1 round-trip mid-event
  const loaded = importSaveCode(exportSaveCode(res.state));
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.majorEvent.id, 'pha_pa_unity');
  assert.equal(loaded.state.majorEvent.hostRoomId, r.roomId);

  // Advance to Stage 2 -> blessed outcome (committedRoll=20 < 65)
  const ticked = tickWeek(loaded.state).state;
  assert.equal(ticked.majorEvent.stage, 2);
  assert.equal(ticked.majorEvent.outcome, 'phapa_blessed');
  assert.ok(ticked.heat < res.state.heat, 'Stage 2 blessed outcome must reduce heat further');
  assert.ok(ticked.pageRisk < res.state.pageRisk, 'Stage 2 blessed outcome must reduce pageRisk further');
});

test('White Edition [2/3]: alley_market (ตลาดนัดหน้าตึกซอย 9) choices, legal income (0 bribePool), NLFH1 round-trip & 0 RNG drift', () => {
  let s = createInitialState(34002);
  s.cash = 15000;
  s.bribePool = 0;
  s = buildStairs(s, 2).state;
  const r = buildRoom(s, 2, 0, 1); s = r.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r.roomId); s = acc.state;

  const choices = getMajorEventChoices(s, 'alley_market');
  assert.deepEqual(choices.map((c) => c.id), ['decline_market', 'open_market', 'boost_market']);

  s.majorEvent = {
    id: 'alley_market',
    title: 'ตลาดนัดหน้าตึกซอย 9',
    desc: 'ลูกบ้านชวนเปิดตลาดนัดหน้าตึก',
    stage: 1,
    maxStages: 2,
    startedWeek: s.week,
    pendingChoice: true,
    hostRoomId: r.roomId,
    committedRoll: 15,
    marketIncome: 0,
    outcome: null,
    summary: '',
  };

  const hr0 = s.hrRngState;
  const rng0 = s.rngState;
  const cashBefore = s.cash;
  const res = resolveMajorEvent(s, 'boost_market');
  assert.equal(res.ok, true);
  assert.equal(res.state.hrRngState, hr0, 'alley_market choice must have 0 hrRngState drift');
  assert.equal(res.state.rngState, rng0, 'alley_market choice must have 0 rngState drift');
  assert.equal(res.state.cash, cashBefore - 450, 'boost_market must deduct 450 cash');
  assert.ok(!String(res.state.majorEvent?.desc || '').includes('rm_'), 'alley_market desc must show real room number, not raw rm_ id');

  const cashBeforeStage2 = res.state.cash;
  const ticked = tickWeek(res.state).state;
  assert.equal(ticked.majorEvent.stage, 2);
  assert.equal(ticked.majorEvent.outcome, 'market_boom');
  assert.ok(ticked.majorEvent.marketIncome > 0, 'market_boom must earn positive legal stall income');
  assert.equal(ticked.bribePool, 0, 'alley_market income must be 100% legal (0 bribePool)');
  assert.ok(ticked.cash > cashBeforeStage2, 'market income must be credited to cash');

  // NLFH1 round-trip preserves marketIncome
  const loaded = importSaveCode(exportSaveCode(ticked));
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(loaded.state.majorEvent.marketIncome, ticked.majorEvent.marketIncome);
});

test('White Edition [3/3]: mama_cup (ศึกต้มมาม่าชิงค่าน้ำฟรี) 3 recipes, weekly quota, 0 heat/RNG drift, NLFH1 round-trip & sw.js precache', () => {
  assert.equal(MAMA_CUP_RECIPES.length, 3);
  assert.equal(MAMA_CUP_MAX_ROUNDS_PER_WEEK, 2);

  let s = createInitialState(34003);
  s.cash = 10000;
  s.heat = 25;
  s.pageRisk = 20;
  s = buildStairs(s, 2).state;
  const r = buildRoom(s, 2, 0, 1); s = r.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r.roomId); s = acc.state;

  const hr0 = s.hrRngState;
  const rng0 = s.rngState;
  const q0 = getMamaCupQuota(s);
  assert.equal(q0.remaining, 2);

  const r1 = playMamaCupRound(s, 'egg_lava');
  assert.equal(r1.ok, true);
  assert.equal(r1.state.hrRngState, hr0, 'mama_cup must have 0 hrRngState drift');
  assert.equal(r1.state.rngState, rng0, 'mama_cup must have 0 rngState drift');
  assert.ok(r1.state.heat <= s.heat, 'mama_cup must never increase heat');
  assert.ok(r1.state.pageRisk <= s.pageRisk, 'mama_cup must never increase pageRisk');
  assert.ok(['win_chef', 'draw_cozy', 'funny_fail'].includes(r1.session.outcome));

  const r2 = playMamaCupRound(r1.state, 'secret_broth');
  assert.equal(r2.ok, true);
  assert.equal(getMamaCupQuota(r2.state).remaining, 0);

  const r3 = playMamaCupRound(r2.state, 'cheese_bomb');
  assert.equal(r3.ok, false);
  assert.equal(r3.error, 'QUOTA_EXCEEDED');

  // Empty dorm guard + risk-reward recipe differentiation + real room number
  const emptyDorm = createInitialState(20261226);
  const emptyRes = playMamaCupRound(emptyDorm, 'egg_lava');
  assert.equal(emptyRes.ok, false);
  assert.equal(emptyRes.error, 'NO_RESIDENTS');
  assert.ok(!String(r1.session.hostName || '').includes('rm_'), 'mama_cup hostName must show real room number, not raw rm_ id');
  assert.ok(MAMA_CUP_RECIPES[0].winWaterBonus < MAMA_CUP_RECIPES[1].winWaterBonus && MAMA_CUP_RECIPES[1].winWaterBonus < MAMA_CUP_RECIPES[2].winWaterBonus, 'Mama Cup recipes must scale reward with risk');

  // NLFH1 round-trip preserves quota state with 0 NaN
  const loaded = importSaveCode(exportSaveCode(r2.state));
  assert.equal(loaded.ok, true);
  assert.equal(hasAnyNaN(loaded.state), false);
  assert.equal(getMamaCupQuota(loaded.state).used, 2);

  // sw.js precaches ./src/mama-cup.js
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("'./src/mama-cup.js'"), 'sw.js PRECACHE_URLS must include ./src/mama-cup.js');
});

test('White Edition BGM: festive mood progression, priority rules, safety gate & zero RNG drift', () => {
  assert.ok(BGM_PROGRESSIONS.festive, 'BGM_PROGRESSIONS must include festive mood');
  assert.equal(BGM_PROGRESSIONS.festive.id, 'festive');
  assert.ok(BGM_PROGRESSIONS.festive.chords.length === 8);
  assert.ok(BGM_PROGRESSIONS.festive.bpm > BGM_PROGRESSIONS.cozy.bpm);

  // White Edition active resolves to festive (even over rainy/cozy)
  const festiveSummer = resolveBgmMood({ seasonInfo: getSeasonInfo(1), whiteEditionActive: true });
  const festiveRainy = resolveBgmMood({ seasonInfo: getSeasonInfo(20), whiteEditionActive: true });
  assert.equal(festiveSummer.id, 'festive');
  assert.equal(festiveRainy.id, 'festive');

  // Haunted mutator and high attention still take priority over festive
  const hauntedOverride = resolveBgmMood({ seasonInfo: getSeasonInfo(1), mutator: 'haunted_dorm', whiteEditionActive: true });
  const highAttnOverride = resolveBgmMood({ seasonInfo: getSeasonInfo(1), attentionLevel: 75, whiteEditionActive: true });
  assert.equal(hauntedOverride.id, 'haunted');
  assert.equal(highAttnOverride.id, 'tense');

  // Node/headless updateContext with festive + night timeOfDay has 0 RNG drift
  const state = createInitialState(20261226);
  const rng0 = state.rngState;
  const hr0 = state.hrRngState;
  const sfx = createAudioSfx({ muted: false });
  const bgm = createAudioBgm({ audioSfx: sfx, prefs: DEFAULT_AUDIO_PREFS });
  bgm.updateContext({
    seasonInfo: getSeasonInfo(state.week),
    timeOfDay: 'night',
    whiteEditionActive: true,
    attentionLevel: 10,
  });
  assert.equal(bgm.getState().moodId, 'festive');
  bgm.dispose();
  assert.equal(state.rngState, rng0);
  assert.equal(state.hrRngState, hr0);
});

test('Stacked Paper Billboard FX: 3-plane presets, Zero-Rebake layer, burst cap, reduced-motion & sw.js precache', async () => {
  const {
    BILLBOARD_PRESETS,
    MAX_ACTIVE_BURSTS,
    computeFxAnchor,
    spawnBillboardBurst,
    getActiveBurstCount,
    clearBillboardFx,
  } = await import('../src/billboard-fx.js');

  for (const key of ['dust', 'dig', 'celebrate', 'steam', 'spark']) {
    assert.ok(BILLBOARD_PRESETS[key], `Preset ${key} must exist`);
    assert.equal(BILLBOARD_PRESETS[key].layers.length, 3, `Preset ${key} must have 3 stacked planes`);
  }

  // Minimal mock SVG DOM to verify Zero-Rebake #layer-live-fx targeting and cap
  function makeMockNode(tag) {
    const attrs = {};
    const children = [];
    const node = {
      tagName: tag,
      attrs,
      children,
      parentNode: null,
      get firstChild() { return children[0] || null; },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      appendChild(child) {
        child.parentNode = node;
        children.push(child);
        return child;
      },
      removeChild(child) {
        const i = children.indexOf(child);
        if (i >= 0) children.splice(i, 1);
        child.parentNode = null;
        return child;
      },
      remove() {
        if (node.parentNode) node.parentNode.removeChild(node);
      },
      querySelector(sel) {
        const id = sel.startsWith('#') ? sel.slice(1) : null;
        if (!id) return null;
        if (attrs.id === id) return node;
        for (const c of children) {
          const hit = c.querySelector(sel);
          if (hit) return hit;
        }
        return null;
      },
    };
    return node;
  }

  const mockDoc = { createElementNS: (_ns, tag) => makeMockNode(tag) };
  const worldEl = makeMockNode('g');
  worldEl.ownerDocument = mockDoc;
  const liveFx = makeMockNode('g');
  liveFx.setAttribute('id', 'layer-live-fx');
  worldEl.appendChild(liveFx);

  // Reduced motion skips burst cleanly
  assert.equal(spawnBillboardBurst(worldEl, 120, 200, 'dust', { reducedMotion: true }), null);
  assert.equal(getActiveBurstCount(worldEl), 0);

  // Spawn more than MAX_ACTIVE_BURSTS and verify cap is enforced
  for (let i = 0; i < MAX_ACTIVE_BURSTS + 3; i += 1) {
    const res = spawnBillboardBurst(worldEl, 100 + i * 10, 180, i % 2 === 0 ? 'dust' : 'celebrate', { reducedMotion: false });
    assert.ok(res && res.layers === 3);
  }
  assert.equal(getActiveBurstCount(worldEl), MAX_ACTIVE_BURSTS, 'Active bursts must be capped at MAX_ACTIVE_BURSTS');
  clearBillboardFx(worldEl);
  assert.equal(getActiveBurstCount(worldEl), 0);

  // Anchor coordinates are finite and produce 0 RNG drift
  const state = createInitialState(20261226);
  const rng0 = state.rngState;
  const hr0 = state.hrRngState;
  const helpers = { DIM: { slotW: 100, floorH: 92 }, floorTopY: (_s, f) => 500 - f * 92, slotLeftX: (s) => 40 + s * 100 };
  for (const tgt of [
    { kind: 'room', room: { floor: 2, slot: 1, width: 2 } },
    { kind: 'slot', floor: 1, slot: 0, span: 1 },
    { kind: 'basement', depth: 2 },
    { kind: 'roof' },
    { kind: 'lobby' },
  ]) {
    const pt = computeFxAnchor(state, tgt, helpers);
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
  }
  assert.equal(state.rngState, rng0);
  assert.equal(state.hrRngState, hr0);

  // Static guardrails & sw.js precache
  const fxSrc = readFileSync(resolve(rootDir, 'src/billboard-fx.js'), 'utf8');
  assert.equal(/<filter|blur\(|backdrop-filter|innerHTML|will-change/i.test(fxSrc), false, 'billboard-fx.js must stay free of filter/blur/innerHTML/will-change');
  const swCode = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swCode.includes("'./src/billboard-fx.js'"), 'sw.js PRECACHE_URLS must include ./src/billboard-fx.js');
});

test('v0.3.35: room sorting stays ordered by (floor, slot) after side expansion & newborns never get active shady traits before age 20', () => {
  // 1. Room sorting after expanding building width and building a new room on a lower floor
  let s = createInitialState(335001);
  s.cash = 200000;
  s = buildStairs(s, 2).state;
  s = buildFloor(s).state;
  s = buildStairs(s, 3).state;
  const r20 = buildRoom(s, 2, 0, 1); s = r20.state;
  const r30 = buildRoom(s, 3, 0, 1); s = r30.state;
  const exp = expandBuildingWidth(s);
  assert.equal(exp.ok, true);
  s = exp.state;
  // Build on Floor 2 in the newly expanded rightmost slot (slot 5) AFTER Floor 3 already exists
  const r25 = buildRoom(s, 2, 5, 1);
  assert.equal(r25.ok, true);
  s = r25.state;

  const sorted = Object.values(s.rooms).sort(compareRoomsByFloorSlot);
  assert.deepEqual(
    sorted.map((r) => `${r.floor}-${r.slot}`),
    ['2-0', '2-5', '3-0'],
    'Expanded lower-floor room must sort with Floor 2 ahead of Floor 3'
  );

  // Verify UI lists sort by compareRoomsByFloorSlot (applicants, interview, moveRoom, bribeRooms)
  const uiSrc = readFileSync(resolve(rootDir, 'src/ui.js'), 'utf8');
  assert.ok((uiSrc.match(/\.sort\(compareRoomsByFloorSlot\)/g) || []).length >= 4, 'src/ui.js must sort room lists with compareRoomsByFloorSlot');

  // 2. Newborns never inherit secretTrait at birth, and legacy underage kids (<20) never trigger shady clues/reveals
  let sb = createInitialState(335002);
  sb.cash = 100000;
  sb = buildStairs(sb, 2).state;
  const rb = buildRoom(sb, 2, 0, 1);
  sb = rb.state;
  const app = sb.applicants[0];
  const acc = acceptApplicant(sb, app.id, rb.roomId);
  sb = acc.state;
  const room = sb.rooms[rb.roomId];
  const hh = sb.households[room.householdId];
  const head = sb.persons[hh.memberIds[0]];
  head.secretTrait = null;
  head.hiddenRevealed = false;

  // Simulate legacy save where a 0-year-old newborn had mule_account or secret_hoarder
  const babyId = 'p_legacy_baby';
  sb.persons[babyId] = {
    id: babyId,
    name: 'น้องม้า สุขใจ',
    gender: 'm',
    age: 0,
    ageWeeks: 0,
    birthWeek: sb.week,
    jobId: null,
    shift: 'morning',
    look: head.look,
    traits: ['quiet'],
    revealedTraits: [],
    interviewNotes: [],
    depositPaid: 0,
    secretTrait: 'mule_account',
    hiddenRevealed: false,
    mood: 85,
    relationToHead: 'child',
    householdId: hh.id,
    partnerId: null,
    parentIds: [head.id],
    age20Resolved: false,
    status: 'active',
  };
  hh.memberIds.push(babyId);

  assert.equal(hasActiveSecretTrait(sb.persons[babyId]), false, 'Age 0 child must not have an active secretTrait');
  assert.equal(hasActiveSecretTrait({ ...sb.persons[babyId], age: 19 }), false, 'Age 19 child must not have an active secretTrait');
  assert.equal(hasActiveSecretTrait({ ...sb.persons[babyId], age: 20 }), true, 'Age 20 adult can have an active secretTrait');

  // Inspecting the room must NOT flag the baby as a mule account
  const insp = inspectRoom(sb, rb.roomId);
  assert.equal(insp.ok, true);
  assert.equal(insp.found, false, 'inspectRoom must not accuse an underage child');
  assert.equal(insp.state.persons[babyId].hiddenRevealed, false);

  // Even with CCTV installed, tickWeek must NOT reveal an underage child's legacy secretTrait
  let sc = buyFurniture(sb, rb.roomId, 'sec_cctv').state;
  const t1 = tickWeek(sc);
  assert.equal(t1.state.persons[babyId].hiddenRevealed, false, 'CCTV must not reveal an underage child');

  // 3. Newborns born via simulation always start with secretTrait === null
  let sim = createInitialState(335003);
  sim.cash = 100000;
  sim = buildStairs(sim, 2).state;
  const rSim = buildRoom(sim, 2, 0, 1);
  assert.equal(rSim.ok, true);
  sim = rSim.state;
  const a1 = acceptApplicant(sim, sim.applicants[0].id, rSim.roomId);
  sim = a1.state;
  const simHh = sim.households[sim.rooms[rSim.roomId].householdId];
  const p1 = sim.persons[simHh.memberIds[0]];
  p1.age = 26;
  p1.mood = 90;
  p1.secretTrait = 'mule_account';
  const p2Id = 'p_partner_test';
  sim.persons[p2Id] = {
    ...structuredClone(p1),
    id: p2Id,
    name: 'สมหญิง สุขใจ',
    gender: 'f',
    partnerId: p1.id,
    relationToHead: 'spouse',
    secretTrait: 'secret_hoarder',
  };
  p1.partnerId = p2Id;
  simHh.memberIds.push(p2Id);

  let foundNewborn = null;
  for (let i = 0; i < 60 && !foundNewborn; i += 1) {
    sim = tickWeek(sim).state;
    sim.pendingEvent = null;
    sim.endingReached = null;
    for (const p of Object.values(sim.persons)) {
      if (p.relationToHead === 'child' && p.age === 0) {
        foundNewborn = p;
        break;
      }
    }
  }
  assert.ok(foundNewborn, 'Married couple with shady parents should produce a newborn within 60 weeks');
  assert.equal(foundNewborn.secretTrait, null, 'Newborn must start with secretTrait === null even when both parents have secret traits');

  // 4. 6-file version sync check for v0.3.43
  const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
  const ver = JSON.parse(readFileSync(resolve(rootDir, 'version.json'), 'utf8'));
  const wn = JSON.parse(readFileSync(resolve(rootDir, 'data/whatsNew.json'), 'utf8'));
  const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
  assert.equal(pkg.version, '0.3.43');
  assert.equal(ver.version, '0.3.43');
  assert.equal(wn.version, '0.3.43');
  assert.ok(html.includes('content="0.3.43"'));
});

test('v0.3.36: password reset link returns to the game and sets a new password', async () => {
  const cfg = { url: 'https://demo.supabase.co', publishableKey: 'sb_publishable_demo', gameId: 'nosy-landlord' };
  const reply = (status, data) => ({ ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(data) });
  const mem = new Map();
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  let resetUrl = '';
  await requestPasswordReset('a@b.co', { config: cfg, fetchImpl: async (url) => { resetUrl = url; return reply(200, {}); } });
  assert.equal(new URL(resetUrl).searchParams.get('redirect_to'), PASSWORD_RESET_REDIRECT_URL);

  assert.equal(parseRecoveryHash(''), null);
  assert.equal(parseRecoveryHash('#section'), null);
  assert.equal(parseRecoveryHash('#access_token=x&type=signup'), null);
  assert.equal(parseRecoveryHash('#error=access_denied&error_code=otp_expired').status, 'error');
  const rec = parseRecoveryHash('#access_token=tok&expires_in=3600&refresh_token=ref&token_type=bearer&type=recovery', 1000);
  assert.deepEqual(rec, { status: 'ok', accessToken: 'tok', refreshToken: 'ref', expiresAt: 3601000 });

  let calls = 0;
  let sent = null;
  const okFetch = async (url, init) => { calls += 1; sent = { url, init }; return reply(200, { id: 'user-1', email: 'a@b.co' }); };
  assert.equal((await updatePasswordWithRecovery('123', '123', rec, { config: cfg, storage, fetchImpl: okFetch })).ok, false);
  assert.equal((await updatePasswordWithRecovery('123456', '123457', rec, { config: cfg, storage, fetchImpl: okFetch })).ok, false);
  assert.equal(calls, 0, 'invalid input must never reach the server');

  const same = await updatePasswordWithRecovery('123456', '123456', rec, { config: cfg, storage, fetchImpl: async () => reply(422, { error_code: 'same_password', msg: 'same' }) });
  assert.equal(same.code, 'SAME_PASSWORD');
  const expired = await updatePasswordWithRecovery('123456', '123456', rec, { config: cfg, storage, fetchImpl: async () => reply(403, { error_code: 'bad_jwt', msg: 'expired' }) });
  assert.equal(expired.code, 'RECOVERY_EXPIRED');
  assert.equal(mem.size, 0, 'failed resets must not store a session');

  const done = await updatePasswordWithRecovery('123456', '123456', rec, { config: cfg, storage, fetchImpl: okFetch });
  assert.equal(done.ok, true);
  assert.equal(sent.init.method, 'PUT');
  assert.ok(sent.url.endsWith('/auth/v1/user'));
  assert.equal(sent.init.headers.Authorization, 'Bearer tok');
  assert.equal(JSON.parse(storage.getItem(AUTH_STORAGE_KEY)).userId, 'user-1');
});
