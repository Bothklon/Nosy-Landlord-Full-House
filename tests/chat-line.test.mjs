import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDataInNode } from '../src/data-store.js';
import {
  initGameData,
  createInitialState,
  acceptTenantQuest,
  declineTenantQuest,
  resolveRentDeferChat,
} from '../src/engine.js';
import { getSheetViewKey } from '../src/ui.js';

const data = await loadDataInNode();
initGameData(data);

test('Retro LINE chat: acceptTenantQuest and declineTenantQuest append Juristic + Tenant reply bubbles with 0 RNG drift', () => {
  const base = createInitialState(12345);
  base.chats = [
    {
      id: 'q1',
      week: 3,
      kind: 'quest',
      actionState: 'pending',
      senderName: 'มิ้นท์',
      roomId: 'R201',
      text: 'นิติ ติดแอร์ห้อง 201 ภายใน 4 สัปดาห์ได้ไหม เดี๋ยวสมทบ +1,000',
      meta: { questType: 'quest_ac', roomId: 'R201', deadlineWeek: 7, rewardCash: 1000 },
    },
    {
      id: 'q2',
      week: 3,
      kind: 'quest',
      actionState: 'pending',
      senderName: 'ต้น',
      roomId: 'R202',
      text: 'นิติ ตั้งตู้บะหมี่ชั้น 1 ให้หน่อยได้ไหม',
      meta: { questType: 'quest_noodle', deadlineWeek: 7, rewardCash: 1000 },
    },
  ];
  const rngBefore = base.rngState;
  const hrBefore = base.hrRngState;

  const acc = acceptTenantQuest(base, 'q1');
  assert.equal(acc.ok, true);
  assert.equal(acc.state.rngState, rngBefore, 'acceptTenantQuest must not mutate rngState');
  const q1 = acc.state.chats.find((c) => c.id === 'q1');
  assert.equal(q1.actionState, 'accepted');
  assert.equal(Array.isArray(q1.replies), true);
  assert.equal(q1.replies.length, 2);
  assert.equal(q1.replies[0].senderRole, 'juristic');
  assert.equal(q1.replies[1].senderRole, 'tenant');
  assert.equal(q1.replies[1].sticker, 'thanks');

  const hrAfterAcc = acc.state.hrRngState;
  const dec = declineTenantQuest(acc.state, 'q2');
  assert.equal(dec.ok, true);
  assert.equal(dec.state.rngState, rngBefore, 'declineTenantQuest must not mutate rngState');
  assert.equal(dec.state.hrRngState, hrAfterAcc, 'declineTenantQuest must not mutate hrRngState');
  const q2 = dec.state.chats.find((c) => c.id === 'q2');
  assert.equal(q2.actionState, 'declined');
  assert.equal(q2.replies.length, 2);
  assert.equal(q2.replies[0].senderRole, 'juristic');
  assert.equal(q2.replies[1].senderRole, 'tenant');
  assert.equal(q2.replies[1].sticker, 'ok');
});

test('Retro LINE chat: resolveRentDeferChat appends Juristic + Tenant reply bubbles for all 3 actions with 0 RNG drift', () => {
  for (const act of ['defer', 'fine', 'ultimatum']) {
    const base = createInitialState(54321);
    base.chats = [
      {
        id: `rd_${act}`,
        week: 4,
        kind: 'rent_defer',
        actionState: 'pending',
        senderName: 'เจมส์',
        roomId: 'R201',
        text: 'นิติ เดือนนี้ขอผัดค่าเช่า 1 สัปดาห์ได้ไหม',
        meta: { amount: 3500 },
      },
    ];
    const rngBefore = base.rngState;
    const hrBefore = base.hrRngState;
    const res = resolveRentDeferChat(base, `rd_${act}`, act);
    assert.equal(res.ok, true);
    assert.equal(res.state.rngState, rngBefore);
    assert.equal(res.state.hrRngState, hrBefore);
    const msg = res.state.chats[0];
    assert.equal(msg.replies.length, 2);
    assert.equal(msg.replies[0].senderRole, 'juristic');
    assert.equal(msg.replies[1].senderRole, 'tenant');
    assert.ok(msg.replies[0].text.length > 0);
    assert.ok(msg.replies[1].text.length > 0);
  }
});

test('Retro LINE chat: getSheetViewKey differentiates DM contacts for clean scroll reset', () => {
  const s = createInitialState(999);
  const k1 = getSheetViewKey('chat', s, { modal: { kind: 'chat', tab: 'dm', selectedDmKey: 'room:R201' } });
  const k2 = getSheetViewKey('chat', s, { modal: { kind: 'chat', tab: 'dm', selectedDmKey: 'room:R202' } });
  const kGroup = getSheetViewKey('chat', s, { modal: { kind: 'chat', tab: 'group' } });
  assert.notEqual(k1, k2);
  assert.equal(kGroup, 'chat:feed:');
});

test('Retro LINE chat: accepting an older pending quest refreshes deadline to 4 full weeks and syncs Juristic reply', () => {
  const s = createInitialState(777);
  s.week = 12;
  s.chats = [
    {
      id: 'q_old',
      week: 8,
      kind: 'quest',
      actionState: 'pending',
      senderName: 'กิ๊ฟ บ้านสวน',
      roomId: 'R201',
      text: 'นิติ ติดคีย์การ์ดชั้น 2 ภายใน 4 สัปดาห์ได้ไหม',
      meta: { questType: 'quest_keycard', floor: 2, deadlineWeek: 12, rewardCash: 1000 },
    },
  ];
  const res = acceptTenantQuest(s, 'q_old');
  assert.equal(res.ok, true);
  assert.equal(res.deadlineWeek, 16);
  assert.equal(res.remainWeeks, 4);
  const q = res.state.chats[0];
  assert.equal(q.meta.deadlineWeek, 16);
  assert.ok(q.replies[0].text.includes('4'), `Expected Juristic reply to mention 4 weeks, got: ${q.replies[0].text}`);
});
