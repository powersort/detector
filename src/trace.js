/* Probes, traces, replays.
 * A probe is a list of keys; element i of the input has the key keys[i].
 * A trace is the list of all questions that a sort asked its comparison function: x0 y0 x1 y1 ..., where x and y say
 * where the two elements stood in the input. Since the answers follow from the probe, the questions are all there is to
 * know about a comparison sort. A trace ends after CAP * n questions, so that quadratic sorts do not fill the disk. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {});
  SD.CAP = 50;
  SD.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* Sorts are called with (a, cmp, x). x is for the sorts that need more than a comparison function:
   *   x.pick, x.upTo    choices of a family of sorts, see solve.js
   *   x.random(k)       a random number 0..k-1, only while a trace is written
   *   x.see()           the next question of the trace, only in a replay. So a sort that uses chance can find out what
   *                     came up
   *   x.threw(k, dull)  tells, only in a replay, that the dice had k sides. dull: they show what a rule without dice
   *                     would have said (true, false or unknown)
   *   x.shuffle(a)      brings a into a random order. In a replay nobody knows which one; it shows, little by little,
   *                     in the questions */
  SD.chance = (rnd) => ({
    see: null,
    threw: null,
    random: (k) => Math.floor(rnd() * k),
    shuffle(b) {
      for (let i = b.length - 1; i > 0; i--) {
        const j = this.random(i + 1),
          t = b[i];
        b[i] = b[j];
        b[j] = t;
      }
    }
  });
  const TOO_MANY = { tooMany: true };
  /* let `sort` sort a probe, and write down what it asks. sort(a, cmp) sorts the array a in place, or returns a sorted
   * one. */
  SD.record = function (sort, keys, o) {
    o = o || {};
    const n = keys.length,
      cap = 2 * SD.CAP * n,
      a = new Array(n);
    let q = new Int32Array(Math.min(cap, 64 * n + 64)),
      m = 0,
      asked = 0;
    const most = o.most || 50 * n * n + 10000,
      x = Object.assign(o.x || {}, SD.chance(o.rnd || Math.random));
    for (let i = 0; i < n; i++) a[i] = i;
    const cmp = function (x, y) {
      if (!(x >= 0 && y >= 0)) throw new Error('it asks about something that is not an element');
      if (m < cap) {
        if (m + 2 > q.length) {
          const r = new Int32Array(Math.min(cap, 2 * q.length));
          r.set(q);
          q = r;
        }
        q[m++] = x;
        q[m++] = y;
      }
      if (++asked > most) throw TOO_MANY;
      return keys[x] - keys[y];
    };
    let error = null,
      b = a;
    try {
      b = sort(a, cmp, x) || a;
    } catch (e) {
      error = e === TOO_MANY ? 'it does not come to an end' : String((e && e.message) || e);
    }
    return { q: q.slice(0, m), out: Array.from(b), asked: asked, error: error };
  };

  const STOP = { stop: true };
  /* does `sort` ask exactly the questions of this trace? Gives how many it asks alike, and whether that is all of them.
   * It is stopped at its first other question, which rules it out: a deterministic sort cannot have written this trace.
   * loose: the two elements of a question may be swapped. x: the choices of a family of sorts */
  SD.replay = function (sort, keys, trace, o) {
    const q = trace.q,
      m = q.length,
      n = keys.length,
      capped = m >= 2 * SD.CAP * n,
      loose = !!(o && o.loose),
      a = new Array(n),
      X = (o && o.x) || {};
    let k = 0,
      other = null,
      name = null,
      taken = null,
      odds = 0,
      dull = 0,
      wild = false;
    for (let i = 0; i < n; i++) a[i] = i;
    X.random = null;
    X.see = () => (k < m ? [q[k], q[k + 1]] : null);
    X.threw = (sides, plain) => {
      const l = Math.log(sides);
      odds += l;
      if (plain) dull += l;
      else if (plain === false) wild = true;
    };
    X.shuffle = () => {
      name = new Int32Array(n).fill(-1);
      taken = new Uint8Array(n);
      if (n > 1) X.threw(n * (n - 1));
    };
    const same = (x, y, u, v) => {
      // is x, y the question u, v? After a shuffle x and y are only names of elements that are not known yet
      if (!name) return x === u && y === v;
      const nx = name[x],
        ny = name[y];
      if (nx >= 0 ? nx !== u : taken[u]) return false;
      if (x === y) {
        if (u !== v) return false;
      } else if (ny >= 0 ? ny !== v : taken[v] || u === v) return false;
      name[x] = u;
      name[y] = v;
      taken[u] = taken[v] = 1;
      return true;
    };
    const cmp = function (x, y) {
      if (k >= m) {
        if (capped) {
          k = m + 2;
          throw STOP;
        }
        other = [x, y];
        throw STOP;
      }
      if (!same(x, y, q[k], q[k + 1]) && !(loose && same(x, y, q[k + 1], q[k]))) {
        other = name ? null : [x, y];
        k = -k - 1;
        throw STOP;
      }
      k += 2;
      return name ? keys[name[x]] - keys[name[y]] : keys[x] - keys[y];
    };
    try {
      sort(a, cmp, X);
    } catch (e) {
      if (e !== STOP) {
        if (e && e.fork) return { fork: e, same: k >> 1 };
        other = other || ['error', String((e && e.message) || e)];
      }
    }
    if (k < 0) return { same: (-k - 1) >> 1, all: false, other: other };
    /* odds, dull: logarithms of the number of ways in which the dice could have fallen, and of those throws that a rule
     * would explain as well */
    if (k > m) return { same: m >> 1, all: true, other: null, odds: odds, dull: dull, wild: wild };
    return { same: k >> 1, all: k === m && !other, other: other, odds: odds, dull: dull, wild: wild };
  };

  /* the text format of the adapters: a line of keys for every probe, a line "x y x y ... | order" for every trace, #
   * for remarks, which the adapters copy, so that the traces name their battery */
  SD.probesText = (B) =>
    '# probes of the sort detector, battery ' +
    B.name +
    ', format 1, checksum ' +
    SD.checksum(B) +
    '\n' +
    B.probes.map((p) => Array.from(p.keys).join(' ')).join('\n') +
    '\n';
  SD.parseTraces = function (text) {
    const T = [];
    let name = null,
      checksum = null;
    const lines = text.split('\n');
    for (let li = 0; li < lines.length; li++) {
      const s = lines[li];
      if (!s) continue;
      if (s.charCodeAt(0) === 35) {
        const h = /battery (\S+),/.exec(s),
          c = /checksum ([0-9a-f]+)/.exec(s);
        if (h) name = h[1];
        if (c) checksum = c[1];
        continue;
      }
      if (!s.trim()) continue;
      const bar = s.indexOf('|'),
        left = bar < 0 ? s : s.slice(0, bar),
        q = [];
      let v = -1;
      for (let i = 0; i <= left.length; i++) {
        const c = i < left.length ? left.charCodeAt(i) : 32;
        if (c >= 48 && c <= 57) v = (v < 0 ? 0 : v * 10) + c - 48;
        else if (v >= 0) {
          q.push(v);
          v = -1;
        } else if (c !== 32 && c !== 9 && c !== 13 && c !== 44)
          throw new Error('line ' + (li + 1) + ': only numbers are expected, but there is ' + JSON.stringify(left[i]));
      }
      if (q.length % 2) throw new Error('line ' + (li + 1) + ': an odd number of numbers before the bar');
      T.push({
        q: Int32Array.from(q),
        out:
          bar < 0
            ? null
            : s
                .slice(bar + 1)
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .map(Number)
      });
    }
    return { name: name, checksum: checksum, traces: T };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
