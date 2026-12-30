#!/usr/bin/env node
/* Closed world: every known sort, on batteries made from many seeds. Is every one of them recognized, and nothing else?
 *   node eval/closed.js FIRST_SEED LAST_SEED    one line of JSON: how many identifications, how many errors, which ones
 *   node eval/closed.js pairs FIRST LAST        on how many inputs does every pair of sorts differ? */
const SD = require('../src/all.js'),
  L = SD.library,
  args = process.argv.slice(2),
  pairs = args[0] === 'pairs' && args.shift(),
  from = +(args[0] || 1),
  to = +(args[1] || from),
  t0 = Date.now();
if (pairs) {
  const least = new Map();
  let min = Infinity,
    count = 0;
  for (let s = from; s <= to; s++) {
    const B = SD.battery(s),
      D = L.filter((e) => !e.chance),
      H = D.map((e) =>
        B.probes.map((p) => {
          const q = SD.record(e.sort, p.keys).q;
          let h = 17;
          for (let i = 0; i < q.length; i++) h = Math.imul(h, 1000003) ^ q[i];
          return h + ':' + q.length;
        })
      );
    for (let i = 0; i < D.length; i++)
      for (let j = i + 1; j < D.length; j++) {
        let d = 0;
        for (let k = 0; k < B.probes.length; k++) if (H[i][k] !== H[j][k]) d++;
        count++;
        const id = D[i].id + ' / ' + D[j].id;
        if (!(least.get(id) <= d)) least.set(id, d);
        if (d < min) min = d;
      }
  }
  const low = [...least].sort((a, b) => a[1] - b[1]).slice(0, 12);
  console.log(
    JSON.stringify({
      seeds: [from, to],
      sorts: L.filter((e) => !e.chance).length,
      comparisons: count,
      fewestDifferingProbes: min,
      closest: low,
      seconds: (Date.now() - t0) / 1000
    })
  );
} else {
  let n = 0;
  const errors = [];
  for (let s = from; s <= to; s++) {
    const B = SD.battery(s),
      rnd = SD.rng(s * 7 + 3);
    for (const e of L) {
      const R = SD.detect(
        B,
        B.probes.map((p) => SD.record(e.sort, p.keys, { rnd: rnd })),
        { libraryOnly: true }
      );
      n++;
      const got = R.exact.map((x) => x.entry.id).join();
      if (got !== e.id || R.level !== 'library') errors.push([s, e.id, R.level, got]);
    }
  }
  console.log(
    JSON.stringify({
      seeds: [from, to],
      sorts: L.length,
      identifications: n,
      errors: errors.length,
      which: errors.slice(0, 40),
      seconds: (Date.now() - t0) / 1000
    })
  );
}
