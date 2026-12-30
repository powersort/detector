#!/usr/bin/env node
/* Looks for the inputs of the card (INPUTS in gadget/check.js): lengths of runs that Powersort merges in an order of its
 * own, Timsort in another one, and every other merge policy, also from right to left, in still others. This also has to
 * hold if every run is one element longer or shorter, so that it does not depend on how a library rounds.
 *   node eval/card.js [SEED] [SECONDS]    the shortest input for every pair of orders
 *   node eval/card.js --check             does it hold for the inputs of the card? tries all lengths that are off by one */
const SD = require('../src/all.js'),
  { INPUTS } = require('../gadget/check.js'),
  PO = SD.policies;
const all = PO.list.concat(PO.list.map(PO.mirrored)),
  is = (re) => all.filter((p) => re.test(p.id)),
  power = is(/^powersort(-force)?$/),
  tim = is(/^timsort[34]$/),
  others = all.filter((p) => !power.includes(p) && !tim.includes(p)),
  order = (p, L) => p.run(L).join(' ');
/* the orders of Powersort and Timsort, if they are what we look for */
function orders(L) {
  const a = order(power[0], L),
    b = order(tim[0], L);
  if (a === b || power.some((p) => order(p, L) !== a) || tim.some((p) => order(p, L) !== b)) return null;
  return others.some((p) => [a, b].includes(order(p, L))) ? null : a + ' | ' + b;
}

/* for how many of the 3^r ways to change the lengths by at most one is that still so? */
function steady(L) {
  const want = orders(L),
    ways = 3 ** L.length;
  let good = 0;
  for (let k = 0; k < ways; k++)
    if (orders(L.map((l, i) => l + (Math.floor(k / 3 ** i) % 3) - 1)) === want) good++;
    else if (process.argv[2] !== '--check') return false;
  return process.argv[2] === '--check' ? `${good} of ${ways}` : true;
}

if (process.argv[2] === '--check')
  for (const input of INPUTS) console.log(input.runs.join(' ') + ': ' + steady(input.runs));
else {
  const rnd = SD.rng(+(process.argv[2] || 1)),
    int = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
    end = Date.now() + 1000 * (process.argv[3] || 60),
    best = new Map();
  while (Date.now() < end) {
    const L = Array.from({ length: int(5, 9) }, () =>
        rnd() < 0.6 ? int(66, 90) : rnd() < 0.6 ? int(66, 160) : int(120, 330)
      ),
      n = L.reduce((a, b) => a + b),
      o = n < 1300 && orders(L);
    if (!o || (best.has(o) && best.get(o).n <= n)) continue;
    let fine = true; // a quick look before the long one
    for (let k = 0; k < 50 && fine; k++) fine = orders(L.map((l) => l + int(-1, 1))) === o;
    if (fine && steady(L)) best.set(o, { n: n, L: L });
  }
  for (const [o, b] of [...best].sort((x, y) => x[1].n - y[1].n)) console.log(`n = ${b.n}: ${b.L.join(' ')}   ${o}`);
}
