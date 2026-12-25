// Shared by the page and the service worker: the training plan and on-device storage.
self.EX = {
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
const PUSH = [['pushup', '3 × 8–15'], ['decline', '3 × 6–12'], ['diamond', '3 × 5–10'], ['dip', '3 × 8–12'], ['reverse', '3 × 10–15'], ['plank', '3 × 30–45 sec']];
const PULL = [['row', '4 × 10–15 each arm'], ['curl', '4 × 10–15 each arm'], ['towel', '3 × 20 sec hold'], ['bicycle', '3 × 12 each side'], ['sidedip', '3 × 8 each side']];
const CORE = [['walk', '30 min'], ['reverse', '3 × 12–15'], ['legraise', '3 × 8–12'], ['bicycle', '3 × 15 each side'], ['sidedip', '3 × 10 each side'], ['climber', '3 × 30 sec'], ['split', '3 × 8–12 each leg']];
self.WEEK = [
  { n: 'Rest and walk', x: [['walk', '30 min, easy pace']] },
  { n: 'Chest and triceps', x: PUSH },
  { n: 'Back and biceps', x: PULL },
  { n: 'Abs, V line and walk', x: CORE },
  { n: 'Chest, shoulders and triceps', x: [['pushup', '4 × 8–15'], ['pike', '3 × 6–10'], ['decline', '3 × 6–12'], ['dip', '3 × 8–12'], ['diamond', '2 × max clean reps'], ['legraise', '3 × 8–12']] },
  { n: 'Back, biceps and obliques', x: [...PULL, ['climber', '3 × 30 sec']] },
  { n: 'Abs, V line and walk', x: CORE },
];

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
