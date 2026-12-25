// Shared by the page and the service worker: the training plan and on-device storage.
self.EX = {
  incline: { n: 'Incline push-up', m: ['chest', 'triceps', 'shoulders', 'abs'], d: ['Hands on a sturdy table, bed frame or chair against a wall. The higher your hands, the easier.', 'Body straight from head to heels, chest to the edge.', 'Push up. When 12 reps feel easy, use something lower.'] },
  knee: { n: 'Knee push-up', m: ['chest', 'triceps'], d: ['Knees on a folded towel, hands a bit wider than shoulders.', 'Straight line from head to knees.', 'Lower your chest close to the floor, then push up.'] },
  negative: { n: 'Slow lowering push-up', m: ['chest', 'triceps', 'abs'], d: ['Start at the top of a full push-up.', 'Lower as slowly as you can, aiming for 5 seconds.', 'Put your knees down, get back to the top, repeat. This builds your first full reps fastest.'] },
  close: { n: 'Close-grip incline push-up', m: ['triceps', 'chest'], d: ['Hands on a table or bed, shoulder width or slightly closer.', 'Elbows brush your ribs on the way down.', 'Push up.'] },
  press: { n: 'Backpack shoulder press', m: ['shoulders', 'triceps'], d: ['Hold a loaded backpack at your chest with both hands.', 'Press it straight overhead without arching your back.', 'Lower slowly.'] },
  pushup: { n: 'Push-up', m: ['chest', 'triceps', 'shoulders', 'abs'], d: ['Hands a bit wider than shoulders, body in one straight line.', 'Lower until your chest is a fist from the floor.', 'Push up without letting your hips sag. Too hard? Put your hands on a bed or chair.'] },
  decline: { n: 'Decline push-up', m: ['chest', 'shoulders', 'triceps'], d: ['Feet on a sturdy chair against a wall, hands on the floor.', 'Lower your chest slowly, 2 to 3 seconds.', 'Push up hard. Targets the upper chest.'] },
  diamond: { n: 'Diamond push-up', m: ['triceps', 'chest'], d: ['Hands under your chest, thumbs and index fingers touching.', 'Keep elbows close to your ribs.', 'Start on your knees if you cannot do 5 clean ones.'] },
  dip: { n: 'Chair dip', m: ['triceps', 'chest', 'shoulders'], d: ['Chair against a wall, no wheels. Hands on the front edge.', 'Bend your elbows straight back until about 90 degrees.', 'Push up. Bent knees is easier, straight legs harder. Stop if your shoulders hurt.'] },
  pike: { n: 'Pike push-up', m: ['shoulders', 'triceps'], d: ['Hips high, body shaped like an upside-down V.', 'Lower the top of your head towards the floor, just ahead of your hands.', 'Press back up.'] },
  curl: { n: 'Backpack curl', m: ['biceps'], d: ['Load a backpack with books or water bottles, hold it by the top handle.', 'Curl up with your elbow pinned to your side.', 'Lower over 3 seconds. Do both arms. Add weight when it gets easy.'] },
  row: { n: 'Backpack row', m: ['back', 'biceps'], d: ['Free hand on a chair, back flat.', 'Pull the bag to your hip, elbow close.', 'Squeeze, then lower slowly. Do both arms.'] },
  towel: { n: 'Towel curl hold', m: ['biceps'], d: ['Stand on the middle of a strong towel, hold both ends.', 'Elbows bent at 90 degrees, palms up.', 'Pull up as hard as you can without moving. Keep breathing.'] },
  reverse: { n: 'Reverse crunch', m: ['abs'], d: ['Lie on your back, knees bent in the air.', 'Curl your hips off the floor towards your chest.', 'Lower slowly. No swinging. Works the lower abs.'] },
  legraise: { n: 'Lying leg raise', m: ['abs'], d: ['Lie flat, hands under your hips.', 'Raise straight legs to vertical.', 'Lower only as far as your lower back stays on the floor. Bend knees if needed.'] },
  bicycle: { n: 'Bicycle crunch', m: ['obliques', 'abs'], d: ['Hands lightly behind your head, shoulders off the floor.', 'Twist one shoulder towards the opposite knee while the other leg extends.', 'Switch slowly. Do not pull your neck.'] },
  sidedip: { n: 'Side plank hip dip', m: ['obliques', 'abs'], d: ['On one forearm, elbow under shoulder, feet stacked.', 'Lower your hips close to the floor.', 'Lift back above straight. Do both sides.'] },
  plank: { n: 'Plank', m: ['abs', 'obliques'], d: ['Forearms down, elbows under shoulders.', 'Squeeze your stomach and glutes.', 'Straight line from head to heels. Keep breathing.'] },
  climber: { n: 'Cross-body mountain climber', m: ['obliques', 'abs', 'shoulders'], d: ['Start at the top of a push-up.', 'Drive one knee towards the opposite elbow.', 'Alternate with hips low.'] },
  split: { n: 'Split squat', m: ['legs'], d: ['One foot forward, one back.', 'Drop the back knee towards the floor, chest tall.', 'Push up through the front foot. Legs are your biggest muscles, so this helps burn fat.'] },
  walk: { n: 'Brisk walk, 30 minutes', m: ['legs'], d: ['Walk fast enough that talking takes some effort.'] },
};
// Built from your latest test, so it starts where you are and gets harder as you improve.
self.PHASES = ['Build the base (days 1–10)', 'Add volume (days 11–20)', 'Push hard (days 21–30)'];
self.phaseFor = (day) => (day > 20 ? 2 : day > 10 ? 1 : 0);
self.planFor = (dow, day, floorMax) => {
  const ph = phaseFor(day), sets = [2, 3, 4][ph] + '';
  const x = (id, reps) => [id, sets + ' × ' + reps];
  const main = floorMax < 5 ? [x('incline', '6–12'), ['negative', sets + ' × 3 slow reps'], x('knee', '5–10')]
    : floorMax < 12 ? [['pushup', sets + ' × ' + Math.max(3, Math.round(floorMax * 0.6))], x('incline', '10–15'), ['negative', sets + ' × 4 slow reps']]
    : [x('pushup', '8–15'), x('decline', '6–12'), x('diamond', '5–10')];
  const chest = { n: 'Chest and triceps', x: [...main, x('close', '6–10'), x('reverse', '8–12'), x('plank', '20–40 sec')] };
  const back = { n: 'Back and biceps', x: [x('row', '10–15 each arm'), x('curl', '8–15 each arm'), x('towel', '20 sec hold'), x('press', '8–12'), x('bicycle', '8–12 each side')] };
  const core = { n: 'Abs and V line', x: [x('reverse', '10–15'), x('legraise', '6–12'), x('bicycle', '10–15 each side'), x('sidedip', '6–10 each side'), x('climber', '20–30 sec'), x('split', '8–12 each leg')] };
  const rest = { n: 'Rest and walk', x: [] };
  return [rest, chest, back, core, chest, back, core][dow];
};

self.dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

const openDB = () => new Promise((ok, no) => {
  const r = indexedDB.open('lockin', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
self.loadState = async () => {
  const db = await openDB();
  return new Promise((ok, no) => {
    const r = db.transaction('kv').objectStore('kv').get('state');
    r.onsuccess = () => ok(r.result || { days: {}, weeks: {}, settings: {} });
    r.onerror = () => no(r.error);
  });
};
self.saveState = async (state) => {
  const db = await openDB();
  return new Promise((ok, no) => {
    const t = db.transaction('kv', 'readwrite');
    t.objectStore('kv').put(state, 'state');
    t.oncomplete = ok;
    t.onerror = () => no(t.error);
  });
};
