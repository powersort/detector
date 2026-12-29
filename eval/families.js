#!/usr/bin/env node
/* Families: sorts with choices made by chance. Does the verdict describe them so well that it predicts what they ask on
 * another battery?
 *   node eval/families.js SEED NUMBER [family,...] */
const SD = require('../src/all.js'),
  F = SD.families,
  seed = +(process.argv[2] || 1),
  N = +(process.argv[3] || 200),
  ids = (process.argv[4] || 'adaptive,topDown,bottomUp,quick,heap,shell,simple').split(','),
  rnd = SD.rng(seed * 31 + 5),
  of = (l) => l[Math.floor(rnd() * l.length)],
  t0 = Date.now();
const member = () => {
  const picks = {},
    th = {};
  return {
    chance: rnd() < 0.4,
    pick: (n, l) => (n in picks ? picks[n] : (picks[n] = of(l))),
    upTo: (n, v) => v <= (n in th ? th[n] : (th[n] = rnd() < 0.5 ? 1 : Math.floor(rnd() * 40))),
    picks: picks,
    th: th
  };
};
const B = SD.battery(seed),
  C = SD.battery(seed + 5000),
  out = {
    seed: seed,
    sorts: 0,
    notASort: 0,
    family: 0,
    library: 0,
    libraryRight: 0,
    lost: 0,
    predicted: 0,
    open: 0,
    wrong: 0,
    examples: []
  };
const write = (f, x, bat) => {
  const T = [];
  for (const p of bat.probes) {
    const t = SD.record(f.sort, p.keys, { x: x, rnd: rnd });
    if (t.error) return null;
    for (let i = 1; i < t.out.length; i++) if (p.keys[t.out[i - 1]] > p.keys[t.out[i]]) return null;
    T.push(t);
  }
  return T;
};
// does a sort that was named also ask the questions of the other battery? If it reads its input from right to left, so
// does the prediction
const same = (e, loose, p, t) => {
  if (!e.turned) return SD.match(e.entry, p, t, { loose: loose }).all;
  const n = p.keys.length;
  return SD.match(e.entry, { keys: p.keys.slice().reverse() }, { q: t.q.map((x) => n - 1 - x) }, {}).all;
};
for (let r = 0; r < N; r++) {
  const id = of(ids),
    x = member(),
    T = write(F[id], x, B),
    U = T && write(F[id], x, C);
  if (!U) {
    out.notASort++;
    continue;
  }
  out.sorts++;
  const R = SD.detect(B, T),
    note = (k) => {
      out[k]++;
      if (out.examples.length < 12) out.examples.push([k, id, x.picks, x.th, SD.verdict(R).title]);
    };
  if (R.level === 'library' || R.level === 'loose') {
    out.library++;
    if (C.probes.every((p, i) => same(R.exact[0], R.level === 'loose', p, U[i]))) out.libraryRight++;
    else note('wrong');
    continue;
  }
  if (R.level !== 'family') {
    note('lost');
    continue;
  }
  out.family++;
  const g = R.families[0];
  let bad = false,
    open = false;
  C.probes.forEach((p, i) => {
    const s = SD.replay(g.family.sort, p.keys, U[i], { x: new SD.Choices(g.best, true) });
    if (s.fork) open = true;
    else if (!s.all) bad = true;
  });
  if (bad) note('wrong');
  else if (open) out.open++;
  else out.predicted++;
}
out.seconds = (Date.now() - t0) / 1000;
console.log(JSON.stringify(out));
