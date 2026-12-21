# SPEC.md — Nosy Landlord: Full House (หอนี้มีเรื่อง: Full House) v0.1

> Single Source of Truth สำหรับสถาปัตยกรรม, โครงสร้างข้อมูล, สูตรเศรษฐกิจ, วงจรชีวิต และมาตรฐานงานภาพ (Pure Static HTML5 / CSS3 / Vanilla JS ES Modules, Zero Build Tools, จอแนวตั้ง 9:16 `390×844`)

---

## 1. โครงสร้างไฟล์ (Architecture)

```text
/
├── index.html              # เปลือก 9:16 + <svg id="scene"><g id="world"> + <dialog id="sheet"> + GoatCounter (*.github.io)
├── package.json            # "type": "module", scripts: test, sim (zero dependencies)
├── version.json            # ซิงค์เวอร์ชันกับ package.json และ engine.js
├── SPEC.md                 # เอกสารอ้างอิงกลาง
├── assets/
│   └── donate-qr.jpg       # Lazy-load เฉพาะตอนเปิดหน้าสนับสนุน
├── data/
│   ├── catalog.json        # FURN_SLOTS, F1 amenities, room tiers, furniture, jobs, names
│   ├── traits.json         # นิสัยปกติ + Trait ลับสายเทา (powder_dealer, secret_gamble)
│   ├── arcs.json           # บับเบิลหน้าห้อง 12 เรื่อง + มินิอาร์ก 3 ตอน 4 เรื่อง
│   └── whatsNew.json       # บันทึกอัปเดตเวอร์ชัน
├── src/
│   ├── rng.js              # แยก RNG 3 ชั้น (rand / hr / visualRand) + fnv1a
│   ├── data-store.js       # ตัวโหลด data/*.json รองรับทั้ง Browser (fetch) และ Node (fs)
│   ├── time.js             # Auto-flow นับสัปดาห์ (1x/2x/4x) + Smart Auto-Pause ครบทุก flag
│   ├── genetics.js         # สุ่มหน้าตา Modular SVG+ และสืบทอดหน้าตา/นิสัย/Trait ลับ
│   ├── engine.js           # Pure JS 100% (ตึก, เศรษฐกิจ, วงจรชีวิต, อีเวนต์)
│   ├── save.js             # localStorage (prefix: nlfh_) + รหัสย้ายเครื่อง (NLFH1.) + migrateState
│   ├── paper.css           # Papercut v2/v4 + 9:16 safe-area + Tactile 3D-Flat + Paper Glide
│   ├── scene-kit.js        # Helper วาด SVG+ (กันสระล่าง ุ/ู, เงาแข็ง, ไม่มี <filter>)
│   ├── avatar.js           # อวตาร Modular SVG+ กรอบ 100×170 + bust() + White Sticker Outline
│   ├── art.js              # วาดตึกทั้งหลัง (F1..Fn, บันได, ห้อง, เฟอร์นิเจอร์, ตัวละคร, สัญญาณดึก)
│   ├── redraw.js           # Partial/throttled SVG redraw + Paper Glide transform sync
│   ├── notices.js          # ป้ายแจ้งเตือน In-App Browser (LINE/FB/IG) + What's New
│   ├── ui.js               # HUD, Dock, Bottom Sheet (<dialog>), 6-Step Tutorial, Donate lazy-load
│   └── main.js             # Entry point, rAF loop, pan/zoom uniform scale, event delegation
├── tests/engine.test.mjs   # Unit tests (node --test)
└── tools/sim.mjs           # Headless balance simulation 1,000 รอบ
```

---

## 2. กฎเหล็กเซฟ & Single Source of Truth

- **ห้ามลบ ID เก่าออกเด็ดขาด** (เพิ่ม ID ใหม่ได้เรื่อย ๆ ใน `data/*.json`)
- **`FURN_SLOTS`:** `["bed", "cooling", "decor", "security"]` ประกาศเป็น Single Source of Truth ใน `data/catalog.json` และ `src/engine.js` แล้ว `src/save.js` นำไปใช้ตรวจทุกช่อง
- **คีย์ `localStorage`:** prefix `nlfh_` (`nlfh_save_v1`, `nlfh_meta_v1`, `nlfh_tutorial_seen`)
- **รหัสย้ายเครื่อง:** `NLFH1.<fnv1a8>.<utf8Base64>`
- **Anti-NaN:** ทุกฟิลด์ตัวเลขผ่าน `safeNum` / `clamp` ใน `normalizeState()`

---

## 3. ระบบตึกและการสร้างห้อง (Endless Vertical Building)

- **โหมด Endless ตั้งแต่เริ่ม** ไม่มีวันจบตายตัว
- **ชั้น 1 (`F1`) = ชั้นรับรอง / ส่วนกลาง (Social Hub):**
  - มี 3 ช่อง (`0, 1, 2`) สำหรับวางสิ่งอำนวยความสะดวกสร้างรายได้ย่อยรายสัปดาห์ (`coin_laundry`, `vending_noodle`, `parcel_desk`)
- **ชั้น 2+ (`F2..Fn`) = ชั้นที่พักอาศัย:**
  - ต่อสูงขึ้นได้เรื่อย ๆ ไม่จำกัดชั้น (`floorCapacity = 3` ช่อง/ชั้น, รองรับ `wing: false` เพื่อขยายเป็น 6 ช่องในอนาคต)
  - **กฎบันได:** ต้องสร้าง `"บันได"` (`hasStairs: true`) เชื่อมชั้นนั้นก่อนจึงจะวางห้องพักได้ (รองรับ `hasElevator: false` สำหรับอัปเกรดในอนาคต)
- **ระดับห้องพัก:**
  - **Lv.1:** ใช้ 1 ช่อง (`width: 1`), จุสูงสุด `3` คน
  - **Lv.2:** ใช้ 2 ช่อง (`width: 2`), จุสูงสุด `4` คน
  - **Lv.3:** ใช้ 3 ช่อง (`width: 3`), จุสูงสุด `5` คน
  - เมื่อมีห้องว่าง ระบบจะส่งใบสมัครผู้เช่า (`applicants[]`) เข้ามาให้คัดเลือก

---

## 4. ระบบเวลา & เศรษฐกิจ (Time & Dual-Wallet)

- **เวลาไหล Auto นับเป็นสัปดาห์:**
  - `1x = 180s` (`180,000 ms`), `2x = 90s` (`90,000 ms`), `4x = 45s` (`45,000 ms`), `8x = 22.5s` (`22,500 ms`), `0 = พัก`
  - **สเกลอายุ (`WEEKS_PER_AGE_YEAR = 4` ใน `catalog.json`):** ทุก 4 สัปดาห์ (1 เดือน) ลูกบ้านอายุเพิ่มขึ้น 1 ปี เพื่อให้เห็นรุ่นลูกอายุ 20 และรุ่นพ่อแม่อายุ 70 ได้จริงในการเล่นรอบเดียว
- **Smart Auto-Pause (`PAUSE_REASONS`):**
  - `modalOpen`, `eventPending`, `monthlyReportOpen`, `placementMode`, `tutorialOpen`, `hidden`, `pointerHeld`, `inAppWarning`, `ended`
- **Dual-Wallet & Risk:**
  - `cleanCash`: เงินค่าเช่าถูกกฎหมาย + รายได้ส่วนกลาง F1 (จ่ายแล้ว `heat +0`)
  - `dirtyCash`: เงินซองสายเทาจากผู้เช่าที่มี Trait ลับ / ดีลใต้โต๊ะ (จ่ายของโดยตรงเพิ่ม `heat` 1–6%)
  - `heat` (`0..100`): ความร้อนแรงจากฝั่งตำรวจ/สายตรวจ
  - `pageRisk` (`0..100`): ความเสี่ยงโดนเพจแฉดราม่าหอพัก
- **รอบเก็บค่าเช่า:** ทุก 4 สัปดาห์ (`week % 4 === 0`) เก็บค่าเช่าหลักจากทุกครัวเรือนที่มีผู้เช่า + หักค่าบำรุงตึก

---

## 5. วงจรชีวิต (Decoupled: Person → Household → Room → Alumni)

ห้ามผูกคนติดกับเลขห้องเด็ดขาด ทุกเอนทิตีเชื่อมกันด้วย ID:
- `persons[personId]`: `{ id, name, age, birthWeek, gender, jobId, shift, look, traits[], secretTrait, mood, relationToHead, householdId, partnerId, parentIds[], status }`
- `households[householdId]`: `{ id, roomId, memberIds[], rentArrears, shadyDealActive, createdWeek }`
- `rooms[roomId]`: `{ id, floor, slot, width, level, householdId, furniture: { bed, cooling, decor, security }, lastClueWeek }`
- `alumni[]`: บันทึกอดีตลูกบ้าน `{ personId, name, ageAtExit, reason: 'move_out'|'evicted'|'crisis'|'passed', week, lastFloor, summary }`

### เหตุการณ์วงจรชีวิตหลัก
1. **เข้าอยู่:** รับใบสมัครเข้าห้องว่าง → สร้าง `Person` + `Household` → ผูก `household.roomId`
2. **จีบกันในตึก → แต่งงานรวมห้อง:** คนโสดอายุ 20–55 ต่างครัวเรือนมีโอกาสปิ๊งกัน → แต่งงานย้ายมารวมห้องที่จุได้ (ห้องเดิมที่ว่างลงกลายเป็นห้องว่าง)
3. **มีลูก:** คู่แต่งงานอายุ 22–45 ในห้องที่ยังไม่เต็มความจุมีโอกาสมีลูก → ใช้ `genetics.js` ผสมหน้าตา + สืบทอด Trait และมีโอกาสสืบทอด Trait ลับสายเทา
4. **ลูกอายุครบ 20 ปี (`age === 20`):** ครอบครัวตัดสินใจเองอัตโนมัติ (บันทึกใน log):
   - `stay`: อยู่ช่วยครอบครัวในห้องเดิมต่อ
   - `rent_local`: ขอเช่าห้องว่างในหอนี้แยกครัวเรือนใหม่ (ถ้ามีห้องว่างและเงิน/อารมณ์พร้อม)
   - `move_out`: ย้ายออกไปตั้งตัว → ย้ายเข้า `alumni[]`
5. **ย้ายออกก่อนกำหนด:** เมื่อค้างค่าเช่าสะสม (`rentArrears >= 2`), อารมณ์พังต่อเนื่อง (`mood <= 12`), หรือเกิดคดีสายเทา
6. **อายุครบ 70 ปี (`age >= 70`):** ถึงแก่กรรมทุกตัว → ย้ายประวัติเข้า `alumni[]` (`reason: 'passed'`); หากในครัวเรือนยังมีสมาชิกเหลือจะสืบทอดห้องต่อโดยไม่เสียสัญญา ถ้าไม่มีคนเหลือห้องจะว่างพร้อมรับผู้สมัครใหม่

---

## 6. ระบบ RNG 3 ชั้น (`src/rng.js`)

- `rand`: ลำดับสุ่มหลักของเกมเพลย์ (เก็บสถานะในเซฟ เพื่อรีเพลย์/เทสต์ได้ 100%)
- `hr`: ลำดับสุ่มเฉพาะใบสมัคร / พันธุกรรม / ครัวเรือน (แยกไม่กวนจังหวะอีเวนต์)
- `visualRand`: ลำดับสุ่มเฉพาะภาพและแอนิเมชัน (เมฆ, เหลื่อมจังหวะ Paper Glide) ไม่แตะ state เซฟ
