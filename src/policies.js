/* Merge policies on run lengths: which adjacent runs does a run-adaptive mergesort merge, and in which order? A policy
 * maps the run lengths to the order in which the gaps between the runs are closed (gap g lies between the runs g and
 * g + 1). That order determines the merge tree. The rules are those of the papers and of the libraries that use them;
 * see `ref`. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {});
  const PO = (SD.policies = {});
  const total = (L) => L.reduce((s, x) => s + x, 0);

  /* ---------- the run stack ----------
   * st holds the runs { lo, hi, len, start } from the bottom to the top. join(i) merges st[i] and st[i + 1]; onJoin is
   * told about it, so that the same rules serve on run lengths alone and inside a sort (family.js). done: the gaps in
   * the order in which they were closed. */
  PO.Stack = function (onJoin) {
    const st = [],
      done = [];
    return {
      st,
      done,
      push(run) {
        st.push(run);
      },
      join(i) {
        const a = st[i],
          b = st[i + 1];
        done.push(a.hi);
        if (onJoin) onJoin(a, b);
        st.splice(i, 2, { lo: a.lo, hi: b.hi, start: a.start, len: a.len + b.len, power: b.power });
      },
      top() {
        while (st.length > 1) this.join(st.length - 2);
      }, // merge from the top down to the bottom
      force() {
        while (st.length > 1) {
          let i = st.length - 2;
          if (i > 0 && st[i - 1].len < st[i + 1].len) i--;
          this.join(i);
        }
      } // Timsort's merge_force_collapse
    };
  };

  /* node power: the first bit in which the midpoints of the two runs, as fractions of n, differ */
  PO.power = function (start, a, b, n) {
    let x = 2 * start + a,
      y = x + a + b,
      p = 0;
    for (;;) {
      p++;
      if (x >= n) {
        x -= n;
        y -= n;
      } else if (y >= n) return p;
      x *= 2;
      y *= 2;
    }
  };
  const pow2above = (n) => {
    let p = 1;
    while (p <= n) p *= 2;
    return p;
  };

  /* rules that decide while the runs come in: before(S, run) and after(S) a run is pushed, finish(S) when there are no
   * more */
  const top = (S) => S.top(),
    force = (S) => S.force();
  const powersort = (end, cheat) => (n) => {
    const N = cheat ? pow2above(n) : n;
    return {
      before(S, run) {
        const st = S.st;
        if (!st.length) return;
        const t = st[st.length - 1],
          p = PO.power(t.start, t.len, run.len, N);
        while (st.length > 1 && st[st.length - 2].power > p) S.join(st.length - 2);
        st[st.length - 1].power = p;
      },
      finish: end
    };
  };
  const whileTop = (step, end) => () => ({
    after(S) {
      while (S.st.length > 1 && step(S, S.st));
    },
    finish: end || top
  });
  const timsort = (rules) =>
    whileTop((S, st) => {
      const n = st.length - 2,
        len = (k) => st[k].len;
      if ((n > 0 && len(n - 1) <= len(n) + len(n + 1)) || (rules === 4 && n > 1 && len(n - 2) <= len(n - 1) + len(n))) {
        S.join(len(n - 1) < len(n + 1) ? n - 1 : n);
        return true;
      }
      if (len(n) <= len(n + 1)) {
        S.join(n);
        return true;
      }
      return false;
    }, force); // with four rules, force and top are the same: a run is always longer than the two above it together
  const level = (x, c) => {
    let e = 0,
      y = c;
    while (y * 2 <= x) {
      y *= 2;
      e++;
    }
    while (y > x) {
      y /= 2;
      e--;
    }
    return e;
  };
  const shivers = (byLength) => (n) => {
    const c = byLength ? n + 1 : 1;
    return whileTop((S, st) => {
      const h = st.length;
      if (h < 3 || level(st[h - 3].len, c) > Math.max(level(st[h - 2].len, c), level(st[h - 1].len, c))) return false;
      S.join(h - 3);
      return true;
    })();
  }; // Juge 2020, Algorithm 1
  const topTwo = (rule) =>
    whileTop((S, st) => {
      const h = st.length;
      if (!rule(st[h - 2].len, st[h - 1].len)) return false;
      S.join(h - 2);
      return true;
    });
  const alphaMerge = (alpha) =>
    whileTop((S, st) => {
      // Buss and Knop 2019: 2-merge sort, and alpha-merge sort for alpha < 2
      const h = st.length,
        z = st[h - 1].len,
        y = st[h - 2].len,
        x = h > 2 ? st[h - 3].len : Infinity;
      if (!(y < alpha * z || (alpha < 2 && x < alpha * y))) return false;
      S.join(x < z ? h - 3 : h - 2);
      return true;
    });
  /* run lengths in, order of the gaps out */
  const plan = (make) => (L) => {
    const S = PO.Stack(null),
      P = make(total(L));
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
  function topDown(L, cut) {
    const done = [];
    (function go(i, j) {
      if (i >= j) return;
      const k = cut(i, j);
      go(i, k);
      go(k + 1, j);
      done.push(k);
    })(0, L.length - 1);
    return done;
  }
  const ends = (L) => {
    const e = [0];
    for (const x of L) e.push(e[e.length - 1] + x);
    return e;
  };
  const peeksort = (right) => (L) => {
    const e = ends(L);
    return topDown(L, (i, j) => {
      const m = e[i] + e[j + 1];
      let k = i;
      for (let q = i + 1; q < j; q++) {
        const d = Math.abs(2 * e[q + 1] - m),
          b = Math.abs(2 * e[k + 1] - m);
        if (d < b || (right && d === b)) k = q;
      }
      return k;
    });
  };
  const byCount = (up) => (L) => topDown(L, (i, j) => i + ((j - i + 1 + (up ? 1 : 0)) >> 1) - 1);
  function rounds(L) {
    // Knuth's list merge sort, Haskell: neighbors in pairs, round after round
    let b = L.map((x, i) => ({ lo: i, hi: i }));
    const done = [];
    while (b.length > 1) {
      const c = [];
      for (let i = 0; i < b.length; i += 2)
        if (i + 1 < b.length) {
          done.push(b[i].hi);
          c.push({ lo: b[i].lo, hi: b[i + 1].hi });
        } else c.push(b[i]);
      b = c;
    }
    return done;
  }
  function shortest(L) {
    // the shortest run with the shorter of its neighbors, ties to the left
    const b = L.map((x, i) => ({ lo: i, hi: i, len: x })),
      done = [];
    while (b.length > 1) {
      let s = 0;
      for (let i = 1; i < b.length; i++) if (b[i].len < b[s].len) s = i;
      const l = s ? b[s - 1].len : Infinity,
        r = s < b.length - 1 ? b[s + 1].len : Infinity,
        i = l <= r ? s - 1 : s;
      done.push(b[i].hi);
      b.splice(i, 2, { lo: b[i].lo, hi: b[i + 1].hi, len: b[i].len + b[i + 1].len });
    }
    return done;
  }
  function cheapestPair(L) {
    // always the two neighbors that are shortest together, ties to the left
    const b = L.map((x, i) => ({ lo: i, hi: i, len: x })),
      done = [];
    while (b.length > 1) {
      let s = 0;
      for (let i = 1; i + 1 < b.length; i++) if (b[i].len + b[i + 1].len < b[s].len + b[s + 1].len) s = i;
      done.push(b[s].hi);
      b.splice(s, 2, { lo: b[s].lo, hi: b[s + 1].hi, len: b[s].len + b[s + 1].len });
    }
    return done;
  }
  function optimal(L) {
    // the cheapest merge tree there is (dynamic programming)
    const r = L.length,
      e = ends(L),
      C = [],
      K = [];
    for (let i = 0; i < r; i++) {
      C.push(new Float64Array(r));
      K.push(new Int32Array(r));
    }
    for (let w = 1; w < r; w++)
      for (let i = 0; i + w < r; i++) {
        const j = i + w;
        let best = Infinity,
          k = i;
        for (let q = i; q < j; q++) {
          const c = C[i][q] + C[q + 1][j];
          if (c < best) {
            best = c;
            k = q;
          }
        }
        C[i][j] = best + e[j + 1] - e[i];
        K[i][j] = k;
      }
    return topDown(L, (i, j) => K[i][j]);
  }
  function bisection(L) {
    // Munro and Wild's Method 2 with empty levels: cut at 1/2, then 1/4 or 3/4, ... of the whole row
    const n = total(L),
      mid = [];
    let s = 0;
    for (const x of L) {
      mid.push(2 * s + x);
      s += x;
    }
    const done = [];
    (function go(i, j, lo, d) {
      if (i >= j) return;
      const cut = 2 * lo + 1,
        D = 2 * d;
      let k = i + 1;
      while (k < j && mid[k] * D < cut * 2 * n) k++;
      go(i, k - 1, 2 * lo, D);
      go(k, j, cut, D);
      done.push(k - 1);
    })(0, L.length - 1, 0, 1);
    return done;
  }

  const MW = 'https://www.wild-inter.net/publications/munro-wild-2018',
    JU = 'https://arxiv.org/abs/1809.08411',
    BK = 'https://arxiv.org/abs/1801.04641';
  PO.list = [
    {
      id: 'powersort',
      name: 'Powersort',
      make: powersort(top),
      what: 'node powers, and the rest of the stack from the top down',
      ref: ['Munro and Wild 2018', MW]
    },
    {
      id: 'powersort-force',
      name: 'Powersort as in CPython',
      make: powersort(force),
      what: 'node powers, but when all runs are found the stack is emptied by Timsort’s merge_force_collapse, as in CPython and V8',
      ref: ['CPython, listsort.txt', 'https://github.com/python/cpython/blob/main/Objects/listsort.txt']
    },
    {
      id: 'powercheat',
      name: 'PowerCheat',
      make: powersort(top, true),
      what: 'node powers as if the length were the next power of two',
      ref: ['Tim Peters, runstack.py', 'https://bugs.python.org/issue34561']
    },
    {
      id: 'timsort4',
      name: 'Timsort with four rules',
      make: timsort(4),
      what: 'the stack rules of Timsort with the fourth rule of 2015',
      ref: ['de Gouw et al. 2015', 'https://github.com/python/cpython/issues/67703']
    },
    {
      id: 'timsort3',
      name: 'Timsort with three rules',
      make: timsort(3),
      what: 'the stack rules of Timsort as they were until 2015, with the invariant that does not hold',
      ref: ['Peters 2002', 'https://github.com/python/cpython/issues/67703']
    },
    {
      id: 'peeksort',
      name: 'Peeksort',
      run: peeksort(false),
      what: 'top down: cut at the end of a run that is closest to the middle',
      ref: ['Munro and Wild 2018', MW]
    },
    {
      id: 'peeksort-right',
      name: 'Peeksort, ties to the right',
      run: peeksort(true),
      what: 'top down: cut at the end of a run that is closest to the middle',
      ref: ['Munro and Wild 2018', MW]
    },
    {
      id: 'bisection',
      name: 'Bisection (Method 2)',
      run: bisection,
      what: 'top down: cut the whole row at 1/2, then at 1/4 or 3/4, ...',
      ref: ['Munro and Wild 2018', MW]
    },
    {
      id: 'shivers-adaptive',
      name: 'Adaptive ShiversSort',
      make: shivers(false),
      what: 'Timsort’s shape, but the rules compare ⌊log₂ length⌋',
      ref: ['Jugé 2020', JU]
    },
    {
      id: 'shivers-length',
      name: 'Length-adaptive ShiversSort',
      make: shivers(true),
      what: 'like adaptive ShiversSort, with levels relative to n',
      ref: ['Jugé 2020', JU]
    },
    {
      id: 'shivers-original',
      name: 'ShiversSort',
      make: topTwo((y, z) => level(y, 1) <= level(z, 1)),
      what: 'merge the top two while the lower one is not on a higher power-of-two level',
      ref: ['Shivers 2002; Buss and Knop 2019', BK]
    },
    {
      id: 'alpha-stack-2',
      name: 'α-StackSort (α = 2)',
      make: topTwo((y, z) => y <= 2 * z),
      what: 'merge the top two while |Y| ≤ 2|Z|',
      ref: ['Auger, Nicaud, Pivoteau 2015', 'https://hal.science/hal-01212839']
    },
    {
      id: 'alpha-stack-1',
      name: 'α-StackSort (α = 1)',
      make: topTwo((y, z) => y <= z),
      what: 'merge the top two while |Y| ≤ |Z|',
      ref: ['Auger, Nicaud, Pivoteau 2015', 'https://hal.science/hal-01212839']
    },
    {
      id: 'merge-2',
      name: '2-merge sort',
      make: alphaMerge(2),
      what: 'three runs on top of the stack: while |Y| < 2|Z|, merge Y with the shorter neighbor',
      ref: ['Buss and Knop 2019', BK]
    },
    {
      id: 'merge-phi',
      name: 'α-merge sort (α = 1.62)',
      make: alphaMerge(1.62),
      what: 'three runs on top of the stack, with a factor just above the golden ratio',
      ref: ['Buss and Knop 2019', BK]
    },
    {
      id: 'rounds',
      name: 'Natural merge sort, in rounds',
      how: 'in rounds, neighbor with neighbor',
      run: rounds,
      what: 'neighbors in pairs from left to right, round after round, whatever their lengths',
      ref: ['Knuth, TAOCP 3, 5.2.4', null]
    },
    {
      id: 'halves',
      name: 'Halves by number of runs',
      how: 'by halves, as many runs on the left as on the right',
      run: byCount(false),
      what: 'top down: as many runs on the left as on the right, whatever their lengths',
      ref: ['folklore', null]
    },
    {
      id: 'halves-up',
      name: 'Halves, the larger one left',
      how: 'by halves of their number, the larger one left',
      run: byCount(true),
      what: 'top down: as many runs on the left as on the right, whatever their lengths',
      ref: ['folklore', null]
    },
    {
      id: 'one-by-one',
      name: 'One run after the other',
      how: 'one after the other into what is sorted already',
      make: topTwo(() => true),
      what: 'every new run is merged into everything before it',
      ref: ['folklore', null]
    },
    {
      id: 'shortest',
      name: 'Shortest run first',
      how: 'the shortest one first',
      run: shortest,
      what: 'the shortest run is merged with the shorter of its neighbors',
      ref: ['folklore', null]
    },
    {
      id: 'cheapest-pair',
      name: 'Cheapest pair first',
      how: 'the cheapest pair first',
      run: cheapestPair,
      what: 'always merge the two neighbors that are shortest together',
      ref: ['folklore', null]
    },
    {
      id: 'optimal',
      name: 'Optimal merge tree',
      how: 'in the best possible order',
      run: optimal,
      what: 'the cheapest of all merge trees (optimal alphabetic tree)',
      ref: ['Hu and Tucker 1971; Knuth, TAOCP 3, 6.2.2', null]
    }
  ];
  /* make: decides while the runs come in; run: needs all runs first */
  PO.list.forEach((p) => {
    p.online = !!p.make;
    if (p.make) p.run = plan(p.make);
  });
  PO.byId = (id) => PO.list.find((p) => p.id === id);
  PO.how = (p) => p.how || 'like ' + p.name; // for sentences: it merges its runs ...

  /* the merge tree of an order of gaps: for every gap, the first and the last run of the merge that closes it */
  PO.tree = function (order, r) {
    const lo = [],
      hi = [],
      key = new Array(r - 1);
    for (let i = 0; i < r; i++) (lo.push(i), hi.push(i)); // lo[end of a block], hi[start of a block]
    for (const g of order) {
      const a = lo[g],
        b = hi[g + 1];
      key[g] = a + '-' + b;
      hi[a] = b;
      lo[b] = a;
    }
    return key;
  };
  PO.key = (order, r) => PO.tree(order, r).join(' ');
  PO.cost = (order, L) => {
    const e = ends(L);
    return PO.tree(order, L.length).reduce((s, k) => {
      const [a, b] = k.split('-');
      return s + e[+b + 1] - e[+a];
    }, 0);
  };
  /* the same rule, but the runs are found from right to left */
  PO.mirrored = (p) => ({
    id: p.id + '-rtl',
    name: p.name + ', from right to left',
    how: p.how && p.how + ', from right to left',
    online: p.online,
    what: p.what,
    ref: p.ref,
    run: (L) => p.run(L.slice().reverse()).map((g) => L.length - 2 - g)
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
