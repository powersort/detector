/* Families of sorts with open choices. The detector finds the choices from the trace (solve.js).
 * A member asks x.pick(name, options) when it first needs a choice, and x.upTo(name, value) when it compares a length
 * with a threshold that it does not know. So only choices that matter for a trace are ever made. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    T = SD.tim,
    M = SD.merge,
    H = SD.heap,
    PO = SD.policies,
    swap = H.swap;
  const F = (SD.families = {});
  const opt = (o) => {
    const list = Object.keys(o);
    return { ids: list, of: o };
  };
  const pick = (x, name, O) => O.of[x.pick(name, O.ids)];

  /* ================================================================ insertion sorts
   * a[lo..start) is sorted, the rest is inserted one by one. For the texts: `say`. */
  const lift = (a, i, j) => {
    const p = a[i];
    for (let k = i; k > j; k--) a[k] = a[k - 1];
    a[j] = p;
  };
  const linear = (less) => (a, lo, hi, start, cmp) => {
    for (let i = start; i < hi; i++) {
      const p = a[i];
      let j = i;
      while (j > lo && less(cmp, p, a[j - 1])) {
        a[j] = a[j - 1];
        j--;
      }
      a[j] = p;
    }
  };
  const binary = (less) => (a, lo, hi, start, cmp) => {
    for (let i = start; i < hi; i++) {
      let l = lo,
        r = i;
      while (l < r) {
        const m = l + ((r - l) >> 1);
        if (less(cmp, a[i], a[m])) r = m;
        else l = m + 1;
      }
      lift(a, i, l);
    }
  };
  const RL = (cmp, right, left) => cmp(right, left) < 0,
    LR = (cmp, right, left) => cmp(left, right) > 0;
  const LRlt = (cmp, right, left) => !(cmp(left, right) < 0),
    RLle = (cmp, right, left) => cmp(right, left) <= 0; // not stable: equal elements change places
  F.INSERT = opt({
    linear: { say: 'linear insertion from the right', run: linear(RL) },
    'linear-lr': { say: 'linear insertion from the right', run: linear(LR) },
    binary: { say: 'binary insertion', run: binary(RL) },
    'binary-lr': { say: 'binary insertion', run: binary(LR) },
    guarded: {
      say: 'linear insertion that looks at the first element first',
      run: (a, lo, hi, start, cmp) => {
        for (let i = start; i < hi; i++) {
          const p = a[i];
          let j = i;
          if (cmp(p, a[lo]) < 0) j = lo;
          else while (cmp(p, a[j - 1]) < 0) j--;
          lift(a, i, j);
        }
      }
    },
    'linear-unstable': { say: 'linear insertion from the right that passes equal elements', run: linear(RLle) },
    'linear-lr-unstable': { say: 'linear insertion from the right that passes equal elements', run: linear(LRlt) },
    'binary-inclusive': {
      say: 'binary insertion',
      run: (a, lo, hi, start, cmp) => {
        for (let i = start; i < hi; i++) {
          let l = lo,
            r = i - 1;
          while (l <= r) {
            const m = (l + r) >> 1;
            if (cmp(a[i], a[m]) < 0) r = m - 1;
            else l = m + 1;
          }
          lift(a, i, l);
        }
      }
    },
    'binary-inclusive-lr': {
      say: 'binary insertion',
      run: (a, lo, hi, start, cmp) => {
        for (let i = start; i < hi; i++) {
          let l = lo,
            r = i - 1;
          while (l <= r) {
            const m = (l + r) >> 1;
            if (cmp(a[m], a[i]) > 0) r = m - 1;
            else l = m + 1;
          }
          lift(a, i, l);
        }
      }
    },
    'from-left': {
      say: 'linear insertion from the left',
      run: (a, lo, hi, start, cmp) => {
        for (let i = start; i < hi; i++) {
          let j = lo;
          while (j < i && !(cmp(a[i], a[j]) < 0)) j++;
          lift(a, i, j);
        }
      }
    },
    'from-left-lr': {
      say: 'linear insertion from the left',
      run: (a, lo, hi, start, cmp) => {
        for (let i = start; i < hi; i++) {
          let j = lo;
          while (j < i && cmp(a[j], a[i]) <= 0) j++;
          lift(a, i, j);
        }
      }
    },
    selection: {
      say: 'selection of the minimum',
      run: (a, lo, hi, start, cmp) => {
        for (let i = lo; i < hi - 1; i++) {
          let m = i;
          for (let j = i + 1; j < hi; j++) if (cmp(a[j], a[m]) < 0) m = j;
          swap(a, i, m);
        }
      }
    }
  });

  /* ================================================================ merging a[lo..mid) and a[mid..hi) */
  const forward = (less) => (S, lo, mid, hi) => {
    const a = S.a,
      b = a.slice(lo, hi),
      m = mid - lo,
      e = hi - lo;
    let i = 0,
      j = m,
      k = lo;
    while (i < m && j < e) a[k++] = less(S.cmp, b[j], b[i]) ? b[j++] : b[i++];
    while (i < m) a[k++] = b[i++];
    while (j < e) a[k++] = b[j++];
  };
  const backward = (less) => (S, lo, mid, hi) => {
    const a = S.a,
      b = a.slice(lo, hi),
      m = mid - lo;
    let i = m - 1,
      j = hi - lo - 1,
      k = hi - 1;
    while (i >= 0 && j >= m) a[k--] = less(S.cmp, b[j], b[i]) ? b[i--] : b[j--];
    while (i >= 0) a[k--] = b[i--];
    while (j >= m) a[k--] = b[j--];
  };
  const smaller = (less, strict) => {
    const f = forward(less),
      g = backward(less);
    return (S, lo, mid, hi) =>
      (strict ? mid - lo < hi - mid : mid - lo <= hi - mid) ? f(S, lo, mid, hi) : g(S, lo, mid, hi);
  };
  const bitonic = (less) => (S, lo, mid, hi) => {
    const a = S.a,
      b = a.slice(lo, mid).concat(a.slice(mid, hi).reverse());
    let i = 0,
      j = hi - lo - 1;
    for (let k = lo; k < hi; k++) a[k] = less(S.cmp, b[j], b[i]) ? b[j--] : b[i++];
  };
  F.MERGE = opt({
    forward: { say: 'from the left, element by element', run: forward(RL) },
    'forward-lr': { say: 'from the left, element by element', run: forward(LR) },
    smaller: { say: 'from the side of the shorter run, element by element', run: smaller(RL) },
    'smaller-lr': { say: 'from the side of the shorter run, element by element', run: smaller(LR) },
    'smaller-strict': { say: 'from the side of the shorter run, element by element', run: smaller(RL, true) },
    'smaller-strict-lr': { say: 'from the side of the shorter run, element by element', run: smaller(LR, true) },
    gallop: { say: 'galloping, as in Timsort', run: T.mergeGallop },
    'gallop-java': {
      say: 'galloping, as in Java’s Timsort',
      run: (S, l, m, h) => {
        S.javaArgs = true;
        T.mergeGallop(S, l, m, h);
      }
    },
    'gallop-webkit': { say: 'galloping, always from the left', run: T.mergeWebKit },
    backward: { say: 'from the right, element by element', run: backward(RL) },
    'backward-lr': { say: 'from the right, element by element', run: backward(LR) },
    bitonic: { say: 'from both ends of a bitonic sequence, without bounds checks', run: bitonic(RL) },
    'bitonic-lr': { say: 'from both ends of a bitonic sequence, without bounds checks', run: bitonic(LR) },
    'forward-unstable': { say: 'from the left; equal elements change places', run: forward(LRlt) },
    'forward-unstable-rl': { say: 'from the left; equal elements change places', run: forward(RLle) },
    'smaller-unstable': { say: 'from the side of the shorter run; equal elements change places', run: smaller(LRlt) }
  });
  /* what comes before a merge */
  const sortedYet = (less) => (S, lo, mid, hi) => (less(S.cmp, S.a[mid], S.a[mid - 1]) ? [lo, hi] : null);
  const trims = (find) => (S, lo, mid, hi) => {
    const l = find.right(S, S.a[mid], lo, mid);
    if (l === mid) return null;
    const h = find.left(S, S.a[mid - 1], mid, hi);
    return h === mid ? null : [l, h];
  };
  const bsearch = {
    right: (S, key, l, r) => {
      while (l < r) {
        const m = (l + r) >> 1;
        if (S.cmp(key, S.a[m]) < 0) r = m;
        else l = m + 1;
      }
      return l;
    },
    left: (S, key, l, r) => {
      while (l < r) {
        const m = (l + r) >> 1;
        if (S.cmp(S.a[m], key) < 0) l = m + 1;
        else r = m;
      }
      return l;
    }
  };
  F.BEFORE = opt({
    nothing: { say: '', run: (S, lo, mid, hi) => [lo, hi] },
    'sorted?': { say: 'after a look whether they are in order already', run: sortedYet(RL) },
    'sorted?-lr': { say: 'after a look whether they are in order already', run: sortedYet(LR) },
    gallop: {
      say: 'after skipping at both ends, by galloping, what is in place already',
      run: trims({
        right: (S, key, l, r) => l + T.gallopRight(key, S.a, l, r - l, 0, S.cmp),
        left: (S, key, l, r) => l + T.gallopLeft(key, S.a, l, r - l, r - l - 1, S.cmp)
      })
    },
    search: { say: 'after skipping at both ends, by binary search, what is in place already', run: trims(bsearch) }
  });

  /* ================================================================ finding runs */
  const twoWays = (less) => (a, lo, hi, cmp) => {
    let n = lo + 1;
    if (n >= hi) return hi - lo;
    if (less(cmp, a[n], a[n - 1])) {
      for (n++; n < hi && less(cmp, a[n], a[n - 1]);) n++;
      T.reverse(a, lo, n);
    } else for (n++; n < hi && !less(cmp, a[n], a[n - 1]);) n++;
    return n - lo;
  };
  const upOnly = (less) => (a, lo, hi, cmp) => {
    let n = lo + 1;
    while (n < hi && !less(cmp, a[n], a[n - 1])) n++;
    return n - lo;
  };
  F.RUNS = opt({
    both: { say: 'runs that go up, and strictly descending ones, which are turned around', run: twoWays(RL) },
    'both-lr': { say: 'runs that go up, and strictly descending ones, which are turned around', run: twoWays(LR) },
    up: { say: 'runs that go up', run: upOnly(RL) },
    'up-lr': { say: 'runs that go up', run: upOnly(LR) },
    'both-equal': {
      say: 'runs that go up or down, where a descending one may contain equal elements',
      run: T.countRunEq
    },
    'both-mixed': {
      say: 'runs that go up, and strictly descending ones, which are turned around',
      run: (a, lo, hi, cmp) => {
        let n = lo + 1;
        if (n >= hi) return hi - lo;
        const down = cmp(a[lo], a[n]) > 0;
        for (n++; n < hi && cmp(a[n], a[n - 1]) < 0 === down;) n++;
        if (down) T.reverse(a, lo, n);
        return n - lo;
      }
    },
    'both-weak': {
      say: 'runs that go up or down, both also with equal elements (not stable)',
      run: (a, lo, hi, cmp) => {
        let n = lo + 1;
        if (n >= hi) return hi - lo;
        if (cmp(a[n], a[n - 1]) < 0) {
          for (n++; n < hi && cmp(a[n], a[n - 1]) <= 0;) n++;
          T.reverse(a, lo, n);
        } else for (n++; n < hi && !(cmp(a[n], a[n - 1]) < 0);) n++;
        return n - lo;
      }
    }
  });
  const fixed = (k) => ({ say: k + '', run: () => () => k });
  F.MINRUN = opt(
    Object.assign(
      {
        cpython: {
          say: '32 to 64, so that n / minrun is just below a power of two, as in CPython until 3.14',
          run: T.minrun.cpython
        },
        next: { say: '32 to 64, changing from run to run, as in CPython since 3.15', run: T.minrun.next },
        java: { say: '16 to 32, so that n / minrun is just below a power of two, as in Java', run: T.minrun.java },
        none: { say: '', run: () => () => 1 }
      },
      ...[24, 32, 16, 64, 8, 10, 4, 5, 6, 7, 12, 15, 20, 25, 30, 40, 48, 50, 100, 128].map((k) => ({
        [k + ' elements']: fixed(k)
      }))
    )
  );

  /* ================================================================ 1. merge sorts that look for runs: Timsort,
   * Powersort and their relatives */
  const POL = {};
  PO.list.forEach((p) => {
    POL[p.id] = p;
  });
  const ONLINE = { ids: PO.list.filter((p) => p.online).map((p) => p.id), of: POL },
    ANY = { ids: PO.list.map((p) => p.id), of: POL };
  const adaptive = function (a, cmp, x) {
    const n = a.length;
    if (n < 2) return;
    const S = { a: a, cmp: cmp, minGallop: 7 };
    /* short inputs: nothing but an insertion sort */
    if (x.upTo('all', n)) return void pick(x, 'insert', F.INSERT).run(a, 0, n, 1, cmp);
    const merge = (lo, mid, hi) => {
      const b = pick(x, 'before', F.BEFORE).run(S, lo, mid, hi);
      if (b) pick(x, 'merge', F.MERGE).run(S, b[0], mid, b[1]);
    };
    const find = pick(x, 'runs', F.RUNS);
    let least = null,
      asked = 0;
    const next = (lo) => {
      // the next run, made longer if it is too short
      let len = find.run(a, lo, n, cmp);
      if (!least && len < 128 && lo + len < n) {
        least = pick(x, 'minrun', F.MINRUN).run(n);
        for (let i = 0; i < asked; i++) least();
      }
      asked++;
      if (least) {
        const k = least();
        if (len < k && lo + len < n) {
          const f = Math.min(k, n - lo);
          pick(x, 'insert', F.INSERT).run(a, lo, lo + f, lo + len, cmp);
          len = f;
        }
      }
      return len;
    };
    const all = [];
    let lo = 0;
    const more = () => {
      const len = next(lo),
        i = all.length,
        r = { lo: i, hi: i, len: len, start: lo };
      all.push(r);
      lo += len;
      return r;
    };
    more();
    if (lo >= n) return;
    more();
    if (x.pick('when', ['online', 'offline']) === 'online') {
      // merges as soon as the rule says so
      const st = PO.Stack((l, r) => merge(l.start, r.start, r.start + r.len)),
        P = pick(x, 'policy', ONLINE).make(n),
        found = (r) => {
          if (P.before) P.before(st, r);
          st.push(r);
          if (P.after) P.after(st);
        };
      found(all[0]);
      found(all[1]);
      while (lo < n) found(more());
      return void P.finish(st);
    }
    while (lo < n) more(); // finds all runs, then merges
    const first = all.map((_, i) => i),
      last = first.slice(),
      start = all.map((r) => r.start).concat([n]);
    for (const g of pick(x, 'policy', ANY).run(all.map((r) => r.len))) {
      const l = first[g],
        h = last[g + 1];
      merge(start[l], start[g + 1], start[h + 1]);
      last[l] = h;
      first[h] = l;
    }
  };
  F.adaptive = { id: 'adaptive', name: 'run-adaptive merge sort', sort: adaptive };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
