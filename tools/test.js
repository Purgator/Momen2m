// Engine tests with simulated time. Run: npm test
'use strict';
const assert = require('assert');

// ---- minimal browser shims so the ES modules load under Node --------------------
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
globalThis.addEventListener = () => {};
globalThis.document = { hidden: false, documentElement: {} };
Object.defineProperty(globalThis, 'navigator', { value: { language: 'fr-FR' }, configurable: true });
globalThis.window = globalThis;

(async () => {
  const path = require('path');
  const url = (f) => 'file://' + path.join(__dirname, '..', 'js', f).replace(/\\/g, '/');
  const S = await import(url('store.js'));
  const { state } = S;
  const E = await import(url('engine.js'));
  const T = await import(url('time.js'));
  const { suggestEmoji } = await import(url('emoji.js'));
  globalThis.Notification = { permission: 'granted' };
  const N = await import(url('notify.js'));

  const today = T.dayKey(new Date(2026, 8, 10)); // a Thursday
  const D = (dayOffset, hm) => T.at(today, hm, dayOffset);
  const events = [];
  const hooks = { onStart: (o) => events.push('start:' + o.occ), onEnding: (o) => events.push('ending:' + o.occ), onMissed: (o) => events.push('missed:' + o.occ) };
  const habit = (id, start, end, extra = {}) => ({ id, name: id, emoji: '✅', desc: '', slots: [{ start, end }], days: [0, 1, 2, 3, 4, 5, 6], importance: 2, snooze: true, enabled: true, once: null, createdAt: D(0, '08:00'), ...extra });

  let passed = 0;
  const test = async (name, fn) => { await fn(); passed++; console.log('  ✓', name); };

  await test('emoji suggestions', () => {
    assert.strictEqual(suggestEmoji('Drink water'), '💧');
    assert.strictEqual(suggestEmoji('Boire de l’eau'), '💧');
    assert.strictEqual(suggestEmoji('Call the dentist'), '📞');
    assert.strictEqual(suggestEmoji('Aller au lit'), '😴');
    assert.strictEqual(suggestEmoji('xyz'), '✅');
  });

  await test('start, ending warning and miss fire once each', () => {
    state.habits = [habit('water', '10:00', '10:30')];
    state.days = {}; state.game.xp = 100; state.game.lastEvaluated = T.addDays(today, -1);
    E.tick(D(0, '09:00'), hooks);
    assert.deepStrictEqual(events, []);
    assert.strictEqual(E.buildOccurrences(D(0, '09:00'))[0].phase, 'upcoming');
    E.tick(D(0, '10:00') + 5000, hooks);
    E.tick(D(0, '10:01'), hooks);
    assert.deepStrictEqual(events, ['start:water#0']);
    assert.strictEqual(E.buildOccurrences(D(0, '10:01'))[0].phase, 'active');
    E.tick(D(0, '10:26'), hooks);
    E.tick(D(0, '10:27'), hooks);
    assert.deepStrictEqual(events, ['start:water#0', 'ending:water#0']);
    E.tick(D(0, '10:31'), hooks);
    E.tick(D(0, '10:32'), hooks);
    assert.deepStrictEqual(events, ['start:water#0', 'ending:water#0', 'missed:water#0']);
    const o = E.buildOccurrences(D(0, '10:32'))[0];
    assert.strictEqual(o.status, 'missed');
    assert.strictEqual(o.pts, -20);
    assert.strictEqual(state.game.xp, 80);
  });

  await test('snooze pushes the window back into "coming up", then it pops again', () => {
    state.habits = [habit('meds', '10:00', '10:30', { importance: 3 })];
    state.days = {}; state.game.xp = 100; events.length = 0;
    E.tick(D(0, '10:26'), hooks);
    assert.deepStrictEqual(events, ['ending:meds#0'], 'the start was 26 min ago: too old to alert, only the ending warning fires');
    let o = E.buildOccurrences(D(0, '10:27'))[0];
    const r = E.snooze(o, D(0, '10:27'));
    assert.strictEqual(r.start, D(0, '10:37'), 'start moves by the snooze length');
    assert.strictEqual(r.deadline, D(0, '10:40'), 'deadline moves by the same amount');
    assert.strictEqual(state.game.xp, 97);
    E.tick(D(0, '10:31'), hooks);
    o = E.buildOccurrences(D(0, '10:31'))[0];
    assert.strictEqual(o.phase, 'upcoming', 'off the screen while snoozed');
    assert.deepStrictEqual(events, ['ending:meds#0'], 'no new alert while snoozed');
    E.tick(D(0, '10:37') + 1000, hooks);
    o = E.buildOccurrences(D(0, '10:38'))[0];
    assert.strictEqual(o.phase, 'active');
    assert.deepStrictEqual(events.slice(-1), ['start:meds#0'], 'a fresh start alert when it comes back');
    assert.strictEqual(E.canSnooze(o), 'ok');
    E.snooze(o, D(0, '10:38'));
    o = E.buildOccurrences(D(0, '10:38'))[0];
    assert.strictEqual(E.canSnooze(o), 'exhausted');
    E.tick(D(0, '10:51'), hooks);
    o = E.buildOccurrences(D(0, '10:51'))[0];
    assert.strictEqual(o.status, 'missed');
    assert.strictEqual(o.pts, -36);
    assert.ok(events.includes('missed:meds#0'));
  });

  await test('complete early earns a bonus; undo reverts it', () => {
    state.habits = [habit('read', '11:00', '12:00', { importance: 1 })];
    state.days = {}; state.game.xp = 0;
    E.tick(D(0, '11:05'), hooks);
    let o = E.buildOccurrences(D(0, '11:05'))[0];
    const r = E.complete(o, D(0, '11:10'));
    assert.deepStrictEqual({ pts: r.pts, early: r.early, perfect: r.perfect }, { pts: 15, early: true, perfect: true });
    assert.strictEqual(state.game.xp, 15);
    o = E.buildOccurrences(D(0, '11:11'))[0];
    assert.strictEqual(o.status, 'done');
    assert.ok(E.undo(o));
    assert.strictEqual(state.game.xp, 0);
    o = E.buildOccurrences(D(0, '11:11'))[0];
    assert.strictEqual(o.phase, 'active');
    assert.strictEqual(E.complete(o, D(0, '11:50')).pts, 10);
  });

  await test('skip costs half and blocks a perfect day', () => {
    state.habits = [habit('a', '11:00', '12:00'), habit('b', '13:00', '14:00')];
    state.days = {}; state.game.xp = 50;
    E.tick(D(0, '11:05'), hooks);
    const o = E.buildOccurrences(D(0, '11:05'))[0];
    assert.strictEqual(E.skip(o, D(0, '11:05')).pts, -10);
    assert.strictEqual(state.game.xp, 40);
  });

  await test('windows that ended before the moment existed are ignored', () => {
    state.habits = [habit('late', '09:00', '10:00', { createdAt: D(0, '12:00') }), habit('ok', '13:00', '14:00', { createdAt: D(0, '12:00') })];
    state.days = {}; state.game.xp = 100;
    E.tick(D(0, '12:01'), hooks);
    const occs = E.buildOccurrences(D(0, '12:01'));
    assert.deepStrictEqual(occs.map((o) => o.habit.id), ['ok']);
    assert.strictEqual(state.game.xp, 100);
  });

  await test('a window crossing midnight stays active after 00:00', () => {
    state.habits = [habit('sleep', '23:30', '00:30', { createdAt: D(-1, '08:00') })];
    state.days = {}; state.game.lastEvaluated = T.addDays(today, -2);
    E.tick(D(-1, '23:40'), hooks);
    E.tick(D(0, '00:10'), hooks);
    const occs = E.buildOccurrences(D(0, '00:10'));
    const cross = occs.find((o) => o.day === T.addDays(today, -1));
    assert.ok(cross, 'yesterday occurrence present');
    assert.strictEqual(cross.phase, 'active');
    assert.strictEqual(cross.end, D(0, '00:30'));
    assert.strictEqual(state.game.lastEvaluated, T.addDays(today, -2), 'yesterday not settled while its window is open');
    E.tick(D(0, '00:31'), hooks);
    assert.strictEqual(state.game.lastEvaluated, T.addDays(today, -1));
  });

  await test('streak grows on perfect days and resets on a miss', () => {
    state.habits = [habit('water', '10:00', '10:30', { createdAt: D(-2, '08:00') })];
    state.days = {}; state.game.xp = 100; state.game.streak = 0; state.game.lastEvaluated = T.addDays(today, -3);
    for (const off of [-2, -1]) {
      E.tick(D(off, '10:05'), hooks);
      const o = E.buildOccurrences(D(off, '10:05')).find((x) => x.day === T.addDays(today, off));
      E.complete(o, D(off, '10:05'));
    }
    E.tick(D(0, '09:00'), hooks);
    assert.strictEqual(state.game.streak, 2);
    assert.strictEqual(state.game.lastEvaluated, T.addDays(today, -1));
    // today is missed entirely, and we only open the app two days later
    E.tick(D(2, '09:00'), hooks);
    assert.strictEqual(state.game.streak, 0);
    assert.strictEqual(state.game.xp, 100 + 30 + 30 - 20 - 20);
    assert.strictEqual(state.game.lastEvaluated, T.addDays(today, 1));
  });

  await test('one-off tasks only exist on their day', () => {
    state.habits = [habit('once', '15:00', '15:30', { once: today, days: [] })];
    state.days = {};
    assert.strictEqual(E.buildOccurrences(D(0, '14:00')).length, 1);
    assert.strictEqual(E.buildOccurrences(D(1, '14:00')).length, 0);
  });

  await test('levels', () => {
    assert.strictEqual(E.levelFor(0), 1);
    assert.strictEqual(E.levelFor(59), 1);
    assert.strictEqual(E.levelFor(60), 2);
    assert.strictEqual(E.levelFor(240), 3);
    assert.strictEqual(E.xpForLevel(3), 240);
  });

  // The remaining tests reassign S.state (reset/import/restore), so from here
  // on they read S.state directly rather than the destructured local above.
  await test('needsBackup tracks habit changes against the last backup', () => {
    S.state.habits = [];
    S.state.habitsVersion = 0; S.state.backedUpAtVersion = -1; S.state.lastBackupAt = 0;
    assert.strictEqual(S.needsBackup(), false, 'no habits yet, nothing to back up');
    S.state.habits.push({ id: 'a' });
    S.touchHabits();
    assert.strictEqual(S.needsBackup(), true);
    S.markBackedUp();
    assert.strictEqual(S.needsBackup(), false);
    assert.ok(S.state.lastBackupAt > 0);
    S.touchHabits();
    assert.strictEqual(S.needsBackup(), true, 'a later edit needs a new backup');
  });

  await test('resetAll snapshots the previous setup before wiping it', () => {
    S.state.habits = [{ id: 'x', name: 'Test' }];
    S.state.lang = 'fr';
    S.resetAll();
    assert.deepStrictEqual(S.state.habits, []);
    assert.strictEqual(S.state.lang, 'fr', 'language survives a reset');
    const snap = S.getRecoverySnapshot();
    assert.strictEqual(snap.reason, 'reset');
    assert.strictEqual(snap.data.habits[0].id, 'x');
  });

  await test('importJSON validates before touching anything, and snapshots on success', () => {
    S.state.habits = [{ id: 'keep' }];
    assert.throws(() => S.importJSON('not json'));
    assert.strictEqual(S.state.habits[0].id, 'keep', 'untouched after a garbage import');
    assert.throws(() => S.importJSON(JSON.stringify({ nope: true })));
    assert.strictEqual(S.state.habits[0].id, 'keep', 'untouched after a shape that fails validation');
    S.importJSON(JSON.stringify({ habits: [{ id: 'incoming' }], lang: 'en' }));
    assert.strictEqual(S.state.habits[0].id, 'incoming');
    const snap = S.getRecoverySnapshot();
    assert.strictEqual(snap.reason, 'import');
    assert.strictEqual(snap.data.habits[0].id, 'keep', 'the pre-import data was saved for undo');
  });

  await test('restoreSnapshot brings back a previous setup', () => {
    const snap = S.getRecoverySnapshot(); // left over from the import test: { habits: [{ id: 'keep' }] }
    S.restoreSnapshot(snap.data);
    assert.strictEqual(S.state.habits[0].id, 'keep');
  });

  await test('alert style: gentle by default, strong for critical or when chosen', () => {
    Object.assign(S.state.settings, { alertStyle: 'gentle', criticalAlarm: true });
    assert.strictEqual(N.isStrong(2), false);
    assert.strictEqual(N.isStrong(3), true);
    S.state.settings.criticalAlarm = false;
    assert.strictEqual(N.isStrong(3), false);
    S.state.settings.alertStyle = 'alarm';
    assert.strictEqual(N.isStrong(1), true);
  });

  await test('vibration follows the tone when synced, the chosen pattern otherwise, tripled when strong', () => {
    Object.assign(S.state.settings, { vibSync: true, soundName: 'chime', vibPattern: 'sos' });
    assert.deepStrictEqual(N.vibrationPattern(false), [80, 60, 80]);
    assert.strictEqual(N.vibrationPattern(true).length, 3 * 3 + 2);
    S.state.settings.vibSync = false;
    assert.strictEqual(N.vibrationPattern(false).length, 17, 'SOS pattern');
    S.state.settings.vibPattern = 'nonsense';
    assert.deepStrictEqual(N.vibrationPattern(false), [80, 60, 80], 'unknown pattern falls back to double');
  });

  await test('system notification options follow the sound output and alert style', async () => {
    let opts = null;
    N.setRegistration({ showNotification: async (_title, o) => { opts = o; }, getNotifications: async () => [] });
    Object.assign(S.state.settings, { notifications: true, sound: true, vibrate: true, alertStyle: 'gentle', criticalAlarm: true, soundOutput: 'app', vibSync: true, soundName: 'bell' });
    assert.strictEqual(await N.notify('t', 'b', 'k', 2), true);
    assert.strictEqual(opts.silent, true, 'in-app output keeps the system notification quiet');
    assert.strictEqual(opts.requireInteraction, false);
    assert.strictEqual(opts.vibrate, undefined, 'silent notifications cannot carry a vibration pattern (Chrome rejects them)');
    S.state.settings.soundOutput = 'system';
    await N.notify('t', 'b', 'k', 2);
    assert.deepStrictEqual(opts.vibrate, [400], 'gentle pattern once the system sound is on');
    await N.notify('t', 'b', 'k', 3);
    assert.strictEqual(opts.silent, false, 'system output lets the phone play its notification sound');
    assert.strictEqual(opts.requireInteraction, true, 'a strong alert stays until dismissed');
    assert.deepStrictEqual(opts.vibrate, [400, 250, 400, 250, 400]);
    S.state.settings.soundOutput = 'both'; S.state.settings.sound = false;
    await N.notify('t', 'b', 'k', 2);
    assert.strictEqual(opts.silent, true, 'sound switched off silences the system sound too');
    S.state.settings.vibrate = false;
    await N.notify('t', 'b', 'k', 2);
    assert.strictEqual(opts.vibrate, undefined);
    // Chrome refuses silent + vibrate: a silent notification carries no pattern.
    S.state.settings.vibrate = true; S.state.settings.sound = true; S.state.settings.soundOutput = 'app';
    await N.notify('t', 'b', 'k', 2);
    assert.strictEqual(opts.silent, true);
    assert.strictEqual(opts.vibrate, undefined, 'no vibration pattern on a silent notification');
    S.state.settings.soundOutput = 'both';
    await N.notify('t', 'b', 'k', 2);
    assert.strictEqual(opts.silent, false);
    assert.deepStrictEqual(opts.vibrate, [400], 'audible again: the pattern is back');
  });

  await test('v1 data migrates the silent default to audible notifications', () => {
    localStorage.setItem('momen2m.v1', JSON.stringify({ v: 1, habits: [], settings: { soundOutput: 'app', volume: 40 } }));
    S.importJSON(localStorage.getItem('momen2m.v1'));
    assert.strictEqual(S.state.settings.soundOutput, 'both');
    assert.strictEqual(S.state.settings.volume, 40, 'other settings untouched');
    assert.strictEqual(S.state.v, 2);
    S.importJSON(JSON.stringify({ v: 2, habits: [], settings: { soundOutput: 'app' } }));
    assert.strictEqual(S.state.settings.soundOutput, 'app', 'a deliberate v2 choice is respected');
  });

  await test('import preview: added / removed / changed / points', async () => {
    const { diffStates } = await import(url('diff.js'));
    const a = habit('water', '09:00', '10:00'), b = habit('walk', '18:00', '19:00'), c = habit('read', '21:00', '22:00');
    const cur = { habits: [a, b, c], game: { xp: 120 } };
    const next = { habits: [a, { ...b, slots: [{ start: '18:30', end: '19:30' }] }, habit('meds', '08:00', '08:30')], game: { xp: 40 } };
    const d = diffStates(cur, next);
    assert.deepStrictEqual(d.added.map((h) => h.id), ['meds']);
    assert.deepStrictEqual(d.removed.map((h) => h.id), ['read']);
    assert.deepStrictEqual(d.changed.map((x) => x.to.id + ':' + x.facets.join('+')), ['walk:time']);
    assert.deepStrictEqual(d.same.map((h) => h.id), ['water']);
    assert.deepStrictEqual(d.xp, { from: 120, to: 40 });
    assert.strictEqual(d.identical, false);
    assert.strictEqual(diffStates(cur, { habits: [a, b, c], game: { xp: 120 } }).identical, true);
    // day order and a missing enabled flag are not "changes"
    const d2 = diffStates({ habits: [{ ...a, days: [6, 0, 1, 2, 3, 4, 5] }] }, { habits: [{ ...a, enabled: undefined }] });
    assert.strictEqual(d2.changed.length, 0);
  });

  await test('export stamps the file itself as the backup, to the second', () => {
    const before = S.state.lastBackupAt;
    const parsed = JSON.parse(S.exportJSON(1800000000000));
    assert.strictEqual(parsed.lastBackupAt, 1800000000000, 'the file says when it was made');
    assert.strictEqual(parsed.backedUpAtVersion, S.state.habitsVersion || 0);
    assert.strictEqual(S.state.lastBackupAt, before, 'exporting alone does not mark the device as backed up');
    S.markBackedUp(1800000000000);
    assert.strictEqual(S.state.lastBackupAt, 1800000000000);
    assert.strictEqual(S.needsBackup(), false);
    assert.strictEqual(T.fileStamp(new Date(2026, 8, 11, 14, 5, 3)), '2026-09-11_14-05-03');
  });

  await test('gamification: levels, ranks and ladder', async () => {
    const G = await import(url('game.js'));
    assert.deepStrictEqual(G.levelInfo(0), { xp: 0, level: 1, lo: 0, hi: 60, toNext: 60, pct: 0, rankIdx: 0 });
    const li = G.levelInfo(300); // level 3 (60*4=240 .. 60*9=540)
    assert.strictEqual(li.level, 3); assert.strictEqual(li.lo, 240); assert.strictEqual(li.hi, 540);
    assert.strictEqual(li.toNext, 240); assert.strictEqual(li.pct, 20); assert.strictEqual(li.rankIdx, 1);
    assert.strictEqual(G.levelInfo(60 * 14 * 14).rankIdx, 7, 'rank caps at the last name');
    const ladder = G.rankLadder(8);
    assert.strictEqual(ladder.length, 8);
    assert.deepStrictEqual(ladder[1], { rankIdx: 1, fromLevel: 3, fromXp: 240 });
  });

  await test('gamification: stats, badges (persisted), tips and combo', async () => {
    const G = await import(url('game.js'));
    const now = D(0, '12:00');
    // Fresh world: two habits, yesterday perfect, the day before with a miss.
    S.state.habits = [habit('water', '09:00', '10:00', { createdAt: D(-5, '00:00') }), habit('walk', '18:00', '19:00', { createdAt: D(-5, '00:00') })];
    S.state.days = {};
    S.state.game = { xp: 200, streak: 1, bestStreak: 1, lastEvaluated: T.addDays(today, -1), done: 3, missed: 1, early: 2, shares: 0, badges: {} };
    const d1 = T.addDays(today, -1), d2 = T.addDays(today, -2);
    S.state.days[d2] = { 'water#0': { status: 'done', pts: 30, snoozes: 0, at: D(-2, '09:10'), early: true }, 'walk#0': { status: 'missed', pts: -20, snoozes: 1, at: D(-2, '19:00') } };
    S.state.days[d1] = { 'water#0': { status: 'done', pts: 20, snoozes: 0, at: D(-1, '09:50') }, 'walk#0': { status: 'done', pts: 30, snoozes: 0, at: D(-1, '23:00'), early: true } };
    S.state.days[today] = { 'water#0': { status: 'done', pts: 20, snoozes: 0, at: D(0, '09:55') } };
    const occs = E.buildOccurrences(now);
    const st = G.computeStats(now, occs);
    assert.strictEqual(st.week.length, 7);
    assert.strictEqual(st.history.length, 30);
    const y = st.history[st.history.length - 2];
    assert.deepStrictEqual([y.done, y.missed, y.pts, y.perfect], [2, 0, 50, true]);
    assert.strictEqual(st.history[st.history.length - 3].perfect, false, 'a day with a miss is not perfect');
    assert.strictEqual(st.history[st.history.length - 1].perfect, null, 'today is not judged yet');
    assert.deepStrictEqual([st.period.done, st.period.missed, st.period.skipped, st.period.early, st.period.snoozes], [4, 1, 0, 2, 1]);
    assert.strictEqual(st.period.rate, 0.8);
    assert.strictEqual(st.period.night, 1);
    assert.strictEqual(st.period.distinct, 2);
    assert.strictEqual(st.period.comeback, true, 'a miss followed by a perfect day');
    assert.deepStrictEqual(st.period.bestDay, { day: d1, pts: 50 });
    assert.deepStrictEqual(st.today, { total: 2, done: 1, resolved: 1, left: 1, pts: 20 });
    assert.strictEqual(st.perHabit[0].habit.id, 'water');
    assert.strictEqual(st.perHabit[0].rate, 1);
    assert.strictEqual(st.perHabit[1].rate, 0.5);

    // Badges: first, perfect and comeback are earned; ten is 3/10.
    const fresh = G.unlockBadges(st, now);
    assert.deepStrictEqual(fresh.map((b) => b.id).sort(), ['comeback', 'first', 'perfect']);
    assert.strictEqual(S.state.game.badges.first, now, 'unlock time is persisted');
    assert.deepStrictEqual(G.unlockBadges(st, now), [], 'idempotent');
    const ten = G.badgeProgress(G.BADGES.find((b) => b.id === 'ten'), st);
    assert.deepStrictEqual([ten.n, ten.of, ten.earned], [3, 10, false]);
    // A persisted badge stays earned even if the live goal no longer holds.
    S.state.game.done = 0;
    assert.strictEqual(G.badgeProgress(G.BADGES.find((b) => b.id === 'first'), G.computeStats(now, occs)).earned, true);
    S.state.game.done = 3;

    // Tips: notifications are 'granted' in this shim, so no notif tip; streak is 1 → keep it; 1 left today.
    const tips = G.tips(st, 5).map((x) => x.key);
    assert.ok(tips.includes('tipStreakKeep'), tips.join());
    assert.ok(tips.includes('tipLeftToday'), tips.join());
    assert.ok(!tips.includes('tipNotif'));

    // Combo counts consecutive dones from the latest resolved moment today.
    assert.strictEqual(G.todayCombo(occs, now), 1);
    S.state.days[today]['walk#0'] = { status: 'done', pts: 20, snoozes: 0, at: D(0, '11:00') };
    assert.strictEqual(G.todayCombo(E.buildOccurrences(now), now), 2);
    S.state.days[today]['walk#0'] = { status: 'skipped', pts: -10, snoozes: 0, at: D(0, '11:00') };
    assert.strictEqual(G.todayCombo(E.buildOccurrences(now), now), 0, 'a skip breaks the combo');
  });

  await test('complete() records early and undo reverts the early counter', () => {
    const now = D(0, '12:00');
    S.state.habits = [habit('meds', '11:00', '13:00', { createdAt: D(-1, '00:00') })];
    S.state.days = {}; S.state.game.early = 0;
    const o = E.buildOccurrences(now).find((x) => x.habit.id === 'meds');
    const r = E.complete(o, D(0, '11:30'));
    assert.strictEqual(r.early, true);
    assert.strictEqual(S.state.game.early, 1);
    assert.strictEqual(S.state.days[today]['meds#0'].early, true);
    E.undo(o);
    assert.strictEqual(S.state.game.early, 0);
    assert.strictEqual(S.state.days[today]['meds#0'].early, false);
  });

  await test('diagnostics report names every link of the push chain and leaks no moment names', async () => {
    const { formatReport } = await import(url('diag.js'));
    const now = Date.UTC(2026, 9, 9, 12, 0);
    const base = {
      tz: 'Europe/Paris', version: '1.31.0', standalone: true, online: true, ua: 'UA', permission: 'granted',
      s: { notifications: true, sound: false, soundOutput: 'both', reminderBefore: 5 },
      configured: true, supported: true, push: { enabled: true, deviceId: 'abc123', lastSync: now - 3 * 3600000, pending: 12, lastError: 'network: x' },
      caveat: '', sw: 'active · controlling this page: yes', sub: 'fcm.googleapis.com', permState: 'granted',
      plan: { count: 12, next: now + 600000 },
      relay: { health: { ok: true, configured: true }, device: { subscribed: false, pending: 0, lastSync: 0, nextAt: null } },
      log: [{ at: now - 60000, due: now - 90000, kind: 'start', shown: false, error: 'boom' }],
    };
    const r = formatReport(base, now);
    for (const needle of ['abc123', 'last error: network: x', 'sound: OFF', 'subscribed=false', 'show FAILED: boom', '30 s after due', '3 h ago', 'fcm.googleapis.com']) assert.ok(r.includes(needle), 'missing: ' + needle);
    const bare = formatReport({ ...base, sub: '', relay: null, log: [], plan: { count: 0, next: 0 } }, now);
    assert.ok(bare.includes('push subscription: NONE') && bare.includes('none recorded'));
  });

  await test('push plan mirrors the in-app reminders for the coming week', async () => {
    const { buildPlan, PLAN_DAYS } = await import(url('plan.js'));
    const now = D(0, '12:00');
    S.state.habits = [
      habit('meds', '11:00', '13:00', { createdAt: D(-1, '00:00'), importance: 3 }),   // running now: start is past, ending + missed ahead
      habit('walk', '18:00', '19:00', { createdAt: D(-1, '00:00') }),                 // later today
      habit('nap', '15:00', '15:08', { createdAt: D(-1, '00:00') }),                  // too short for a "before the end" warning
    ];
    S.state.days = {};
    Object.assign(S.state.settings, { notifications: true, reminderBefore: 5, sound: true, vibrate: true, soundOutput: 'app', alertStyle: 'gentle', criticalAlarm: true, snoozeAllowed: true, snoozeMinutes: 10, maxSnoozes: 2 });
    const plan = buildPlan(now);
    const todays = plan.filter((p) => p.tag.startsWith(today));
    assert.deepStrictEqual(todays.map((p) => p.kind + ':' + p.tag.split('|')[1] + '@' + T.fmtClock(p.at)),
      ['ending:meds#0@12:55', 'missed:meds#0@13:00', 'start:nap#0@15:00', 'missed:nap#0@15:08', 'start:walk#0@18:00', 'ending:walk#0@18:55', 'missed:walk#0@19:00']);
    const medsEnding = todays[0];
    assert.strictEqual(medsEnding.strong, true, 'critical moment is a strong alert');
    assert.strictEqual(medsEnding.silent, false, 'closed app cannot play in-app sound: system sound is used');
    assert.deepStrictEqual(medsEnding.vibrate, N.vibrationPattern(true), 'strong pattern of the chosen tone');
    assert.deepStrictEqual(medsEnding.actions.map((a) => a.action), ['done', 'snooze']);
    assert.strictEqual(todays[1].actions.length, 0, 'a missed notification has no buttons');
    assert.ok(plan.every((p) => p.at > now), 'nothing already due is planned');
    const days = new Set(plan.map((p) => p.tag.split('|')[0]));
    assert.strictEqual(days.size, PLAN_DAYS, 'today plus the next six days');
    assert.ok(plan.every((p, i) => i === 0 || plan[i - 1].at <= p.at), 'sorted by time');
    S.state.settings.notifications = false;
    assert.deepStrictEqual(buildPlan(now), [], 'notifications off: empty plan');
    S.state.settings.notifications = true;
    // A done moment leaves the plan; a snoozed one moves.
    const walk = E.buildOccurrences(now).find((o) => o.habit.id === 'walk');
    E.complete(walk, now);
    assert.ok(!buildPlan(now).some((p) => p.tag === walk.key));
    const meds = E.buildOccurrences(now).find((o) => o.habit.id === 'meds');
    E.snooze(meds, now);
    const moved = buildPlan(now).filter((p) => p.tag === meds.key).map((p) => p.kind + '@' + T.fmtClock(p.at));
    assert.deepStrictEqual(moved, ['start@12:10', 'ending@13:05', 'missed@13:10']);
  });

  await test('one-off moments can start later today or tomorrow', () => {
    const now = D(0, '14:00');
    S.state.habits = [
      habit('later', '16:00', '16:30', { days: [], once: today, createdAt: now }),
      habit('tmrw', '07:00', '07:30', { days: [], once: T.addDays(today, 1), createdAt: now }),
    ];
    S.state.days = {};
    let occs = E.buildOccurrences(now);
    assert.deepStrictEqual(occs.map((o) => o.habit.id + ':' + o.phase), ['later:upcoming'], 'tomorrow is not on today\'s screen yet');
    occs = E.buildOccurrences(D(0, '16:05'));
    assert.deepStrictEqual(occs.map((o) => o.habit.id + ':' + o.phase), ['later:active']);
    occs = E.buildOccurrences(D(1, '07:10'));
    assert.deepStrictEqual(occs.filter((o) => o.habit.id === 'tmrw').map((o) => o.phase), ['active'], 'tomorrow\'s one-off shows up tomorrow');
    assert.ok(!occs.some((o) => o.habit.id === 'later' && o.phase !== 'past'), 'yesterday\'s one-off does not come back');
  });

  await test('first-run setup: rhythm shifts, counts spread, work hours place lunch', async () => {
    const SU = await import(url('setup.js'));
    const byId = (a) => Object.fromEntries(SU.proposeMoments(a).map((x) => [x.preset.id, x]));
    const a = SU.defaultAnswers();
    let m = byId(a);
    assert.deepStrictEqual(Object.keys(m).filter((k) => m[k].proposed).sort(), ['sleep', 'wake'], 'nothing answered: only wake and bed');
    assert.deepStrictEqual(m.wake.slots, [{ start: '07:00', end: '07:30' }]);
    assert.deepStrictEqual(m.sleep.slots, [{ start: '22:30', end: '23:15' }]);
    assert.strictEqual(m.teeth.slots.length, 2, 'default teeth count is morning + evening');
    a.wake = '06:00'; a.bed = '23:30';
    a.q.water = { v: 'no', n: 4 }; a.q.meds = { v: 'yes', n: 1 }; a.q.move = { v: 'yes', n: 0 };
    m = byId(a);
    assert.ok(m.water.proposed && m.meds.proposed && !m.exercise.proposed, '"no" adds water, "yes" adds meds, "yes" to moving adds nothing');
    assert.strictEqual(m.water.slots.length, 4);
    assert.strictEqual(m.water.slots[0].start, '07:00', 'first glass an hour after waking');
    assert.strictEqual(m.water.slots[3].end, '21:30', 'last glass two hours before bed');
    assert.deepStrictEqual(m.meds.slots, [{ start: '14:15', end: '15:15' }], 'a single dose sits mid-day');
    assert.strictEqual(m.breakfast.slots[0].start, '06:30', 'morning presets follow the wake time');
    assert.strictEqual(m.screens.slots[0].start, '22:45', 'evening presets follow the bed time');
    a.work = true; a.workStart = '10:00'; a.workEnd = '19:00';
    m = byId(a);
    assert.deepStrictEqual(m.lunch.slots, [{ start: '13:00', end: '14:30' }], 'lunch three hours into the work day');
    assert.strictEqual(m.exercise.slots[0].start, '19:15', 'move right after work');
    a.bed = '00:30';
    m = byId(a);
    assert.deepStrictEqual(m.sleep.slots, [{ start: '00:30', end: '01:15' }], 'bed after midnight still counts as after wake');
    assert.strictEqual(SU.clampCount(SU.QUESTIONS[0], 99), 8);
    assert.strictEqual(SU.clampCount(SU.QUESTIONS[0], 0), 1);
  });

  await test('update notes: every skipped version, newest first; re-setup review statuses', async () => {
    const C = await import(url('changelog.js'));
    const SU = await import(url('setup.js'));
    assert.deepStrictEqual(C.versionsSince('1.8.3', '1.9.0', 'en').map((x) => x.v), ['1.9.0', '1.8.4'], 'skipped versions are listed, the old one is not');
    assert.deepStrictEqual(C.versionsSince('1.8.4', '1.9.0', 'fr').map((x) => x.v), ['1.9.0']);
    assert.ok(C.versionsSince('1.8.4', '1.9.0', 'fr')[0].lines[0].startsWith('🔄'), 'lines come in the asked language');
    assert.deepStrictEqual(C.versionsSince('1.9.0', '9.9.9', 'en')[0], { v: '9.9.9', lines: [] }, 'an unknown release is still listed');
    assert.ok(C.compareVersions('1.10.0', '1.9.0') > 0, 'semver compare, not string compare');
    assert.deepStrictEqual(C.recentVersions('1.9.0', 'en', 3).map((x) => x.v), ['1.9.0', '1.8.4', '1.8.3'], 'what\'s new: the latest releases, newest first');
    const slots = [{ start: '08:00', end: '09:00' }];
    assert.strictEqual(SU.reviewStatus(null, true, slots), 'new');
    assert.strictEqual(SU.reviewStatus(null, false, slots), null);
    assert.strictEqual(SU.reviewStatus({ slots }, false, slots), 'removed');
    assert.strictEqual(SU.reviewStatus({ slots }, true, slots), 'same');
    assert.strictEqual(SU.reviewStatus({ slots }, true, [{ start: '07:00', end: '08:00' }]), 'changed');
  });

  await test('moment identity: duplicates refused per kind, stats merge repeating + one-time', async () => {
    const G = await import(url('game.js'));
    const now = D(0, '12:00');
    const rec = habit('r1', '08:00', '09:00', { name: 'Read', emoji: '📚' });
    const oneOff = habit('o1', '20:00', '21:00', { name: 'read ', emoji: '📚', days: [], once: today });
    S.state.habits = [rec, oneOff];
    assert.strictEqual(G.momentKey(rec), G.momentKey(oneOff), 'case and spacing do not matter');
    assert.strictEqual(G.nameConflict({ id: 'x', name: 'Read', emoji: '📚', once: null }), rec, 'a second repeating Read is a duplicate');
    assert.strictEqual(G.nameConflict({ id: 'x', name: 'Read', emoji: '📚', once: today }), null, 'a one-time Read can be added even while another one-time Read is pending');
    assert.strictEqual(G.nameConflict({ id: 'x', name: 'Read', emoji: '📖', once: null }), null, 'a different emoji is a different moment');
    assert.strictEqual(G.nameConflict({ ...rec }), null, 'a moment does not conflict with itself');
    S.state.days = { [today]: { 'r1#0': { status: 'done', pts: 20 }, 'o1#0': { status: 'missed', pts: -20 } } };
    const per = G.computeStats(now).perHabit;
    assert.strictEqual(per.length, 1, 'repeating and one-time "Read" are one line in the statistics');
    assert.deepStrictEqual([per[0].done, per[0].missed, per[0].total], [1, 1, 2]);
  });

  await test('late completion: the miss stays, a quarter of the points comes back, within a day only', () => {
    const h = habit('late1', '08:00', '09:00', { importance: 2 });
    S.state.habits = [h];
    S.state.days = {};
    S.state.game.xp = 100; S.state.game.missed = 0; S.state.game.done = 0; S.state.game.recovered = 0;
    E.tick(D(0, '09:30'), hooks); // marks the miss: -20
    let o = E.buildOccurrences(D(0, '09:30')).find((x) => x.habit.id === 'late1');
    assert.strictEqual(o.status, 'missed');
    assert.strictEqual(S.state.game.xp, 80);
    assert.ok(E.canCompleteLate(o, D(0, '20:00')));
    assert.ok(!E.canCompleteLate(o, D(2, '09:00')), 'too old after 24 h');
    const r = E.completeLate(o, D(0, '20:00'));
    assert.strictEqual(r.pts, 5, 'only a quarter of 20 comes back');
    assert.strictEqual(S.state.game.xp, 85, 'the -20 miss is kept');
    o = E.buildOccurrences(D(0, '20:00')).find((x) => x.habit.id === 'late1');
    assert.strictEqual(o.status, 'done'); assert.ok(o.late); assert.strictEqual(o.pts, -15);
    assert.deepStrictEqual([S.state.game.done, S.state.game.missed, S.state.game.recovered], [1, 0, 1]);
    assert.strictEqual(E.undo(o), false, 'a late completion cannot be undone: its window is dead');
    assert.strictEqual(E.completeLate(o, D(0, '21:00')), null, 'not twice');
  });

  await test('boost: +50% on every gain for 12 h, then back to normal', () => {
    const h = habit('boost1', '08:00', '09:00', { importance: 2 });
    S.state.habits = [h];
    S.state.days = {};
    S.state.game.xp = 100; S.state.game.boostUntil = 0;
    assert.ok(!E.boostActive(D(0, '08:00')));
    const until = E.grantBoost(D(0, '07:00'));
    assert.strictEqual(until, D(0, '19:00'), '12 hours');
    assert.ok(E.boostActive(D(0, '18:59')) && !E.boostActive(D(0, '19:00')));
    let o = E.buildOccurrences(D(0, '08:10')).find((x) => x.habit.id === 'boost1');
    const r = E.complete(o, D(0, '08:10'));
    assert.deepStrictEqual([r.pts, r.early, r.boost], [45, true, true], '(20 + 10 early) × 1.5');
    assert.strictEqual(S.state.game.xp, 145);
    assert.strictEqual(E.latePts(o, D(0, '10:00')), 8, 'a late quarter (5) is boosted too');
    assert.strictEqual(E.latePts(o, D(1, '10:00')), 5, 'boost over the next day');
    S.state.days = {};
    o = E.buildOccurrences(D(1, '08:10')).find((x) => x.habit.id === 'boost1');
    assert.deepStrictEqual(E.complete(o, D(1, '08:10')).pts, 30, 'normal again the next day');
  });

  await test('pauses: earned with points, spent one to three at a time, overlapping moments left out', () => {
    S.state.habits = [habit('p1', '10:00', '10:30'), habit('p2', '12:00', '12:30'), habit('p3', '15:00', '15:30')];
    S.state.days = {}; Object.assign(S.state.game, { xp: 0, pauseTokens: 0, pauseXp: 0, pauseLog: [], boostUntil: 0 });
    let o = E.buildOccurrences(D(0, '10:05')).find((x) => x.habit.id === 'p1');
    E.complete(o, D(0, '10:05'));
    assert.deepStrictEqual([S.state.game.pauseTokens, S.state.game.pauseXp], [0, 30], 'gains fill the next pause');
    assert.ok(E.undo(o));
    assert.deepStrictEqual([S.state.game.xp, S.state.game.pauseXp], [0, 0], 'undo takes the pause progress back too');
    E.skip(E.buildOccurrences(D(0, '10:05')).find((x) => x.habit.id === 'p1'), D(0, '10:06'));
    assert.ok(E.undo(o));
    assert.deepStrictEqual([S.state.game.xp, S.state.game.pauseXp], [0, 0], 'a reverted penalty is not a gain');
    S.state.days = {}; S.state.game.pauseXp = 140;
    o = E.buildOccurrences(D(0, '10:05')).find((x) => x.habit.id === 'p1');
    E.complete(o, D(0, '10:05'));
    assert.deepStrictEqual([S.state.game.pauseTokens, S.state.game.pauseXp], [1, 20], 'one pause per 150 pts, remainder kept');
    assert.strictEqual(E.startPause(2, D(0, '11:00')), 0, 'not enough in stock');
    S.state.game.pauseTokens = 3;
    const until = E.startPause(2, D(0, '11:00'));
    assert.strictEqual(until, D(0, '17:00'), 'two pauses = 6 h');
    assert.strictEqual(S.state.game.pauseTokens, 1);
    assert.strictEqual(E.startPause(1, D(0, '12:00')), 0, 'no stacking while one is running');
    assert.ok(E.pausedUntil(D(0, '16:59')) && !E.pausedUntil(D(0, '17:00')));
    assert.deepStrictEqual(E.buildOccurrences(D(0, '13:00')).map((x) => x.habit.id), ['p1'], 'open moments inside the pause are left out; the done one stays');
    events.length = 0;
    E.tick(D(0, '17:30'), hooks);
    assert.deepStrictEqual(events.filter((e) => e.startsWith('missed:')), [], 'nothing missed during the pause');
    assert.strictEqual(E.dayComplete(today), true, 'the day can still be perfect');
    S.state.game.pauseTokens = 3;
    S.state.days = {};
    o = E.buildOccurrences(D(1, '10:05')).find((x) => x.habit.id === 'p1');
    E.complete(o, D(1, '10:05'));
    assert.deepStrictEqual([S.state.game.pauseTokens, S.state.game.pauseXp], [3, 0], 'a full stock does not fill further');
    S.state.game.pauseLog = [];
  });

  await test('coins: 1 per 5 unboosted points of gain, never lost on a penalty, refunded by undo, spent on treats', () => {
    const h = habit('coin1', '08:00', '09:00', { importance: 2 });
    S.state.habits = [h, habit('coin2', '10:00', '11:00', { importance: 3 }), habit('coin3', '12:00', '13:00', { importance: 2 })];
    S.state.days = {};
    Object.assign(S.state.game, { xp: 0, coins: 0, coinsEarned: 0, treatsBought: 0, bought: [], boostUntil: 0, pauseTokens: 0, pauseXp: 0, pauseLog: [] });
    let o = E.buildOccurrences(D(0, '08:10')).find((x) => x.habit.id === 'coin1');
    let r = E.complete(o, D(0, '08:10'));
    assert.strictEqual(r.coins, 6, 'the completion reports its coins');
    assert.deepStrictEqual([S.state.game.coins, S.state.game.coinsEarned], [6, 6], '(20 + 10 early) / 5');
    assert.ok(E.undo(o));
    assert.deepStrictEqual([S.state.game.coins, S.state.game.coinsEarned], [0, 0], 'undo refunds the coins');
    o = E.buildOccurrences(D(0, '08:40')).find((x) => x.habit.id === 'coin1');
    E.complete(o, D(0, '08:40'));
    assert.strictEqual(S.state.game.coins, 4, 'not early: 20 / 5');
    o = E.buildOccurrences(D(0, '10:10')).find((x) => x.habit.id === 'coin2');
    E.skip(o, D(0, '10:10'));
    assert.strictEqual(S.state.game.coins, 4, 'a skip costs no coin');
    E.tick(D(0, '13:30'), hooks);
    assert.strictEqual(S.state.game.coins, 4, 'a miss costs no coin');
    o = E.buildOccurrences(D(0, '13:30')).find((x) => x.habit.id === 'coin3');
    assert.strictEqual(o.status, 'missed');
    E.grantBoost(D(0, '13:30'));
    E.completeLate(o, D(0, '13:35'));
    assert.strictEqual(S.state.game.coins, 5, 'late quarter of 20 = 5 points (unboosted) = 1 coin; the boost does not count');
    S.state.days = {};
    E.grantBoost(D(1, '08:00'));
    o = E.buildOccurrences(D(1, '08:10')).find((x) => x.habit.id === 'coin1');
    r = E.complete(o, D(1, '08:10'));
    assert.strictEqual(r.pts, 45, 'boosted gain');
    assert.strictEqual(S.state.game.coins, 11, 'coins follow the unboosted 30 points: +6');
    // A record from 1.38.0 (no coins kept on it) undoes at the rate.
    const rec = S.state.days[o.day][o.occ];
    delete rec.coins;
    assert.ok(E.undo(o));
    assert.strictEqual(S.state.game.coins, 2, '45 boosted points at the rate: 9 back');
    S.state.game.coins = 11;
    const treat = { id: 'r1', name: 'Coffee', emoji: '☕', price: 10 };
    assert.ok(E.canBuy(treat));
    assert.ok(E.buyTreat(treat, D(1, '09:00')));
    assert.strictEqual(S.state.game.coins, 1);
    assert.strictEqual(S.state.game.treatsBought, 1);
    assert.ok(!E.canBuy(treat) && !E.buyTreat(treat, D(1, '09:01')), 'too poor now');
    assert.strictEqual(S.state.game.coins, 1);
    assert.deepStrictEqual(S.state.game.bought.map((b) => [b.name, b.price, b.at]), [['Coffee', 10, D(1, '09:00')]]);
  });

  await test('agenda: dated steps, 5 pts a task (1 late), step bonus, questions branch, flawless goal pays double', async () => {
    const P = await import(url('plans.js'));
    S.state.plans = [];
    Object.assign(S.state.game, { xp: 0, goalsDone: 0, goalsFlawless: 0, goalLongest: 0, goalTasks: 0, goalPts: 0, boostUntil: D(9, '00:00') });
    let p = P.newPlan(); p.name = 'Paint the room';
    let [b1] = p.blocks; b1.title = 'Prep'; b1.tasks = [{ id: 't1', name: 'Buy paint', emoji: '🎨' }];
    let b2 = P.newBlock(); b2.days = 2; b2.tasks = [{ id: 't2', name: 'Walls', emoji: '' }, { id: 't3', name: 'Ceiling', emoji: '' }];
    let b3 = P.newBlock(); b3.tasks = [{ id: 't4', name: 'Clean up', emoji: '' }];
    let b4 = P.newBlock(); b4.tasks = [{ id: 't5', name: 'Second coat', emoji: '' }];
    p.blocks.push(b2, b3, b4);
    b1.next = b2.id;
    b2.decision = { question: 'Happy with one coat?', options: [{ label: 'Yes', next: b3.id }, { label: 'No', next: b4.id }] };
    b4.next = b3.id;
    S.state.plans.push(p);
    assert.deepStrictEqual(P.estimate(p), { days: 4, steps: 3, branching: true }, 'estimate follows the first choice');
    const tpl = p;
    assert.strictEqual(P.start(tpl, T.addDays(today, -1), D(0, '09:00')), null, 'no start in the past');
    p = P.start(tpl, today, D(0, '09:00'));
    assert.ok(p && p !== tpl && tpl.status === 'draft' && S.state.plans.length === 2, 'starting runs a copy; the saved quest stays ready');
    [b1, b2, b3, b4] = p.blocks;
    assert.strictEqual(P.openTasks(p, today).length, 1, 'only the first step is open on day 1');
    const tid = (b, i) => b.tasks[i].id;
    // Progress is keyed by position in the path: step 1 is at 0, step 2 at 1…
    assert.strictEqual(P.completeTask(p, 1, tid(b2, 0), D(0, '10:00')), null, 'a future step cannot be done yet');
    let r = P.completeTask(p, 0, tid(b1, 0), D(0, '10:00'));
    assert.deepStrictEqual([r.pts, r.late, r.full], [15, false, true], '5 + 10 step bonus; the boost does not apply');
    assert.strictEqual(S.state.game.xp, 15);
    assert.ok(P.undoTask(p, 0, tid(b1, 0), D(0, '10:03')), 'a fresh completion can be taken back');
    assert.deepStrictEqual([S.state.game.xp, S.state.game.goalTasks, P.blockPct(p, P.schedule(p)[0])], [0, 0, 0], 'points and bonus go back');
    r = P.completeTask(p, 0, tid(b1, 0), D(0, '10:04'));
    assert.strictEqual(P.undoTask(p, 0, tid(b1, 0), D(0, '10:10')), false, 'not after five minutes');
    assert.strictEqual(S.state.game.xp, 15);
    const { steps: ahead, decision: q } = P.projection(p);
    assert.deepStrictEqual(ahead.map((x) => [x.block.title, x.from]), [['', T.addDays(today, 1)]], 'the next step is dated after the current one');
    assert.strictEqual(q.options.length, 2, 'then the question, with its two ways');
    assert.deepStrictEqual(P.advance(D(1, '08:00')), { finished: [], changed: true });
    assert.deepStrictEqual(p.path, [b1.id, b2.id], 'day 2: step 2 follows');
    assert.deepStrictEqual(P.advance(D(1, '09:00')), { finished: [], changed: false }, 'nothing to move within a step');
    r = P.completeTask(p, 1, tid(b2, 0), D(2, '10:00'));
    assert.deepStrictEqual([r.pts, r.full], [5, false]);
    P.advance(D(3, '08:00'));
    assert.ok(P.pendingDecision(p, T.addDays(today, 3)), 'step 2 over: its question waits');
    r = P.completeTask(p, 1, tid(b2, 1), D(3, '10:00'));
    assert.deepStrictEqual([r.pts, r.late], [1, true], 'a quarter when done after the step');
    assert.strictEqual(P.openTasks(p, T.addDays(today, 3)).length, 0);
    assert.ok(P.decide(p, 1, 1, D(3, '10:00')));
    assert.deepStrictEqual(p.path, [b1.id, b2.id, b4.id], '"No" leads to the second coat');
    assert.strictEqual(P.schedule(p)[2].from, T.addDays(today, 3), 'dated right after step 2: the answer came the day it was first asked');
    P.completeTask(p, 2, tid(b4, 0), D(3, '11:00'));
    P.advance(D(4, '08:00'));
    assert.strictEqual(p.path[p.path.length - 1], b3.id);
    P.completeTask(p, 3, tid(b3, 0), D(4, '09:00'));
    const ev = P.advance(D(4, '09:00')).finished;
    assert.strictEqual(ev.length, 1, 'the last task of the last step ends the quest right away');
    assert.strictEqual(p.status, 'done');
    assert.deepStrictEqual([ev[0].pct, ev[0].days, ev[0].pts, ev[0].flawless], [1, 5, 500, true], '50 × 5 planned days, doubled');
    assert.strictEqual(P.pointsOn(T.addDays(today, 4)), 515, 'the day holds the last task and the payout');
    assert.deepStrictEqual(P.advance(D(5, '08:00')), { finished: [], changed: false }, 'and stays done');
    assert.deepStrictEqual(P.stats(), { done: 1, flawless: 1, longest: 5, tasks: 5, pts: 551 }, 'lifetime quest points: 15 + 5 + 1 + 15 + 15 + 500');
    const c = P.clonePlan(p);
    assert.deepStrictEqual([c.status, c.blocks.length, P.estimate(c).days], ['draft', 4, 4], 'a copy is a fresh draft with the links kept');
    // Sharing: one URL-safe code carries the whole quest, links included.
    const code = P.exportCode(tpl);
    assert.match(code, /^[A-Za-z0-9_-]+$/);
    const back = P.importCode('https://purgator.github.io/Momen2m/#quest=' + code);
    assert.deepStrictEqual([back.name, back.blocks.length, P.estimate(back), back.blocks[1].decision.options.map((o) => o.label)], ['Paint the room', 4, { days: 4, steps: 3, branching: true }, ['Yes', 'No']], 'a shared link comes back whole');
    assert.strictEqual(P.blockOf(back, back.blocks[1].decision.options[1].next), back.blocks[3], 'links point at the new steps');
    assert.strictEqual(P.importCode('hello'), null);
    assert.strictEqual(P.importCode('eyJ2IjoxLCJuIjoieCIsImIiOltudWxsXX0'), null, 'a hostile code (null step) is refused, not thrown');
    // Giving up pays nothing and counts for nothing.
    const run2 = P.start(tpl, today, D(0, '09:00'));
    P.completeTask(run2, 0, run2.blocks[0].tasks[0].id, D(0, '10:00'));
    const xpBefore = S.state.game.xp;
    assert.deepStrictEqual([P.forfeit(run2, D(0, '11:00')).pts, run2.status, S.state.game.xp, P.stats().done], [0, 'done', xpBefore, 1]);
    S.state.plans = [];
  });

  await test('agenda: a step walked twice is fresh each time; rest steps weigh nothing; a quest needs an exit', async () => {
    const P = await import(url('plans.js'));
    S.state.plans = []; Object.assign(S.state.game, { xp: 0, goalsDone: 0, goalsFlawless: 0, goalLongest: 0, goalTasks: 0, goalPts: 0 });
    const tpl = P.newPlan(); tpl.name = 'Practice';
    const [a] = tpl.blocks; a.title = 'Play'; a.tasks = [{ id: 'x', name: 'Scales', emoji: '🎹' }];
    const rest = P.newBlock(); rest.title = 'Rest'; // no task
    tpl.blocks.push(rest);
    a.next = rest.id;
    rest.decision = { question: 'Again?', options: [{ label: 'Again', next: a.id }, { label: 'Stop', next: null }] };
    assert.ok(P.hasExit(tpl), '"Stop" leads out');
    rest.decision.options[1].next = a.id;
    assert.ok(!P.hasExit(tpl), 'a quest that only loops has no exit');
    rest.decision.options[1].next = null;
    assert.deepStrictEqual(P.reachableIds(tpl).size, 2);
    const p = P.start(tpl, today, D(0, '09:00'));
    const task = p.blocks[0].tasks[0].id;
    assert.deepStrictEqual(P.payout(p), { pct: 0, now: 0, max: 200, days: 2 }, 'in sight: Play + Rest = 2 days, 50 × 2 × 2 at most');
    assert.deepStrictEqual(P.completeTask(p, 0, task, D(0, '10:00')).pts, 15);
    assert.deepStrictEqual([P.payout(p).now, P.payout(p).pct], [100, 1], 'flawless so far: 50 × 1 day × 2');
    P.advance(D(1, '08:00')); // rest day
    P.advance(D(2, '08:00'));
    assert.ok(P.pendingDecision(p, T.addDays(today, 2)));
    assert.ok(P.decide(p, 1, 0, D(2, '08:00')), '"Again" walks back to Play');
    assert.deepStrictEqual(p.path.map((id) => P.blockOf(p, id).title), ['Play', 'Rest', 'Play']);
    assert.strictEqual(P.openTasks(p, T.addDays(today, 2)).length, 1, 'the second visit has its own open task');
    assert.deepStrictEqual(P.completeTask(p, 2, task, D(2, '10:00')).pts, 15, 'and pays in full again');
    P.advance(D(3, '08:00'));
    assert.ok(P.decide(p, 3, 1, D(4, '08:00')), 'second rest day over: "Stop" — the answer itself ends the quest');
    assert.deepStrictEqual([p.status, p.finished.pct, p.finished.days, p.finished.pts], ['done', 1, 4, 400], 'rest days count in the length but not in the completion');
    S.state.plans = [];
  });

  await test('agenda: a question shows once its step is done; a late answer dates what follows from the answer day', async () => {
    const P = await import(url('plans.js'));
    S.state.plans = [];
    Object.assign(S.state.game, { xp: 0, goalsDone: 0, goalsFlawless: 0, goalLongest: 0, goalTasks: 0, goalPts: 0 });
    const tpl = P.newPlan(); tpl.name = 'Sprint';
    const [b1] = tpl.blocks; b1.title = 'Try'; b1.days = 2; b1.tasks = [{ id: 'a', name: 'Run', emoji: '' }];
    const b2 = P.newBlock(); b2.title = 'Again'; b2.tasks = [{ id: 'b', name: 'Run again', emoji: '' }];
    tpl.blocks.push(b2);
    b1.decision = { question: 'Once more?', options: [{ label: 'Again', next: b2.id }, { label: 'Stop', next: null }] };
    S.state.plans.push(tpl);
    const day = (n) => T.addDays(today, n);
    // Early: the step is done on its first day, the question is asked right away, the step still runs its two days.
    let p = P.start(tpl, today, D(0, '08:00'));
    assert.strictEqual(P.pendingDecision(p, today), null, 'nothing to answer while the task is open');
    P.completeTask(p, 0, p.blocks[0].tasks[0].id, D(0, '09:00'));
    assert.strictEqual(P.pendingDecision(p, today).i, 0, 'every task done: the question is asked on day 1 of 2');
    assert.deepStrictEqual([P.dueOn(today).questions, P.dueOn(day(1)).questions], [1, 1], 'and the reminder counts it from now on');
    assert.ok(P.decide(p, 0, 0, D(0, '09:30')), '"Again" answered early');
    assert.deepStrictEqual([P.pendingDecision(p, today), p.path.length], [null, 1], 'answered: no question, no new step yet');
    assert.deepStrictEqual(P.advance(D(1, '08:00')), { finished: [], changed: false }, 'day 2 of the step: still running');
    P.advance(D(2, '08:00'));
    assert.deepStrictEqual([p.path.length, P.schedule(p)[1].from], [2, day(2)], 'the next step follows the days of the step, not the answer');
    assert.deepStrictEqual([P.dayIndex(p, today), P.dayIndex(p, day(1)), P.dayIndex(p, day(2))], [1, 2, 3]);
    assert.deepStrictEqual(P.completeTask(p, 1, p.blocks[1].tasks[0].id, D(2, '09:00')).pts, 15);
    assert.strictEqual(P.advance(D(2, '09:00')).finished.length, 1, 'last step done: over');
    // Late: the step ends unanswered on day 2; answered two days later, the next step starts that day — not already over.
    p = P.start(tpl, today, D(0, '08:00'));
    P.advance(D(2, '08:00'));
    assert.strictEqual(P.pendingDecision(p, day(2)).i, 0, 'step over: the question waits');
    P.advance(D(3, '08:00'));
    assert.deepStrictEqual([p.path.length, P.dayIndex(p, day(3)), P.dueOn(day(3)).questions], [1, 2, 1], 'waiting: the quest stands at its 2 days walked');
    assert.ok(P.decide(p, 0, 0, D(4, '09:00')));
    const next = P.schedule(p)[1];
    assert.deepStrictEqual([next.from, next.to], [day(4), day(4)], 'dated from the day of the answer');
    const open = P.openTasks(p, day(4));
    assert.deepStrictEqual(open.map((x) => [x.task.name, x.late, x.pts]), [['Run', true, 1], ['Run again', false, 5]], 'the new step is on time; the old task stays late');
    assert.deepStrictEqual([P.dayIndex(p, day(4)), P.pathDays(p)], [3, 3], 'the gap does not count as quest days');
    delete p.decidedOn;
    assert.strictEqual(P.schedule(p)[1].from, day(2), 'a run saved before answers were dated: the old rule (no gap)');
    P.forfeit(p, D(4, '10:00'));
    // A step without tasks only asks once its days are over.
    const rest = P.newPlan(); rest.name = 'Rest';
    rest.blocks[0].days = 2; rest.blocks[0].decision = { question: 'More?', options: [{ label: 'Yes', next: rest.blocks[0].id }, { label: 'No', next: null }] };
    S.state.plans.push(rest);
    const r = P.start(rest, today, D(0, '08:00'));
    assert.deepStrictEqual([P.pendingDecision(r, today), P.pendingDecision(r, day(1)), !!P.pendingDecision(r, day(2))], [null, null, true]);
    P.forfeit(r, D(0, '10:00'));
    // Early "Stop" with every task done: the quest ends on the spot, paid for its planned days.
    p = P.start(tpl, today, D(0, '08:00'));
    P.completeTask(p, 0, p.blocks[0].tasks[0].id, D(0, '09:00'));
    const xp = S.state.game.xp;
    assert.ok(P.decide(p, 0, 1, D(0, '09:30')));
    assert.deepStrictEqual([p.status, p.finished.days, p.finished.flawless, S.state.game.xp - xp], ['done', 2, true, 200], '"Stop" on day 1: over, 50 × 2 days × 2');
    S.state.plans = [];
  });

  await test('quest reminder: what waits per day, an hour after the day starts, one relay item a day', async () => {
    const P = await import(url('plans.js'));
    const PL = await import(url('plan.js'));
    S.state.plans = []; S.state.habits = []; S.state.days = {};
    Object.assign(S.state.settings, { notifications: true, dayStart: '07:30', questReminder: '', agenda: true });
    const tpl = P.newPlan(); tpl.name = 'Trip';
    const [a] = tpl.blocks; a.tasks = [{ id: 'a1', name: 'Tickets', emoji: '' }, { id: 'a2', name: 'Hotel', emoji: '' }];
    const b = P.newBlock(); b.days = 2; b.tasks = [{ id: 'b1', name: 'Pack', emoji: '' }];
    tpl.blocks.push(b); a.next = b.id;
    b.decision = { question: 'Ready?', options: [{ label: 'Yes', next: null }, { label: 'One more day', next: a.id }] };
    const p = P.start(tpl, today, D(0, '06:00'));
    assert.strictEqual(P.reminderAt(today), D(0, '08:30'), 'an hour after the day starts');
    S.state.settings.questReminder = '12:15';
    assert.strictEqual(P.reminderAt(today), D(0, '12:15'), 'or the chosen hour');
    S.state.settings.questReminder = '';
    assert.deepStrictEqual(P.dueOn(today), { tasks: 2, questions: 0 });
    assert.ok(P.completeTask(p, 0, p.blocks[0].tasks[0].id, D(0, '09:00')));
    assert.deepStrictEqual(P.dueOn(today), { tasks: 1, questions: 0 }, 'a done task no longer waits');
    assert.deepStrictEqual(P.dueOn(T.addDays(today, 1)), { tasks: 2, questions: 0 }, 'tomorrow: the open task, still late-doable, plus the next step');
    assert.deepStrictEqual(P.dueOn(T.addDays(today, 3)), { tasks: 2, questions: 1 }, 'after the second step: its question waits');
    assert.strictEqual(P.reminderText({ tasks: 1, questions: 1 }).includes('·'), true);
    const plan = PL.buildPlan(D(0, '06:00'), 4);
    const quest = plan.filter((x) => x.tag.startsWith('quest|'));
    assert.deepStrictEqual(quest.map((x) => x.at), [D(0, '08:30'), D(1, '08:30'), D(2, '08:30'), D(3, '08:30')], 'one item a day, when something waits');
    assert.strictEqual(quest[0].kind, 'start');
    S.state.settings.agenda = false;
    assert.strictEqual(PL.buildPlan(D(0, '06:00'), 4).filter((x) => x.tag.startsWith('quest|')).length, 0, 'nothing when the tab is hidden');
    S.state.settings.agenda = true; S.state.plans = [];
  });

  await test('quest presets: every example builds, ends, is reachable, in both languages; seeded once', async () => {
    const P = await import(url('plans.js'));
    const QP = await import(url('questPresets.js'));
    const I = await import(url('i18n.js'));
    for (const lang of ['en', 'fr']) {
      I.setLang(lang);
      for (const def of QP.QUEST_PRESETS) {
        const p = QP.buildPreset(def);
        assert.ok(p.name && p.blocks.length === def.steps.length, def.id + ' ' + lang);
        assert.ok(P.hasExit(p), def.id + ' has an exit');
        assert.strictEqual(P.reachableIds(p).size, p.blocks.length, def.id + ': every step reachable');
        assert.ok(P.estimate(p).days >= 2, def.id + ' spans days');
        assert.ok(p.blocks.every((b) => b.tasks.every((x) => x.name && x.emoji)), def.id + ': tasks named with emoji');
        const back = P.importCode(P.exportCode(p));
        assert.strictEqual(back.blocks.length, p.blocks.length, def.id + ' survives sharing');
      }
    }
    I.setLang('fr');
    S.state.plans = []; S.state.game.questsSeeded = false;
    assert.strictEqual(QP.seedOnce(), QP.QUEST_PRESETS.length);
    assert.strictEqual(QP.seedOnce(), 0, 'only once');
    assert.strictEqual(S.state.plans.filter((p) => p.status === 'draft' && p.preset).length, QP.QUEST_PRESETS.length);
    S.state.plans = [];
  });

  await test('qr: every version is consistent, a link fits, a novel does not, the matrix has its finders', async () => {
    const Q = await import(url('qr.js'));
    for (let v = 1; v <= 40; v++) assert.ok(Q.dataCodewords(v) > 0 && Q.rawDataModules(v) % 8 < 8, 'version ' + v);
    assert.deepStrictEqual([Q.dataCodewords(1), Q.dataCodewords(10), Q.dataCodewords(40)], [19, 274, 2956], 'known data capacities for level L');
    const link = 'https://purgator.github.io/Momen2m/#quest=' + 'A'.repeat(400);
    const m = Q.encode(link);
    assert.ok(m && m.length === m[0].length && (m.length - 17) % 4 === 0, 'a square of 4v+17 modules');
    assert.ok(m.length >= 4 * 12 + 17, 'a 440-byte link needs at least version 12');
    const n = m.length;
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
      assert.strictEqual(m[cy][cx], 1, 'finder centre dark');
      assert.strictEqual(m[cy - 2][cx - 2], 0, 'finder inner ring light');
      assert.strictEqual(m[cy - 3][cx - 3], 1, 'finder outer ring dark');
    }
    assert.strictEqual(m[n - 8][8], 1, 'the dark module');
    for (let i = 8; i < n - 8; i++) assert.strictEqual(m[6][i], i % 2 === 0 ? 1 : 0, 'timing row');
    assert.strictEqual(Q.encode('x'.repeat(3000)), null, 'beyond version 40');
    assert.ok(Q.encode('hi').length === 21, 'a tiny text fits version 1');
  });

  await test('timing advice: only with enough tight data; earlier when done before the window', async () => {
    const G = await import(url('game.js'));
    const h = habit('adv1', '09:00', '10:00');
    S.state.habits = [h];
    S.state.days = {};
    const now = D(0, '12:00');
    for (let i = 1; i <= 5; i++) S.state.days[T.addDays(today, -i)] = { 'adv1#0': { status: 'done', pts: 20, at: D(-i, '08:20') } };
    assert.deepStrictEqual(G.timingAdvice(now), [], 'five samples are not enough to speak');
    for (let i = 6; i <= 9; i++) S.state.days[T.addDays(today, -i)] = { 'adv1#0': { status: 'done', pts: 20, at: D(-i, '08:25') } };
    let a = G.timingAdvice(now);
    assert.strictEqual(a.length, 1);
    assert.strictEqual(a[0].key, 'adviceEarlier');
    assert.strictEqual(a[0].vars.to, '08:10', 'suggested start sits just before where it actually happens');
    assert.strictEqual(a[0].vars.n, 9);
    // Three odd days out of nine do not shake a clear pattern (middle half still tight)...
    S.state.days[T.addDays(today, -2)]['adv1#0'].at = D(-2, '06:00');
    S.state.days[T.addDays(today, -3)]['adv1#0'].at = D(-3, '11:30');
    S.state.days[T.addDays(today, -4)]['adv1#0'].at = D(-4, '07:00');
    assert.strictEqual(G.timingAdvice(now).length, 1, 'a few outliers do not silence a clear pattern');
    // ...but completions all over the morning do: silence, not a guess.
    for (let i = 1; i <= 9; i++) S.state.days[T.addDays(today, -i)]['adv1#0'].at = D(-i, i % 2 ? '06:00' : '11:30');
    assert.deepStrictEqual(G.timingAdvice(now), [], 'a wide spread means silence, not a guess');
    // Late completions are not evidence of a preferred time.
    S.state.days = {};
    for (let i = 1; i <= 9; i++) S.state.days[T.addDays(today, -i)] = { 'adv1#0': { status: 'done', pts: 5, at: D(-i, '15:00'), late: true } };
    assert.deepStrictEqual(G.timingAdvice(now), []);
  });

  await test('DST switch days: a 02:30 slot still yields one sane occurrence', () => {
    // 2026-03-29 (clocks forward) and 2026-10-25 (clocks back) in Europe; in any
    // other zone these are ordinary days and the invariants still hold.
    for (const day of ['2026-03-29', '2026-10-25']) {
      S.state.habits = [habit('dst', '02:30', '03:30', { createdAt: T.at('2026-01-01', '00:00') })]; // created before either day
      S.state.days = {};
      const occs = E.occurrencesOfDay(day);
      assert.strictEqual(occs.length, 1, day + ': one occurrence');
      const [o] = occs;
      assert.ok(Number.isFinite(o.start) && Number.isFinite(o.end), 'real timestamps');
      assert.ok(o.end > o.start && o.end - o.start <= 2 * 3600000, 'a window that ends after it starts, within two hours');
      assert.strictEqual(T.dayKey(new Date(o.start)), day, 'and that stays on its day');
      assert.ok(Number.isFinite(T.at(day, '02:30')), 'at() never returns NaN for a skipped hour');
    }
  });

  await test('settlePastDays after a 46-day gap: catches up on the recent window only', () => {
    S.state.habits = [habit('gap', '10:00', '10:30', { createdAt: T.at(T.addDays(today, -60), '00:00') })];
    S.state.days = {}; S.state.game.xp = 0; S.state.game.streak = 5; S.state.game.lastEvaluated = T.addDays(today, -60);
    E.tick(D(0, '09:00'), hooks);
    assert.strictEqual(S.state.game.lastEvaluated, T.addDays(today, -1), 'cursor lands on yesterday');
    assert.strictEqual(S.state.game.streak, 0, 'missed days break the streak');
    assert.strictEqual(S.state.days[T.addDays(today, -50)], undefined, 'nothing older than the 45-day window is touched');
    assert.ok(S.state.days[T.addDays(today, -1)] && S.state.days[T.addDays(today, -1)]['gap#0'].status === 'missed', 'yesterday is settled');
    assert.ok(Object.keys(S.state.days).length <= 46, 'storage stays bounded');
  });

  await test('mergeWithDefaults on an old save: migrations run, every field has a default', () => {
    S.importJSON(JSON.stringify({
      v: 1, lang: 'fr', onboarded: true,
      habits: [{ id: 'w', preset: 'wake', name: 'Lever', emoji: '⏰', slots: [{ start: '06:45', end: '07:15' }], days: [0, 1, 2, 3, 4, 5, 6], importance: 2 }],
      settings: { soundOutput: 'app' }, game: { xp: 12 },
    }));
    const s = S.state;
    assert.strictEqual(s.v, 2, 'v1 → v2');
    assert.strictEqual(s.settings.soundOutput, 'both', '"in-app only" became "both" once');
    assert.strictEqual(s.settings.dayStart, '06:45', 'day start read back from the wake moment');
    assert.strictEqual(s.settings.dayEnd, '22:30', 'bed time falls back to the default');
    assert.deepStrictEqual([s.game.xp, s.game.pauseTokens, s.game.badges && typeof s.game.badges], [12, 0, 'object'], 'game fields filled in');
    assert.deepStrictEqual([Array.isArray(s.plans), Array.isArray(s.templates), typeof s.push.enabled, s.lastView], [true, true, 'boolean', 'live']);
    S.importJSON(JSON.stringify({ habits: [], lang: 'en', game: { xp: 0, lastEvaluated: T.addDays(today, -1), badges: {} } })); // clean slate for the next tests
  });

  await test('missRun: consecutive misses across yesterday and today, cut by any done or skip', () => {
    S.state.habits = ['a', 'b', 'c', 'd'].map((id, i) => habit(id, `${String(8 + i).padStart(2, '0')}:00`, `${String(8 + i).padStart(2, '0')}:30`));
    S.state.days = {}; S.state.game.xp = 500; S.state.game.lastEvaluated = T.addDays(today, -1);
    E.tick(D(0, '10:31'), hooks); // a, b, c missed; d (11:00) still ahead
    const r = E.missRun(D(0, '10:31'));
    assert.strictEqual(r.run, 3);
    assert.strictEqual(r.last.occ, 'c#0', 'the latest resolved moment is the one the greeting keys on');
    const d = E.buildOccurrences(D(0, '11:05')).find((o) => o.habit.id === 'd');
    E.complete(d, D(0, '11:05'));
    assert.strictEqual(E.missRun(D(0, '11:06')).run, 0, 'a completion ends the run');
    E.tick(D(1, '08:31'), hooks);
    assert.strictEqual(E.missRun(D(1, '08:31')).run, 1, 'a fresh miss the next day starts a new count');
  });

  await test('source texts: valid UTF-8, no BOM, no mojibake (what users would see as garbled characters)', () => {
    const { mojibake, checkTree } = require('./checktext.js');
    assert.ok(mojibake('\u00f0\u0178\u2018\u2030 Every tip'), 'a 4-byte emoji read as cp1252');
    assert.ok(mojibake('\u00c3\u00a9t\u00c3\u00a9'), 'accents read as cp1252');
    assert.ok(mojibake('l\u00e2\u20ac\u2122appli'), 'a curly apostrophe read as cp1252');
    assert.ok(!mojibake('été… café — l’appli 👉 💬 Ça va à Progrès'), 'real French and emoji pass');
    assert.deepStrictEqual(checkTree(path.join(__dirname, '..')), []);
  });

  console.log(`\n${passed} tests passed`);
})().catch((e) => { console.error(e); process.exit(1); });
