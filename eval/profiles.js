#!/usr/bin/env node
/* Looks for the run lengths in src/probes.js (SD.PROFILES): few inputs with planted runs on which any two merge
 * policies merge in a different order, and on which also a policy that treats ties in another way (< instead of <=)
 * shows. Greedy choice among random candidates.
 *   node eval/profiles.js [SEED] [on how many inputs any two have to differ] [longest input] */
const SD = require('../src/all.js'),
  PO = SD.policies,
  seed = +(process.argv[2] || 1),
  NEED = +(process.argv[3] || 3),
  MAX = +(process.argv[4] || 1100),
  MIN = 66,
  rnd = SD.rng(seed),
  int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)),
  sum = (L) => L.reduce((a, b) => a + b, 0);
const plan = (make) => (L) => {
  const S = PO.Stack(null),
    P = make(sum(L));
  let start = 0;
  L.forEach((len, i) => {
    const run = { lo: i, hi: i, len: len, start: start };
    if (P.before) P.before(S, run);
    S.push(run);
    if (P.after) P.after(S);
    start += len;
  });
  P.finish(S);
  return S.done;
};
/* Timsort where some of the comparisons of lengths are strict (or not): f has the letters of those that differ from the
 * usual rules */
const tim = (four, f) => {
  const le = (x, y, c) => (f.includes(c) ? x < y : x <= y),
    lt = (x, y, c) => (f.includes(c) ? x <= y : x < y);
  return plan(() => ({
    after(S) {
      for (;;) {
        const st = S.st,
          n = st.length - 2,
          len = (k) => st[k].len;
        if (n < 0) return;
        if (
          (n > 0 && le(len(n - 1), len(n) + len(n + 1), 'a')) ||
          (four && n > 1 && le(len(n - 2), len(n - 1) + len(n), 'b'))
        )
          S.join(lt(len(n - 1), len(n + 1), 'c') ? n - 1 : n);
        else if (le(len(n), len(n + 1), 'd')) S.join(n);
        else return;
      }
    },
    finish(S) {
      while (S.st.length > 1) {
        let i = S.st.length - 2;
        if (i > 0 && lt(S.st[i - 1].len, S.st[i + 1].len, 'e')) i--;
        S.join(i);
      }
    }
  }));
};
/* Powersort with midpoints that are rounded down, or with > instead of >= */
const power = (f) => {
  const p = (start, a, b, n) => {
    let x = 2 * start + a,
      y = x + a + b,
      k = 0;
    if (f === 'r') {
      x -= x & 1;
      y -= y & 1;
    }
    for (; k < 60;) {
      k++;
      const over = (v) => (f === 's' ? v > n : v >= n);
      if (over(x)) {
        x -= n;
        y -= n;
      } else if (over(y)) return k;
      x *= 2;
      y *= 2;
    }
    return k;
  };
  return plan((n) => ({
    before(S, run) {
      const st = S.st;
      if (!st.length) return;
      const t = st[st.length - 1],
        q = p(t.start, t.len, run.len, n);
      while (st.length > 1 && st[st.length - 2].power > q) S.join(st.length - 2);
      st[st.length - 1].power = q;
    },
    finish(S) {
      S.top();
    }
  }));
};
const mirror = (run) => (L) => run(L.slice().reverse()).map((g) => L.length - 2 - g),
  named = PO.list.map((p) => [p.id, p.run]),
  ties = [];
for (const four of [true, false])
  for (const c of four ? 'abcde' : 'acde')
    ties.push(['timsort' + (four ? 4 : 3) + ' ' + c, tim(four, c), four ? 'timsort4' : 'timsort3']);
ties.push(['powersort s', power('s'), 'powersort'], ['powersort r', power('r'), 'powersort']);
const all = named.concat(
    named.map(([id, r]) => [id + '-rtl', mirror(r)]),
    ties,
    ties.map(([id, r, of]) => [id + ' rtl', mirror(r), of + '-rtl'])
  ),
  at = new Map(all.map((x, i) => [x[0], i])),
  pairs = [];
for (let i = 0; i < 2 * named.length; i++) for (let j = 0; j < i; j++) pairs.push([i, j, NEED]);
for (let i = 2 * named.length; i < all.length; i++) pairs.push([i, at.get(all[i][2]), 2]);
/* candidates: random lengths; and lengths that are sums or repetitions of others, for the ties */
const cand = [],
  push = (L) => {
    if (sum(L) > MAX || L.length < 3 || L.some((l) => l < MIN)) return;
    cand.push({ L: L, o: all.map((p) => p[1](L).join()), s: sum(L) });
  };
for (const L of SD.PROFILES) push(L);
while (cand.length < 14000) {
  const m = int(4, 8),
    f = rnd() * 3,
    L = [];
  for (let i = 0; i < m; i++) {
    const r = rnd(),
      old = () => L[int(0, i - 1)];
    L.push(
      i && r < 0.2
        ? old()
        : i > 1 && r < 0.45
          ? L[i - 1] + L[i - 2]
          : i > 1 && r < 0.55
            ? Math.abs(L[i - 2] - L[i - 1])
            : i && r < 0.62
              ? 2 * old()
              : MIN + Math.floor(-Math.log(1 - rnd()) * 18 * f * (rnd() < 0.3 ? 4 : 1))
    );
  }
  push(rnd() < 0.4 ? L.reverse() : L);
}
const possible = pairs.map(([i, j, need]) => {
    let c = 0;
    for (const x of cand) if (x.o[i] !== x.o[j]) c++;
    return Math.min(need, c);
  }),
  left = new Map();
pairs.forEach(([i, j], k) => {
  if (possible[k]) left.set(k, possible[k]);
});
const never = pairs.filter((p, k) => !possible[k]).map(([i, j]) => all[i][0] + ' = ' + all[j][0]);
if (never.length) console.log('never different:', never.join(', '));
let pick = [];
while (left.size && pick.length < 60) {
  let best = null,
    most = -1;
  for (const x of cand) {
    if (x.used) continue;
    let g = 0;
    for (const [k, v] of left) if (x.o[pairs[k][0]] !== x.o[pairs[k][1]]) g += v;
    g /= x.s + 100;
    if (g > most) {
      most = g;
      best = x;
    }
  }
  if (most <= 0) break;
  best.used = true;
  pick.push(best);
  for (const [k, v] of [...left])
    if (best.o[pairs[k][0]] !== best.o[pairs[k][1]]) {
      if (v === 1) left.delete(k);
      else left.set(k, v - 1);
    }
}
const enough = (S) =>
  pairs.every(([i, j], k) => {
    let c = 0;
    for (const x of S) if (x.o[i] !== x.o[j]) c++;
    return c >= possible[k];
  });
for (const x of pick.slice().sort((a, b) => b.s - a.s)) {
  const S = pick.filter((y) => y !== x);
  if (enough(S)) pick = S;
}
console.log(pick.length + ' inputs, ' + sum(pick.map((x) => x.s)) + ' elements');
console.log(JSON.stringify(pick.map((x) => x.L)));
