import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function readText(rel) {
  return readFileSync(resolve(rootDir, rel), 'utf8');
}

test('UX/UI Guard [1/5]: Zero Blur / backdrop-filter across all CSS files', () => {
  for (const rel of ['src/paper.css', 'src/core/paper-base.css']) {
    const css = readText(rel);
    assert.equal(/backdrop-filter\s*:/i.test(css), false, `${rel} must not use backdrop-filter`);
    assert.equal(/filter\s*:\s*[^;]*blur\s*\(/i.test(css), false, `${rel} must not use filter: blur()`);
  }
});

test('UX/UI Guard [2/5]: Zero OS Emoji in UI source, index.html, whatsNew.json, and chats.json', () => {
  const emojiRe = /\p{Extended_Pictographic}/u;
  for (const rel of ['index.html', 'src/ui.js', 'data/whatsNew.json', 'data/chats.json']) {
    const src = readText(rel);
    const m = src.match(emojiRe);
    assert.equal(m, null, `${rel} must not contain OS Emoji (found: ${m ? m[0] : ''})`);
  }
});

test('UX/UI Guard [3/5]: Toast layer outside modal, vertical Zoom order (+/home/-), and PokDeng 26px icon', () => {
  const html = readText('index.html');
  const dialogIdx = html.indexOf('<dialog id="sheet"');
  const toastIdx = html.indexOf('<div id="toast"');
  assert.ok(dialogIdx > 0 && toastIdx > dialogIdx, '#toast must sit outside #app and after <dialog id="sheet">');
  assert.ok(/id="toast"[^>]*class="[^"]*\btoast-layer\b/.test(html), '#toast must carry .toast-layer');

  const zoomInIdx = html.indexOf('data-act="zoomIn"');
  const zoomResetIdx = html.indexOf('data-act="zoomReset"');
  const zoomOutIdx = html.indexOf('data-act="zoomOut"');
  assert.ok(zoomInIdx > 0 && zoomInIdx < zoomResetIdx && zoomResetIdx < zoomOutIdx, '#zoom buttons must be ordered zoomIn -> zoomReset -> zoomOut');

  const iconsSrc = readText('src/ui-icons.js');
  assert.ok(/pokdeng\s*:\s*\(g\)\s*=>/.test(iconsSrc), 'ui-icons.js must define pokdeng fanned-cards icon');
  assert.ok(/star_empty\s*:\s*\(g\)\s*=>/.test(iconsSrc), 'ui-icons.js must define star_empty icon');
});

test('UX/UI Guard [4/5]: #02 HUD 2-row compact, #29 What\'s New header/banner/badges, #15-#16 sticker & week sync', () => {
  const uiSrc = readText('src/ui.js');
  const mainSrc = readText('src/main.js');

  // #02 HUD & Title & Guide & Dock
  assert.equal(uiSrc.includes("class: 'time-bar-wrap'"), false, '#02 HUD must collapse 3rd time-bar row into row 1');
  assert.equal(uiSrc.includes("'data-act': 'openDonate'"), false, '#02 HUD must remove heart donate button from main HUD');
  assert.ok(uiSrc.includes("class: 'title-ghost-btn'") && uiSrc.includes("'เลี้ยงกาแฟ'"), '#01 Title screen must provide donate/support button in bottom sub-row');
  assert.ok(uiSrc.includes('guide-coach-slim'), '#02 Guide coach must use compact .guide-coach-slim banner');
  assert.ok(uiSrc.includes("createUiIcon(iconName, 24, 'dock-svg-icon')"), '#02 Dock icons must be 24x24px');

  // #29 What's New
  assert.ok(uiSrc.includes('titleEl.textContent = `อัปเดต v${verStr}`'), '#29 header must use short version title');
  assert.ok(uiSrc.includes('wn-patch-banner') && uiSrc.includes('wn-badge') && uiSrc.includes('wn-cta-btn'), '#29 must render patch banner, category badges, and teal CTA');

  // #15-#16 Chat LINE
  assert.ok(uiSrc.includes('chat-sticker-wrap') && uiSrc.includes("viewBox: '0 0 96 96'"), '#15-#16 sticker must be 96x96 die-cut SVG in .chat-sticker-wrap');
  assert.ok(uiSrc.includes('chat-scroll-area') && uiSrc.includes('chat-rich-footer'), '#15-#16 must apply iOS scroll/safe-area classes');
  assert.ok(uiSrc.includes("createUiIcon('pokdeng', 26)"), '#15-#16 Rich Menu must use 26px pokdeng card icon');
  assert.ok(uiSrc.includes('if (repWeek > 0 && repWeek !== lastRenderedWeek)'), '#15-#16 must emit week capsule when reply occurs in a newer week');
  assert.ok(mainSrc.includes('toast-pill') && mainSrc.includes('showPopover'), 'main.js must render .toast-pill in top-layer .toast-layer');
});

test('UX/UI Guard [5/5]: #07-#11 Building 5-tab single-row bar, segmented zones, staff avatars, bulk cards, compact rename', () => {
  const uiSrc = readText('src/ui.js');
  const mainSrc = readText('src/main.js');

  assert.ok(uiSrc.includes("class: 'bldg-tabs'") && uiSrc.includes('class: `bldg-tab'), '#07-#11 must use single-row .bldg-tabs');
  assert.ok(uiSrc.includes('effect-chips') && uiSrc.includes('bldg-event-btn'), '#07 must split big event effects into chips and use gold .btn-action');
  assert.ok(uiSrc.includes('bldg-zone-segmented') && uiSrc.includes('ul.reason === summary.reason'), '#08 must use 1-row segmented zones and deduplicate lock banner');
  assert.ok(uiSrc.includes('rating-stars-row') && uiSrc.includes('staff-avatar-frame') && uiSrc.includes('btn btn-danger'), '#09 must show 5 SVG stars, danger boost button, and 44x44 staff avatars');
  assert.ok(uiSrc.includes('bulk-item-strip') && uiSrc.includes('selectBulkItemCard'), '#10 must use horizontal item cards instead of raw <select>');
  assert.equal(uiSrc.includes("id: 'bulk-item-select'"), false, '#10 must remove raw <select id="bulk-item-select">');
  assert.ok(uiSrc.includes('dorm-name-bar') && uiSrc.includes('toggleDormNameEditor'), '#11 must collapse dorm rename bar by default');
  assert.ok(mainSrc.includes("act === 'selectBulkItemCard'") && mainSrc.includes("act === 'toggleDormNameEditor'"), 'main.js must handle bulk card selection and dorm rename toggle');
});

test('UX/UI Round 2 [6/8]: #03 Account zero-baht fix & net box + #04 Scrutiny 75% threshold meter & kv-rows', () => {
  const uiSrc = readText('src/ui.js');
  // #03 Account
  assert.ok(uiSrc.includes('surface-flat acct-trend-bar') && uiSrc.includes('acct-cash-hero'), '#03 must use flat trend bar and cash hero');
  assert.ok(uiSrc.includes('acct-section-head is-income') && uiSrc.includes('acct-section-head is-expense'), '#03 must pair income and expense section headers');
  assert.ok(uiSrc.includes('acct-net-box'), '#03 must highlight net totals in .acct-net-box');
  assert.ok(uiSrc.includes("let text = '0 บาท'") && uiSrc.includes("let valCls = 'kv-val is-zero'"), '#03 must format zero baht as neutral 0 บาท (.is-zero), never red -0 บาท');

  // #04 Scrutiny
  assert.ok(uiSrc.includes('meter-threshold') && uiSrc.includes("'75% บุกตรวจ'") && uiSrc.includes("'75% เพจแฉ'"), '#04 must render 75% threshold markers on both meters');
  assert.ok(uiSrc.includes('scrutiny-empty-note'), '#04 must mute empty bribe room note');
});

test('UX/UI Round 2 [7/8]: #05 Missions compact meter (no disabled button) & #06 Legend 4-col milestones + visible guest CTA', () => {
  const uiSrc = readText('src/ui.js');
  assert.ok(uiSrc.includes('bldg-tabs legend-top-tabs'), '#05-#06 must use single-row underline tabs');
  assert.equal(uiSrc.includes("'ยังไม่ครบเงื่อนไข'"), false, '#05 must remove giant disabled ยังไม่ครบเงื่อนไข buttons');
  assert.ok(uiSrc.includes('mission-meter') && uiSrc.includes('mission-card is-claimable'), '#05 must render compact meter for in-progress and highlighted claimable card');
  assert.ok(uiSrc.includes('legend-milestone-grid') && uiSrc.includes('relic-slots-grid'), '#06 must use 4-col milestone grid and 2/3-col relic grid');
  assert.ok(uiSrc.includes('legend-guest-cta') && !uiSrc.includes('★'), '#06 guest CTA must use SVG star icon (no unicode ★)');
});

test('UX/UI Round 2 [8/8]: #12/#25 Room tabs/mood/furn-stage & #13/#14 shift dedup, patience meter, neutral topics', () => {
  const uiSrc = readText('src/ui.js');
  const iconsSrc = readText('src/ui-icons.js');

  // #12 & #25 Room
  assert.ok(uiSrc.includes('room-summary-bar') && uiSrc.includes('bldg-tabs room-tabs'), '#12/#25 must share compact summary bar and 3 underline tabs');
  assert.ok(uiSrc.includes('mood-pill') && uiSrc.includes('tag clue-alert') && uiSrc.includes('btn btn-danger-outline'), '#12 must render mood pill, amber clue tag, and red-outline evict button');
  assert.ok(uiSrc.includes('furn-stage') && uiSrc.includes('furn-bonus-chips') && uiSrc.includes('furn-installed-badge'), '#25 must use .furn-stage, bonus chips, and flat installed badge');

  // #13 & #14 Applicants & Interview
  assert.ok(uiSrc.includes('function formatJobWithShift('), '#13/#14 must deduplicate job shift label (no กะดึก · กะดึก)');
  assert.ok(uiSrc.includes('applicant-quote-box') && uiSrc.includes('applicant-refresh-btn'), '#13 must style quote box and refresh button with SVG icon');
  assert.ok(/refresh\s*:\s*\(g\)\s*=>/.test(iconsSrc), 'ui-icons.js must define refresh SVG icon');
  assert.ok(uiSrc.includes('patience-meter') && uiSrc.includes('patience-seg'), '#14 must render 3-segment patience meter');
  assert.ok(uiSrc.includes('interview-q-btn is-asked') && uiSrc.includes('interview-subhead'), '#14 must use neutral topic buttons with .is-asked state and separated deposit subhead');
});

test('UX/UI Round 3 [9/11]: #17-#18 unified Registry header, .bldg-tabs, KPI grid, trophy shelf & empty tree SVG', () => {
  const uiSrc = readText('src/ui.js');
  const iconsSrc = readText('src/ui-icons.js');

  assert.ok(uiSrc.includes("titleEl.textContent = 'ทะเบียนลูกบ้าน'"), '#17-#18 must share one consistent header title across both tabs');
  assert.equal(uiSrc.includes('ทะเบียนหอ & ศิษย์เก่า'), false, '#17 must replace inconsistent legacy title');
  assert.ok(uiSrc.includes('bldg-tabs alumni-tabs'), '#17-#18 must use .bldg-tabs underline tabs');
  assert.ok(uiSrc.includes('reg-kpi-grid') && uiSrc.includes('reg-kpi-subrow') && uiSrc.includes('trophy-shelf') && uiSrc.includes('reg-log-list'), '#17 must render KPI grid, trophy shelf, and upright timeline log');
  assert.ok(uiSrc.includes('tree-empty-card') && uiSrc.includes('createFamilyTreeEmptySvg()'), '#18 empty state must render .tree-empty-card with SVG line art');
  assert.ok(iconsSrc.includes('export function createFamilyTreeEmptySvg('), 'ui-icons.js must export createFamilyTreeEmptySvg');
});

test('UX/UI Round 3 [10/11]: #19 Event decision cards & stage + #20/#23 Guide single-row tabs, header back btn & sticky footer', () => {
  const uiSrc = readText('src/ui.js');
  const guideSrc = readText('src/guide.js');
  const iconsSrc = readText('src/ui-icons.js');

  // #19 Event Card
  assert.ok(uiSrc.includes("sheetEl.classList.add('is-mandatory')"), '#19 mandatory event must add .is-mandatory');
  assert.ok(uiSrc.includes('event-stage') && uiSrc.includes('createEventStageSvg('), '#19 must render .event-stage with SVG illustration');
  assert.ok(uiSrc.includes('event-story-body') && uiSrc.includes('event-choice-card') && uiSrc.includes('impact-chip-row'), '#19 must render decision cards with tone bars and .impact-chip');
  assert.ok(uiSrc.includes("'tone-pay'") && uiSrc.includes("'tone-danger'") && uiSrc.includes("'tone-safe'"), '#19 must classify choice bars into pay/safe/danger tones');
  assert.ok(iconsSrc.includes('export function createEventStageSvg('), 'ui-icons.js must export createEventStageSvg');

  // #20 & #23 Guides
  assert.ok(uiSrc.includes('bldg-tabs guide-tabs-4') && uiSrc.includes('guide-step-card') && uiSrc.includes('guide-step-num'), '#23 must use 1-row .bldg-tabs and numbered .guide-step-card');
  assert.ok(guideSrc.includes("label: 'โซนลับ'") && guideSrc.includes("label: 'การเงิน'") && guideSrc.includes("label: 'ดราม่า'"), '#23 guide tabs must use concise single-row labels');
  assert.ok(uiSrc.includes("class: 'modal-back-btn'") && !uiSrc.includes("'กลับคู่มือช่วยเล่น'"), '#20 must move back button into header (.modal-back-btn) and remove duplicate bottom button');
  assert.ok(uiSrc.includes('guide-caption-box') && uiSrc.includes('btn btn-sage guide-nav-btn'), '#20 must show readable caption summary and teal Next button in sticky footer');
  assert.ok(/photo\s*:\s*\(g\)\s*=>/.test(iconsSrc), 'ui-icons.js must define photo SVG icon for #23 footer CTA');
});

test('UX/UI Round 3 [11/11]: #21 Pok Deng real cards/SVG suits/gold CTA + #26 Mama Cup SVG recipes, no duplicate close, gold CTA', () => {
  const uiSrc = readText('src/ui.js');
  const iconsSrc = readText('src/ui-icons.js');

  // #21 Pok Deng
  assert.ok(uiSrc.includes('pd-table') && uiSrc.includes('pd-hand') && uiSrc.includes('pd-card is-back') && uiSrc.includes('pd-card is-face'), '#21 must render paper-cut front/back playing cards');
  assert.equal(uiSrc.includes('pokdeng-card-pattern'), false, '#21 must remove raw giant 9 placeholder on card back');
  assert.ok(uiSrc.includes('pd-card-corner') && uiSrc.includes('createSuitIcon('), '#21 must render corner rank + SVG suit icons');
  assert.ok(uiSrc.includes('pd-bet-btn') && uiSrc.includes('btn btn-action pd-act-main'), '#21 must style high-contrast bet chips and gold .btn-action Deal CTA in sticky footer');
  assert.ok(uiSrc.includes("'เลือกเดิมพันแล้วแจกไพ่'") && !uiSrc.includes("'เลือกไม้แล้วแจกไพ่'"), '#21 idle prompt must use player-friendly Thai copy');
  assert.ok(iconsSrc.includes('export function createSuitIcon('), 'ui-icons.js must export createSuitIcon with 4 suit paths');

  // #19 visual medallion & iOS safe-area-inset-bottom guardrails
  const paperCss = readText('src/paper.css');
  assert.ok(paperCss.includes('.event-stage::before') && paperCss.includes('width: 64px') && paperCss.includes('height: 64px'), '#19 .event-stage must frame the SVG inside a 64x64 medallion');
  assert.ok(paperCss.includes('padding-bottom: calc(16px + env(safe-area-inset-bottom))'), 'bottom-sheet .sheet-body (#17/#18) must clear iPhone Home Bar via calc(16px + env(safe-area-inset-bottom))');
  assert.ok(paperCss.includes('padding: 10px 14px calc(14px + env(safe-area-inset-bottom))'), 'bottom-sheet .modal-sticky-footer (#21/#26) must clear iPhone Home Bar via calc(14px + env(safe-area-inset-bottom))');

  // #26 Mama Cup
  assert.equal(uiSrc.includes("'ปิดหม้อ'"), false, '#26 must remove duplicate ปิดหม้อ button');
  assert.ok(uiSrc.includes('mama-stage-badge') && uiSrc.includes('mama-recipe-card') && uiSrc.includes('mama-selected-check'), '#26 must render live pot recipe badge, SVG recipe cards, and selected checkmark');
  assert.ok(uiSrc.includes('createMamaRecipeIcon(') && uiSrc.includes('btn btn-action mama-cook-btn'), '#26 must use 32px SVG recipe icons and gold .btn-action sticky footer CTA');
  assert.ok(iconsSrc.includes('export function createMamaRecipeIcon('), 'ui-icons.js must export createMamaRecipeIcon');

  // Zero OS Emoji across Round 3 files
  const emojiRe = /\p{Extended_Pictographic}/u;
  for (const rel of ['src/guide.js', 'src/ui-icons.js', 'src/mama-cup.js']) {
    const src = readText(rel);
    const m = src.match(emojiRe);
    assert.equal(m, null, `${rel} must not contain OS Emoji (found: ${m ? m[0] : ''})`);
  }
});

test('UX/UI Round 4 [12/14]: #01 Title Screen clean 2-state dock & #28 Confirm Reset / First-Start dorm naming modal', () => {
  const uiSrc = readText('src/ui.js');
  const mainSrc = readText('src/main.js');

  // #01 Title Screen
  assert.equal(uiSrc.includes('title-dorm-name-input'), false, '#01 must move dorm name input off title screen into #28 modal');
  assert.ok(uiSrc.includes('title-save-card') && uiSrc.includes('title-hero-btn') && uiSrc.includes('title-sub-row') && uiSrc.includes('title-ghost-btn'), '#01 must use compact save card, teal hero button, and 2-col ghost sub-row');
  assert.ok(uiSrc.includes("'data-act': 'openCloudSaveFromTitle'") && uiSrc.includes("'data-act': 'startNewDormFromTitle'"), '#01 must wire Cloud Save recovery and new-dorm naming flow from title');
  assert.ok(mainSrc.includes("act === 'startNewDormFromTitle'") && mainSrc.includes("act === 'confirmStartFirstDorm'") && mainSrc.includes("act === 'openCloudSaveFromTitle'"), 'main.js must handle title new-dorm and cloud-save actions');

  // #28 Confirm Reset / First-Start
  assert.ok(uiSrc.includes("modal?.mode === 'firstStart'") && uiSrc.includes('ตั้งชื่อหอพักใหม่'), '#28 must support clean firstStart mode without destructive wipe warning');
  assert.ok(uiSrc.includes('reset-warn-box') && uiSrc.includes('reset-summary-card') && uiSrc.includes('dorm-name-row'), '#28 must use red .reset-warn-box, .kv-row summary, and .paper-input dorm-name-row');
  assert.ok(uiSrc.includes('paper-input dorm-name-input') && uiSrc.includes('btn btn-danger reset-confirm-btn'), '#28 must enforce 16px .paper-input and sticky footer actions');
});

test('UX/UI Round 4 [13/14]: #22 Settings switches/segments, #24 Donate QR sticky CTA, #27 Cloud Save tabs & password toggle', () => {
  const uiSrc = readText('src/ui.js');
  const mainSrc = readText('src/main.js');

  // #22 Settings
  assert.ok(uiSrc.includes("titleEl.textContent = 'ตั้งค่า & เสียง';"), '#22 header must omit version string and show clean title');
  assert.ok(uiSrc.includes('settings-group') && uiSrc.includes('paper-switch') && uiSrc.includes('paper-switch-track') && uiSrc.includes('paper-switch-knob'), '#22 must use .settings-group and paper-cut .paper-switch toggles');
  assert.ok(uiSrc.includes('paper-seg') && uiSrc.includes('paper-seg-btn') && uiSrc.includes('settings-version-footer'), '#22 must use 3-step .paper-seg volume control and footer version');
  assert.ok(uiSrc.includes("'coffee', 'เลี้ยงกาแฟผู้สร้าง'") && uiSrc.includes('btn btn-action settings-row-cta'), '#22 must include Donate entry row with coffee SVG and gold CTA');

  // #24 Donate / QR
  assert.ok(uiSrc.includes('donate-qr-frame') && uiSrc.includes('donate-qr-banner') && uiSrc.includes('donate-qr-img-wrap') && uiSrc.includes('donate-save-btn'), '#24 must render PromptPay QR frame and sticky teal download button');
  assert.equal(uiSrc.includes('closeSupportBtn'), false, '#24 must remove duplicate bottom Close button');

  // #27 Cloud Save
  assert.ok(uiSrc.includes('bldg-tabs cloud-tabs') && uiSrc.includes('paper-pass-wrap') && uiSrc.includes('paper-pass-toggle') && uiSrc.includes('btn-link-text'), '#27 must use .bldg-tabs, 16px .paper-input, 44px password toggle, and borderless forgot-password link');
  assert.ok(uiSrc.includes('← ตั้งค่า') && uiSrc.includes('← หน้าปก') && mainSrc.includes("act === 'toggleCloudPass'"), '#27 must place back button in header and wire password reveal toggle');
});

test('UX/UI Round 4 [14/14]: #30 Ending Newspaper showpiece, PNG export, gold NG+ reward & Round 4 SVG icons', () => {
  const uiSrc = readText('src/ui.js');
  const mainSrc = readText('src/main.js');
  const iconsSrc = readText('src/ui-icons.js');

  assert.ok(uiSrc.includes('เดลินิวส์ซอย 9') && uiSrc.includes('newspaper-meta-bar') && uiSrc.includes('newspaper-lead-row') && uiSrc.includes('createNewspaperSealSvg('), '#30 must render front-page Thai newspaper masthead, meta bar, lead row, and SVG seal');
  assert.ok(uiSrc.includes('btn btn-action newspaper-btn') && uiSrc.includes("'data-act': 'saveEndingNewspaper'"), '#30 must style NG+ reward in gold .btn-action and expose PNG share button');
  assert.ok(mainSrc.includes("act === 'saveEndingNewspaper'") && mainSrc.includes('toBlob('), 'main.js must export Ending Newspaper PNG on client canvas');

  for (const iconKey of ['coffee', 'download', 'eye', 'eye_off']) {
    assert.ok(new RegExp(`\\b${iconKey}\\s*:\\s*\\(g\\)\\s*=>`).test(iconsSrc), `ui-icons.js must define ${iconKey} SVG icon`);
  }
  assert.ok(iconsSrc.includes('export function createNewspaperSealSvg('), 'ui-icons.js must export createNewspaperSealSvg');

  // Round 4 CSS guardrails (zero global shadow leak, 1:1 QR, password clearance, safe-area, newspaper grain + seal)
  const paperCss = readText('src/paper.css');
  assert.ok(paperCss.includes('.paper-input') && paperCss.includes('.paper-switch') && paperCss.includes('.paper-seg'), 'paper.css must define Round 4 shared primitives');
  assert.ok(paperCss.includes('.paper-pass-wrap .paper-input') && paperCss.includes('padding-right: 48px'), 'paper.css must reserve 48px right padding for password eye toggle');
  assert.ok(paperCss.includes('aspect-ratio: 1 / 1') && paperCss.includes('width: 212px') && paperCss.includes('height: 212px'), '#24 QR image must enforce 212x212 1:1 ratio inside .donate-qr-img-wrap');
  assert.ok(paperCss.includes('.title-bottom-dock') && paperCss.includes('padding-bottom: calc(16px + env(safe-area-inset-bottom))'), '#01 bottom dock must clear iPhone Home Bar safe area');
  assert.ok(paperCss.includes('.newspaper-sheet') && paperCss.includes('background-image: var(--grain)') && paperCss.includes('transform: rotate(-6deg)'), '#30 newspaper must render paper grain and rotated seal');

  const emojiRe = /\p{Extended_Pictographic}/u;
  for (const rel of ['src/main.js', 'src/ui.js', 'src/ui-icons.js']) {
    const src = readText(rel);
    const m = src.match(emojiRe);
    assert.equal(m, null, `${rel} must not contain OS Emoji (found: ${m ? m[0] : ''})`);
  }
});


test('v0.3.38: digging a basement floor asks first, and eight-digit cash leaves room for the date', () => {
  const ui = readText('src/ui.js');
  const main = readText('src/main.js');
  assert.match(ui, /'data-act': 'askDigBasement'/);
  assert.ok(ui.indexOf('modal.askDig') < ui.indexOf("'data-act': 'confirmDigBasement'"), 'the paying button only exists inside the question');
  assert.match(main, /act === 'confirmDigBasement'\) \{\s*if \(!uiState\.modal\?\.askDig\) return;/);
  assert.match(ui, />= 1e7 \? ' is-long'/);
  assert.match(readText('src/paper.css'), /\.cash-btn\.is-long \.cash-unit \{ display: none; \}/);
});
