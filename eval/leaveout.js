#!/usr/bin/env node
/* Leave one out: every known sort is taken out of the library once. What does the detector say about it when it does
 * not know it? A description by a family is checked on another battery: does it predict every question there?
 *   node eval/leaveout.js SEED [FIRST LAST] */
const SD = require('../src/all.js'),
  seed = +(process.argv[2] || 1),
  first = +(process.argv[3] || 0),
  last = Math.min(SD.library.length, +(process.argv[4] || SD.library.length)),
  rnd = SD.rng(seed * 17 + 3),
  t0 = Date.now();
const B = SD.battery(1),
  C = SD.battery(seed),
  out = {
    seed: seed,
    sorts: 0,
    named: 0,
    exchanged: 0,
    variant: 0,
    family: 0,
    predicted: 0,
    open: 0,
    wrong: 0,
    none: 0,
    list: []
  };
for (const e of SD.library.slice(first, last)) {
  const T = B.probes.map((p) => SD.record(e.sort, p.keys, { rnd: rnd })),
    R = SD.detect(B, T, { library: SD.library.filter((x) => x !== e) }),
    v = SD.verdict(R);
  out.sorts++;
  let say = R.level,
    check = null;
  if (R.level === 'library') {
    out.named++;
    check = R.exact[0].turned ? 'turned' : R.exact[0].early ? 'early' : 'same';
  } else if (R.level === 'loose') out.exchanged++;
  else out[R.level]++;
  if (R.level === 'family') {
    const g = R.families[0];
    let bad = 0,
      open = 0;
    for (const p of C.probes) {
      const s = SD.replay(g.family.sort, p.keys, SD.record(e.sort, p.keys, { rnd: rnd }), {
        x: new SD.Choices(g.best, true)
      });
      if (s.fork) open++;
      else if (!s.all) bad++;
    }
    check = bad ? 'wrong' : open ? 'open' : 'predicted';
    out[check]++;
    if (bad) check += ' on ' + bad + ' of ' + C.probes.length;
  }
  out.list.push([e.id, say, v.title, check]);
}
out.seconds = (Date.now() - t0) / 1000;
console.log(JSON.stringify(out));
