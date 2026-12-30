/* The sorts of the textbooks as families with open choices (see families.js): plain merge sorts, quicksorts, heapsorts,
 * Shellsorts and the elementary ones. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    F = SD.families,
    H = SD.heap,
    M = SD.merge,
    swap = H.swap;
  const opt = (o) => ({ ids: Object.keys(o), of: o }),
    pick = (x, name, O) => O.of[x.pick(name, O.ids)];
  /* how a sort asks whether p has to stand before q: p < q or q > p; not stable: p <= q or q >= p, asked with < alone
   */
  const ASK = (F.ASK = opt({
    'p < q': { say: 'cmp(p, q) < 0', of: (cmp) => (p, q) => cmp(p, q) < 0 },
    'q > p': { say: 'cmp(q, p) > 0', of: (cmp) => (p, q) => cmp(q, p) > 0 },
    'not q < p': { say: '!(cmp(q, p) < 0)', of: (cmp) => (p, q) => cmp(q, p) >= 0 },
    'p <= q': { say: 'cmp(p, q) <= 0', of: (cmp) => (p, q) => cmp(p, q) <= 0 }
  }));
  const asks = (x, cmp, name) => pick(x, name || 'ask', ASK).of(cmp);

  /* ================================================================ 2. merge sorts that do not look at the input */
  const mergeStep = (x, S) => (lo, mid, hi) => {
    const b = pick(x, 'before', F.BEFORE).run(S, lo, mid, hi);
    if (b) pick(x, 'merge', F.MERGE).run(S, b[0], mid, b[1]);
  };
  F.topDown = {
    id: 'topDown',
    name: 'merge sort, top down',
    sort: function (a, cmp, x) {
      const S = { a: a, cmp: cmp, minGallop: 7 },
        merge = mergeStep(x, S);
      (function go(lo, hi) {
        const n = hi - lo;
        if (n < 2) return;
        if (x.upTo('cutoff', n)) return void pick(x, 'insert', F.INSERT).run(a, lo, hi, lo + 1, cmp);
        const mid =
          lo +
          (n & 1 && x.pick('split', ['smaller half left', 'larger half left']) === 'larger half left'
            ? (n + 1) >> 1
            : n >> 1);
        if (n > 3 && x.pick('order', ['left half first', 'right half first']) === 'right half first') {
          go(mid, hi);
          go(lo, mid);
        } else {
          go(lo, mid);
          go(mid, hi);
        }
        merge(lo, mid, hi);
      })(0, a.length);
    }
  };
  F.bottomUp = {
    id: 'bottomUp',
    name: 'merge sort, bottom up',
    sort: function (a, cmp, x) {
      const n = a.length;
      if (n < 2) return;
      const S = { a: a, cmp: cmp, minGallop: 7 },
        merge = mergeStep(x, S);
      if (x.upTo('all', n)) return void pick(x, 'insert', F.INSERT).run(a, 0, n, 1, cmp);
      const w0 = +x.pick('block', [
        '1',
        '32',
        '16',
        '4',
        '8',
        '10',
        '2',
        '3',
        '5',
        '6',
        '7',
        '12',
        '15',
        '20',
        '24',
        '64'
      ]);
      const right = n > 2 && x.pick('order', ['from the left', 'from the right end']) === 'from the right end';
      if (w0 > 1)
        for (let i = 0; i < n; i += w0) {
          const lo = right ? Math.max(0, n - i - w0) : i,
            hi = right ? n - i : Math.min(n, i + w0);
          if (hi - lo > 1) pick(x, 'insert', F.INSERT).run(a, lo, hi, lo + 1, cmp);
        }
      for (let w = w0; w < n; w *= 2)
        if (right) for (let hi = n; hi - w > 0; hi -= 2 * w) merge(Math.max(0, hi - 2 * w), hi - w, hi);
        else for (let lo = 0; lo + w < n; lo += 2 * w) merge(lo, lo + w, Math.min(n, lo + 2 * w));
    }
  };

  /* ================================================================ 3. quicksorts. All of them on a[lo..hi], hi
   * included */
  const med = (f) => (a, lo, hi, cmp) => {
    const m = (lo + hi) >> 1;
    return f(a, lo, m, hi, cmp);
  };
  /* a pivot that was chosen by chance: in a replay the next question shows which one it was */
  const chance = (a, lo, hi, x, first) => {
    if (!x.see) return lo + x.random(hi - lo + 1);
    x.threw(hi - lo + 1);
    const q = x.see(),
      v = q ? q[first ? 0 : 1] : -1;
    for (let i = lo; i <= hi; i++) if (a[i] === v) return i;
    return lo;
  };
  F.chance = chance;
  F.PIVOT = opt({
    random: { say: 'an element chosen by chance', at: (a, lo, hi, cmp, x, first) => chance(a, lo, hi, x, first) },
    first: { say: 'the first element', at: (a, lo) => lo },
    last: { say: 'the last element', at: (a, lo, hi) => hi },
    middle: { say: 'the middle element', at: (a, lo, hi) => (lo + hi) >> 1 },
    'middle-up': { say: 'the middle element', at: (a, lo, hi) => (lo + hi + 1) >> 1 },
    'median3-tree': {
      say: 'the median of the first, the middle and the last element',
      at: med((a, l, m, h, c) =>
        c(a[l], a[m]) < 0
          ? c(a[m], a[h]) < 0
            ? m
            : c(a[l], a[h]) < 0
              ? h
              : l
          : c(a[h], a[m]) < 0
            ? m
            : c(a[h], a[l]) < 0
              ? h
              : l
      )
    },
    'median3-tree2': {
      say: 'the median of the first, the middle and the last element',
      at: med((a, l, m, h, c) =>
        c(a[l], a[m]) < 0
          ? c(a[m], a[h]) < 0
            ? m
            : c(a[l], a[h]) < 0
              ? h
              : l
          : c(a[l], a[h]) < 0
            ? l
            : c(a[m], a[h]) < 0
              ? h
              : m
      )
    },
    'median3-sort': {
      say: 'the median of the first, the middle and the last element, which are sorted on the way',
      at: med((a, l, m, h, c) => {
        if (c(a[m], a[l]) < 0) swap(a, l, m);
        if (c(a[h], a[l]) < 0) swap(a, l, h);
        if (c(a[h], a[m]) < 0) swap(a, m, h);
        return m;
      })
    },
    'median3-sort-gt': {
      say: 'the median of the first, the middle and the last element, which are sorted on the way',
      at: med((a, l, m, h, c) => {
        if (c(a[l], a[m]) > 0) swap(a, l, m);
        if (c(a[l], a[h]) > 0) swap(a, l, h);
        if (c(a[m], a[h]) > 0) swap(a, m, h);
        return m;
      })
    },
    'median3-sort2': {
      say: 'the median of the first, the middle and the last element, which are sorted on the way',
      at: med((a, l, m, h, c) => {
        if (c(a[m], a[l]) < 0) swap(a, l, m);
        if (c(a[h], a[m]) < 0) swap(a, m, h);
        if (c(a[m], a[l]) < 0) swap(a, l, m);
        return m;
      })
    }
  });
  /* a partition gives [end of the left part, start of the right part] */
  const lomuto = (ask) => (a, lo, hi, p, cmp, x) => {
    swap(a, p, hi);
    const v = a[hi];
    let i = lo;
    for (let j = lo; j < hi; j++)
      if (ask(cmp, a[j], v)) {
        swap(a, i, j);
        i++;
      }
    swap(a, i, hi);
    return [i - 1, i + 1];
  };
  const lomutoFirst = (ask) => (a, lo, hi, p, cmp) => {
    swap(a, p, lo);
    const v = a[lo];
    let i = lo;
    for (let j = lo + 1; j <= hi; j++)
      if (ask(cmp, a[j], v)) {
        i++;
        swap(a, i, j);
      }
    swap(a, lo, i);
    return [i - 1, i + 1];
  };
  const lists = (passes) => (a, lo, hi, p, cmp) => {
    const v = a[p],
      rest = [];
    for (let i = lo; i <= hi; i++) if (i !== p) rest.push(a[i]);
    const [l, e, r] = passes(rest, v, cmp);
    let k = lo;
    for (const y of l) a[k++] = y;
    const L = k - 1;
    for (const y of e) a[k++] = y;
    const R = k;
    for (const y of r) a[k++] = y;
    return [L, R];
  };
  const LT = (c, y, v) => c(y, v) < 0,
    LE = (c, y, v) => c(y, v) <= 0,
    GTv = (c, y, v) => c(v, y) > 0,
    GEv = (c, y, v) => c(v, y) >= 0;
  F.PARTITION = opt({
    'lomuto <': { say: 'Lomuto’s partitioning', run: lomuto(LT) },
    'lomuto <=': { say: 'Lomuto’s partitioning', run: lomuto(LE) },
    'lomuto p>': { say: 'Lomuto’s partitioning', first: true, run: lomuto(GTv) },
    'lomuto p>=': { say: 'Lomuto’s partitioning', first: true, run: lomuto(GEv) },
    'lomuto-first <': { say: 'Lomuto’s partitioning with the pivot in front', run: lomutoFirst(LT) },
    'lomuto-first <=': { say: 'Lomuto’s partitioning with the pivot in front', run: lomutoFirst(LE) },
    'lomuto-first p>': { say: 'Lomuto’s partitioning with the pivot in front', first: true, run: lomutoFirst(GTv) },
    sedgewick: {
      say: 'Hoare’s crossing pointers, pivot in front (Sedgewick)',
      run: (a, lo, hi, p, cmp) => {
        swap(a, p, lo);
        const v = a[lo];
        let i = lo,
          j = hi + 1;
        for (;;) {
          while (cmp(a[++i], v) < 0) if (i === hi) break;
          while (cmp(v, a[--j]) < 0) if (j === lo) break;
          if (i >= j) break;
          swap(a, i, j);
        }
        swap(a, lo, j);
        return [j - 1, j + 1];
      }
    },
    'sedgewick-self': {
      say: 'Hoare’s crossing pointers, pivot in front, never comparing it with itself (Sedgewick)',
      run: (a, lo, hi, p, cmp) => {
        swap(a, p, lo);
        const v = a[lo];
        let i = lo,
          j = hi + 1;
        for (;;) {
          while (cmp(a[++i], v) < 0) if (i === hi) break;
          while (--j > lo && cmp(v, a[j]) < 0);
          if (i >= j) break;
          swap(a, i, j);
        }
        swap(a, lo, j);
        return [j - 1, j + 1];
      }
    },
    'sedgewick-last': {
      say: 'Hoare’s crossing pointers, pivot at the end (Sedgewick)',
      run: (a, lo, hi, p, cmp) => {
        swap(a, p, hi);
        const v = a[hi];
        let i = lo - 1,
          j = hi;
        for (;;) {
          while (cmp(a[++i], v) < 0);
          while (cmp(v, a[--j]) < 0) if (j === lo) break;
          if (i >= j) break;
          swap(a, i, j);
        }
        swap(a, i, hi);
        return [i - 1, i + 1];
      }
    },
    hoare: {
      say: 'Hoare’s crossing pointers',
      run: (a, lo, hi, p, cmp) => {
        const v = a[p];
        let i = lo - 1,
          j = hi + 1;
        for (;;) {
          do i++;
          while (cmp(a[i], v) < 0);
          do j--;
          while (cmp(a[j], v) > 0);
          if (i >= j) return [j, j + 1];
          swap(a, i, j);
        }
      }
    },
    'hoare-right-first': {
      say: 'Hoare’s crossing pointers, the right one first',
      run: (a, lo, hi, p, cmp) => {
        const v = a[p];
        let i = lo - 1,
          j = hi + 1;
        for (;;) {
          do j--;
          while (cmp(a[j], v) > 0);
          do i++;
          while (cmp(a[i], v) < 0);
          if (i >= j) return [j, j + 1];
          swap(a, i, j);
        }
      }
    },
    wirth: {
      say: 'Hoare’s crossing pointers, both sides without the middle (Wirth)',
      run: (a, lo, hi, p, cmp) => {
        const v = a[p];
        let i = lo,
          j = hi;
        while (i <= j) {
          while (cmp(a[i], v) < 0) i++;
          while (cmp(a[j], v) > 0) j--;
          if (i <= j) {
            swap(a, i, j);
            i++;
            j--;
          }
        }
        return [j, i];
      }
    },
    'wirth p<': {
      say: 'Hoare’s crossing pointers, both sides without the middle (Wirth)',
      run: (a, lo, hi, p, cmp) => {
        const v = a[p];
        let i = lo,
          j = hi;
        while (i <= j) {
          while (cmp(a[i], v) < 0) i++;
          while (cmp(v, a[j]) < 0) j--;
          if (i <= j) {
            swap(a, i, j);
            i++;
            j--;
          }
        }
        return [j, i];
      }
    },
    'wirth p first': {
      say: 'Hoare’s crossing pointers, both sides without the middle (Wirth)',
      first: true,
      run: (a, lo, hi, p, cmp) => {
        const v = a[p];
        let i = lo,
          j = hi;
        while (i <= j) {
          while (cmp(v, a[i]) > 0) i++;
          while (cmp(v, a[j]) < 0) j--;
          if (i <= j) {
            swap(a, i, j);
            i++;
            j--;
          }
        }
        return [j, i];
      }
    },
    dijkstra: {
      say: 'three parts: smaller, equal, larger (Dijkstra)',
      run: (a, lo, hi, p, cmp) => {
        swap(a, p, lo);
        const v = a[lo];
        let l = lo,
          g = hi,
          i = lo + 1;
        while (i <= g) {
          const c = cmp(a[i], v);
          if (c < 0) swap(a, l++, i++);
          else if (c > 0) swap(a, i, g--);
          else i++;
        }
        return [l - 1, g + 1];
      }
    },
    'dijkstra <': {
      say: 'three parts: smaller, equal, larger (Dijkstra), asked with two questions',
      run: (a, lo, hi, p, cmp) => {
        swap(a, p, lo);
        const v = a[lo];
        let l = lo,
          g = hi,
          i = lo + 1;
        while (i <= g) {
          if (cmp(a[i], v) < 0) swap(a, l++, i++);
          else if (cmp(v, a[i]) < 0) swap(a, i, g--);
          else i++;
        }
        return [l - 1, g + 1];
      }
    },
    lists: {
      say: 'two new lists, smaller and not smaller',
      run: lists((r, v, c) => {
        const l = [],
          g = [];
        for (const y of r) (c(y, v) < 0 ? l : g).push(y);
        return [l, [v], g];
      })
    },
    'lists <=': {
      say: 'two new lists, not larger and larger',
      run: lists((r, v, c) => {
        const l = [],
          g = [];
        for (const y of r) (c(y, v) <= 0 ? l : g).push(y);
        return [l, [v], g];
      })
    },
    filters: {
      say: 'two passes: the smaller ones, then the others',
      run: lists((r, v, c) => [r.filter((y) => c(y, v) < 0), [v], r.filter((y) => c(y, v) >= 0)])
    },
    'filters <=': {
      say: 'two passes: the ones that are not larger, then the others',
      run: lists((r, v, c) => [r.filter((y) => c(y, v) <= 0), [v], r.filter((y) => c(y, v) > 0)])
    },
    'filters-not': {
      say: 'two passes: the smaller ones, then the others',
      run: lists((r, v, c) => [r.filter((y) => c(y, v) < 0), [v], r.filter((y) => !(c(v, y) > 0))])
    }
  });
  F.quick = {
    id: 'quick',
    name: 'quicksort',
    chance: true,
    sort: function (a, cmp, x) {
      let late = false,
        shuffled = false;
      const PIVOT = () =>
          F.PIVOT.of[x.pick('pivot', x.chance && !shuffled ? F.PIVOT.ids : F.PIVOT.ids.filter((p) => p !== 'random'))],
        go = (lo, hi) => {
          const n = hi - lo + 1;
          if (n < 2) return;
          if (x.upTo('cutoff', n)) {
            if (x.pick('small', ['at once', 'all together at the end']) !== 'at once') {
              late = true;
              return;
            }
            return void pick(x, 'insert', F.INSERT).run(a, lo, hi + 1, lo + 1, cmp);
          }
          const part = pick(x, 'partition', F.PARTITION),
            [l, r] = part.run(a, lo, hi, PIVOT().at(a, lo, hi, cmp, x, part.first), cmp, x);
          if (l <= lo) return go(r, hi);
          if (r >= hi) return go(lo, l);
          const o = x.pick('order', ['left part first', 'right part first', 'smaller part first', 'larger part first']),
            left =
              o === 'left part first' ||
              (o === 'smaller part first' && l - lo <= hi - r) ||
              (o === 'larger part first' && l - lo > hi - r);
          if (left) {
            go(lo, l);
            go(r, hi);
          } else {
            go(r, hi);
            go(lo, l);
          }
        };
      if (a.length > 1 && x.chance && x.pick('at first', ['nothing', 'a random shuffle']) !== 'nothing') {
        shuffled = true;
        x.shuffle(a);
      }
      go(0, a.length - 1);
      if (late) pick(x, 'insert', F.INSERT).run(a, 0, a.length, 1, cmp);
    }
  };

  /* ================================================================ 4. heapsorts */
  F.heap = {
    id: 'heap',
    name: 'heapsort',
    sort: function (a, cmp, x) {
      const n = a.length;
      if (n < 2) return;
      const gt = (name) => {
        const s = x.pick(name, ['p > q', 'q < p']);
        return s === 'p > q' ? (p, q) => cmp(p, q) > 0 : (p, q) => cmp(q, p) < 0;
      };
      const style = x.pick('sink', ['larger child first', 'largest of the family', 'to the bottom and up again']),
        K = +x.pick('children', ['2', '3', '4']);
      let up = null,
        side = null;
      const over = (p, q) => (up || (up = gt('parent question')))(p, q),
        sib = (p, q) => (side || (side = gt('sibling question')))(p, q);
      const swim = (k, top) => {
        while (k > top) {
          const p = Math.floor((k - 1) / K);
          if (!over(a[k], a[p])) break;
          swap(a, k, p);
          k = p;
        }
      };
      const sink = (i, m) => {
        if (style === 'largest of the family')
          for (;;) {
            let b = i;
            for (let c = K * i + 1; c <= K * i + K && c < m; c++) if (over(a[c], a[b])) b = c;
            if (b === i) return;
            swap(a, i, b);
            i = b;
          }
        const top = i;
        for (;;) {
          const c0 = K * i + 1;
          if (c0 >= m) break;
          let b = c0;
          for (let c = c0 + 1; c < c0 + K && c < m; c++) if (sib(a[c], a[b])) b = c;
          if (style === 'larger child first' && !over(a[b], a[i])) return;
          swap(a, i, b);
          i = b;
        }
        if (style !== 'larger child first') swim(i, top);
      };
      if (x.pick('build', ['from the bottom (Floyd)', 'one by one (Williams)']) === 'one by one (Williams)')
        for (let i = 1; i < n; i++) swim(i, 0);
      else for (let i = Math.floor((n - 2) / K); i >= 0; i--) sink(i, n);
      for (let m = n - 1; m > 0; m--) {
        swap(a, 0, m);
        sink(0, m);
      }
    }
  };

  /* ================================================================ 5. Shellsorts */
  const pow = (b, k) => {
    let r = 1;
    for (; k > 0; k--) r *= b;
    return r;
  }; // exact, and the same in every JavaScript engine
  const upTo = (f) => (n) => {
      const g = [];
      for (let k = 0; ; k++) {
        const v = f(k);
        if (v >= n) break;
        if (v > 0 && g[g.length - 1] !== v) g.push(v);
        if (k > 60) break;
      }
      return g.reverse();
    },
    halving = (f) => (n) => {
      const g = [];
      let h = n;
      do {
        h = f(h);
        if (h > 0) g.push(h);
      } while (h > 1);
      return g;
    };
  const CIURA = [1, 4, 10, 23, 57, 132, 301, 701, 1750],
    ciura = (ext) => (k) => {
      if (k < 8) return CIURA[k];
      if (ext === 1750 && k === 8) return 1750;
      if (!ext) return Infinity;
      let v = ext === 1750 ? 1750 : 701;
      for (let i = ext === 1750 ? 8 : 7; i < k; i++) v = Math.floor(2.25 * v);
      return v;
    };
  F.GAPS = opt({
    shell: { say: '⌊n/2⌋, ⌊n/4⌋, …, 1 (Shell 1959)', of: halving((h) => h >> 1) },
    knuth: {
      say: '(3ᵏ − 1)/2 below n/3 (Knuth)',
      of: (n) => {
        let h = 1;
        while (h < n / 3) h = 3 * h + 1;
        const g = [];
        for (; h >= 1; h = Math.floor(h / 3)) g.push(h);
        return g;
      }
    },
    'knuth-floor': {
      say: '(3ᵏ − 1)/2 below ⌊n/3⌋ (Knuth)',
      of: (n) => {
        let h = 1;
        while (h < Math.floor(n / 3)) h = 3 * h + 1;
        const g = [];
        for (; h >= 1; h = Math.floor(h / 3)) g.push(h);
        return g;
      }
    },
    'knuth-n': { say: '(3ᵏ − 1)/2 below n', of: upTo((k) => (pow(3, k + 1) - 1) / 2) },
    'knuth-uclibc': {
      say: '(3ᵏ − 1)/2 (uClibc)',
      of: (n) => {
        let h = 0;
        do h = 3 * h + 1;
        while (h < Math.floor((n - 1) / 3));
        const g = [];
        for (; h >= 1; h = Math.floor(h / 3)) g.push(h);
        return g;
      }
    },
    'knuth-over': {
      say: '(3ᵏ − 1)/2 up to n',
      of: (n) => {
        let h = 1;
        while (h <= n) h = 3 * h + 1;
        const g = [];
        for (h = Math.floor(h / 3); h >= 1; h = Math.floor(h / 3)) g.push(h);
        return g;
      }
    },
    hibbard: { say: '2ᵏ − 1 (Hibbard 1963)', of: upTo((k) => pow(2, k + 1) - 1) },
    'hibbard-half': {
      say: '2ᵏ − 1 below n/2 (Hibbard 1963)',
      of: (n) => upTo((k) => pow(2, k + 1) - 1)(Math.max(2, Math.ceil(n / 2)))
    },
    papernov: { say: '2ᵏ + 1 and 1 (Papernov and Stasevich 1965)', of: upTo((k) => (k ? pow(2, k) + 1 : 1)) },
    pratt: {
      say: '2ᵖ3ᑫ (Pratt 1971)',
      of: (n) => {
        const g = [];
        for (let p = 1; p < n; p *= 2) for (let q = p; q < n; q *= 3) g.push(q);
        return g.sort((p, q) => q - p);
      }
    },
    sedgewick82: {
      say: '4ᵏ + 3·2ᵏ⁻¹ + 1 (Sedgewick 1982)',
      of: upTo((k) => (k ? pow(4, k) + 3 * pow(2, k - 1) + 1 : 1))
    },
    sedgewick86: {
      say: '9(2ᵏ − 2^(k/2)) + 1 and 8·2ᵏ − 6·2^((k+1)/2) + 1 (Sedgewick 1986)',
      of: upTo((k) => (k % 2 ? 8 * pow(2, k) - 6 * pow(2, (k + 1) / 2) + 1 : 9 * (pow(2, k) - pow(2, k / 2)) + 1))
    },
    tokuda: { say: '⌈(9·(9/4)ᵏ − 4)/5⌉ (Tokuda 1992)', of: upTo((k) => Math.ceil((9 * pow(2.25, k) - 4) / 5)) },
    ciura: { say: '1, 4, 10, 23, 57, 132, 301, 701 (Ciura 2001)', of: upTo(ciura(0)) },
    'ciura-1750': { say: '1, 4, 10, …, 701, 1750 (Ciura 2001)', of: (n) => CIURA.filter((h) => h < n).reverse() },
    'ciura-225': { say: '1, 4, 10, …, 701 and then 2.25 times as large each time (Ciura 2001)', of: upTo(ciura(701)) },
    'ciura-half': {
      say: '1, 4, 10, 23, 57, 132, 301, 701 (Ciura 2001), all of them for any n',
      of: () => CIURA.slice(0, 8).reverse()
    },
    gonnet: {
      say: '⌊5n/11⌋ and so on (Gonnet and Baeza-Yates 1991)',
      of: halving((h) => (h === 2 ? 1 : Math.floor((h * 5) / 11)))
    },
    gonnet2: {
      say: '⌊(5n − 1)/11⌋ and so on (Gonnet and Baeza-Yates 1991)',
      of: halving((h) => Math.max(Math.floor((5 * h - 1) / 11), h > 1 ? 1 : 0))
    },
    frank: {
      say: '2⌊n/4⌋ + 1, 2⌊n/8⌋ + 1, … (Frank and Lazarus 1960)',
      of: (n) => {
        const g = [];
        for (let k = 4; ; k *= 2) {
          const h = 2 * Math.floor(n / k) + 1;
          g.push(h);
          if (h === 1) break;
        }
        return g;
      }
    }
  });
  F.shell = {
    id: 'shell',
    name: 'Shellsort',
    sort: function (a, cmp, x) {
      const n = a.length;
      if (n < 2) return;
      const g = pick(x, 'gaps', F.GAPS).of(n);
      let ask = null;
      const before = (p, q) => (ask || (ask = asks(x, cmp)))(p, q);
      for (const h of g)
        if (h < n)
          for (let i = h; i < n; i++) {
            const p = a[i];
            let j = i;
            while (j >= h && before(p, a[j - h])) {
              a[j] = a[j - h];
              j -= h;
            }
            a[j] = p;
          }
    }
  };

  /* ================================================================ 6. the elementary ones and some curiosities */
  const bubble = (stop, bound) => (a, lt) => {
    const n = a.length;
    let end = n - 1;
    for (let r = 0; r < n - 1; r++) {
      let last = 0,
        any = false;
      const e = bound === 'last' ? end : bound === 'shrink' ? n - 1 - r : n - 1;
      for (let j = 0; j < e; j++)
        if (lt(a[j + 1], a[j])) {
          swap(a, j, j + 1);
          any = true;
          last = j;
        }
      end = last;
      if (bound === 'last' ? last === 0 : stop && !any) break;
    }
  };
  const comb = (next, tidy) => (a, lt) => {
    const n = a.length;
    let g = n,
      any = true;
    while (g > 1 || any) {
      g = next(g);
      if (g < 1) g = 1;
      any = false;
      for (let i = 0; i + g < n; i++)
        if (lt(a[i + g], a[i])) {
          swap(a, i, i + g);
          any = true;
        }
      if (tidy && g === 1) break;
    }
    if (tidy)
      for (let i = 1; i < n; i++) {
        const p = a[i];
        let j = i;
        while (j > 0 && lt(p, a[j - 1])) {
          a[j] = a[j - 1];
          j--;
        }
        a[j] = p;
      }
  };
  const network = (pairs) => (a, lt) => {
    const n = a.length;
    let m = 1;
    while (m < n) m *= 2;
    pairs(
      m,
      (i, j) => {
        if (j < n && lt(a[j], a[i])) swap(a, i, j);
      },
      n
    );
  };
  F.KIND = opt({
    insertion: {
      say: 'insertion sort',
      run: (a, lt) => {
        for (let i = 1; i < a.length; i++) {
          const p = a[i];
          let j = i;
          while (j > 0 && lt(p, a[j - 1])) {
            a[j] = a[j - 1];
            j--;
          }
          a[j] = p;
        }
      }
    },
    'binary insertion': {
      say: 'binary insertion sort',
      run: (a, lt) => {
        for (let i = 1; i < a.length; i++) {
          let l = 0,
            r = i;
          while (l < r) {
            const m = (l + r) >> 1;
            if (lt(a[i], a[m])) r = m;
            else l = m + 1;
          }
          const p = a[i];
          for (let k = i; k > l; k--) a[k] = a[k - 1];
          a[l] = p;
        }
      }
    },
    'binary insertion, inclusive': {
      say: 'binary insertion sort',
      run: (a, lt) => {
        for (let i = 1; i < a.length; i++) {
          let l = 0,
            r = i - 1;
          while (l <= r) {
            const m = (l + r) >> 1;
            if (lt(a[i], a[m])) r = m - 1;
            else l = m + 1;
          }
          const p = a[i];
          for (let k = i; k > l; k--) a[k] = a[k - 1];
          a[l] = p;
        }
      }
    },
    'insertion from the left': {
      say: 'insertion sort that searches from the left',
      run: (a, lt) => {
        for (let i = 1; i < a.length; i++) {
          let j = 0;
          while (j < i && !lt(a[i], a[j])) j++;
          const p = a[i];
          for (let k = i; k > j; k--) a[k] = a[k - 1];
          a[j] = p;
        }
      }
    },
    'insertion with sentinel': {
      say: 'insertion sort with a sentinel (Sedgewick)',
      run: (a, lt) => {
        const n = a.length;
        let ex = 0;
        for (let i = n - 1; i > 0; i--)
          if (lt(a[i], a[i - 1])) {
            swap(a, i, i - 1);
            ex++;
          }
        if (!ex) return;
        for (let i = 2; i < n; i++) {
          const p = a[i];
          let j = i;
          while (lt(p, a[j - 1])) {
            a[j] = a[j - 1];
            j--;
          }
          a[j] = p;
        }
      }
    },
    'insertion, right to left': {
      say: 'insertion sort from right to left',
      run: (a, lt) => {
        const n = a.length;
        for (let i = n - 2; i >= 0; i--) {
          const p = a[i];
          let j = i;
          while (j < n - 1 && lt(a[j + 1], p)) {
            a[j] = a[j + 1];
            j++;
          }
          a[j] = p;
        }
      }
    },
    'exchange into place': {
      say: 'insertion sort by exchanges from the left',
      run: (a, lt) => {
        for (let i = 1; i < a.length; i++) for (let j = 0; j < i; j++) if (lt(a[i], a[j])) swap(a, i, j);
      }
    },
    gnome: {
      say: 'gnome sort',
      run: (a, lt) => {
        let i = 0;
        const n = a.length;
        while (i < n)
          if (i === 0 || !lt(a[i], a[i - 1])) i++;
          else {
            swap(a, i, i - 1);
            i--;
          }
      }
    },
    'gnome from 1': {
      say: 'gnome sort',
      run: (a, lt) => {
        let i = 1;
        const n = a.length;
        while (i < n)
          if (!lt(a[i], a[i - 1])) i++;
          else {
            swap(a, i, i - 1);
            if (i > 1) i--;
            else i++;
          }
      }
    },
    selection: {
      say: 'selection sort',
      run: (a, lt) => {
        const n = a.length;
        for (let i = 0; i < n - 1; i++) {
          let m = i;
          for (let j = i + 1; j < n; j++) if (lt(a[j], a[m])) m = j;
          swap(a, i, m);
        }
      }
    },
    'selection of the maximum': {
      say: 'selection sort that takes the maximum',
      run: (a, lt) => {
        for (let e = a.length - 1; e > 0; e--) {
          let m = 0;
          for (let j = 1; j <= e; j++) if (!lt(a[j], a[m])) m = j;
          swap(a, e, m);
        }
      }
    },
    'selection of the first maximum': {
      say: 'selection sort that takes the maximum',
      run: (a, lt) => {
        for (let e = a.length - 1; e > 0; e--) {
          let m = 0;
          for (let j = 1; j <= e; j++) if (lt(a[m], a[j])) m = j;
          swap(a, e, m);
        }
      }
    },
    'selection by exchange': {
      say: 'selection sort by exchanges',
      run: (a, lt) => {
        const n = a.length;
        for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) if (lt(a[j], a[i])) swap(a, i, j);
      }
    },
    'double selection': {
      say: 'selection sort from both ends',
      run: (a, lt) => {
        let l = 0,
          r = a.length - 1;
        while (l < r) {
          let mi = l,
            ma = l;
          for (let i = l + 1; i <= r; i++) {
            if (lt(a[i], a[mi])) mi = i;
            else if (lt(a[ma], a[i])) ma = i;
          }
          swap(a, l, mi);
          if (ma === l) ma = mi;
          swap(a, r, ma);
          l++;
          r--;
        }
      }
    },
    bubble: { say: 'bubble sort that stops when a pass changes nothing', run: bubble(true, 'shrink') },
    'bubble, all passes': { say: 'bubble sort with a fixed number of passes', run: bubble(false, 'shrink') },
    'bubble, full passes': { say: 'bubble sort with passes over all elements', run: bubble(true, 'full') },
    'bubble, full and fixed': { say: 'bubble sort with n − 1 passes over all elements', run: bubble(false, 'full') },
    'bubble, last swap': { say: 'bubble sort that remembers the last swap', run: bubble(true, 'last') },
    'bubble, until nothing changes': {
      say: 'bubble sort with passes over all elements until nothing changes',
      run: (a, lt) => {
        const n = a.length;
        for (let any = true; any;) {
          any = false;
          for (let j = 0; j < n - 1; j++)
            if (lt(a[j + 1], a[j])) {
              swap(a, j, j + 1);
              any = true;
            }
        }
      }
    },
    'bubble, n passes': {
      say: 'bubble sort with n passes over all elements',
      run: (a, lt) => {
        const n = a.length;
        for (let r = 0; r < n; r++) for (let j = 0; j < n - 1; j++) if (lt(a[j + 1], a[j])) swap(a, j, j + 1);
      }
    },
    'bubble from the right': {
      say: 'bubble sort from the right end',
      run: (a, lt) => {
        const n = a.length;
        for (let i = 0; i < n - 1; i++) {
          let any = false;
          for (let j = n - 1; j > i; j--)
            if (lt(a[j], a[j - 1])) {
              swap(a, j, j - 1);
              any = true;
            }
          if (!any) break;
        }
      }
    },
    'bubble from the right, all passes': {
      say: 'bubble sort from the right end with a fixed number of passes',
      run: (a, lt) => {
        const n = a.length;
        for (let i = 0; i < n - 1; i++) for (let j = n - 1; j > i; j--) if (lt(a[j], a[j - 1])) swap(a, j, j - 1);
      }
    },
    cocktail: {
      say: 'cocktail shaker sort',
      run: (a, lt) => {
        let l = 0,
          r = a.length - 1,
          any = true;
        while (any && l < r) {
          any = false;
          for (let i = l; i < r; i++)
            if (lt(a[i + 1], a[i])) {
              swap(a, i, i + 1);
              any = true;
            }
          r--;
          if (!any) break;
          any = false;
          for (let i = r; i > l; i--)
            if (lt(a[i], a[i - 1])) {
              swap(a, i, i - 1);
              any = true;
            }
          l++;
        }
      }
    },
    'cocktail, full passes': {
      say: 'cocktail shaker sort with passes over all elements',
      run: (a, lt) => {
        const n = a.length;
        for (let any = true; any;) {
          any = false;
          for (let i = 0; i < n - 1; i++)
            if (lt(a[i + 1], a[i])) {
              swap(a, i, i + 1);
              any = true;
            }
          if (!any) break;
          any = false;
          for (let i = n - 1; i > 0; i--)
            if (lt(a[i], a[i - 1])) {
              swap(a, i, i - 1);
              any = true;
            }
        }
      }
    },
    'comb 1.3': { say: 'comb sort (factor 1.3)', run: comb((g) => Math.floor(g / 1.3)) },
    'comb 10/13': { say: 'comb sort (factor 1.3)', run: comb((g) => Math.floor((g * 10) / 13)) },
    'comb 11': {
      say: 'comb sort (factor 1.3, with 11 for 9 and 10)',
      run: comb((g) => {
        g = Math.floor((g * 10) / 13);
        return g === 9 || g === 10 ? 11 : g;
      })
    },
    'comb 1.247': { say: 'comb sort (factor 1.247)', run: comb((g) => Math.floor(g / 1.247)) },
    'comb 1.25': { say: 'comb sort (factor 1.25)', run: comb((g) => Math.floor(g / 1.25)) },
    'odd-even': {
      say: 'odd-even transposition sort',
      run: (a, lt) => {
        const n = a.length;
        let done = false;
        while (!done) {
          done = true;
          for (const s of [1, 0])
            for (let i = s; i + 1 < n; i += 2)
              if (lt(a[i + 1], a[i])) {
                swap(a, i, i + 1);
                done = false;
              }
        }
      }
    },
    'odd-even, even first': {
      say: 'odd-even transposition sort',
      run: (a, lt) => {
        const n = a.length;
        let done = false;
        while (!done) {
          done = true;
          for (const s of [0, 1])
            for (let i = s; i + 1 < n; i += 2)
              if (lt(a[i + 1], a[i])) {
                swap(a, i, i + 1);
                done = false;
              }
        }
      }
    },
    'odd-even, n passes': {
      say: 'odd-even transposition sort with n passes',
      run: (a, lt) => {
        const n = a.length;
        for (let r = 0; r < n; r++) for (let i = r & 1; i + 1 < n; i += 2) if (lt(a[i + 1], a[i])) swap(a, i, i + 1);
      }
    },
    batcher: {
      say: 'Batcher’s odd-even merge sort (a network)',
      run: network((m, cx, n) => {
        for (let p = 1; p < n; p *= 2)
          for (let k = p; k >= 1; k >>= 1)
            for (let j = k % p; j + k < n; j += 2 * k)
              for (let i = 0; i < Math.min(k, n - j - k); i++)
                if (Math.floor((i + j) / (2 * p)) === Math.floor((i + j + k) / (2 * p))) cx(i + j, i + j + k);
      })
    },
    bitonic: {
      say: 'bitonic sort (a network, by flipping)',
      run: network((m, cx) => {
        for (let k = 2; k <= m; k *= 2) {
          for (let i = 0; i < m; i += k) for (let j = 0; j < k / 2; j++) cx(i + j, i + k - 1 - j);
          for (let d = k / 4; d >= 1; d /= 2)
            for (let i = 0; i < m; i += 2 * d) for (let j = 0; j < d; j++) cx(i + j, i + j + d);
        }
      })
    },
    cycle: {
      say: 'cycle sort',
      run: (a, lt) => {
        const n = a.length;
        for (let s = 0; s < n - 1; s++) {
          let v = a[s],
            p = s;
          for (let i = s + 1; i < n; i++) if (lt(a[i], v)) p++;
          if (p === s) continue;
          const same = (x, y) => !lt(x, y) && !lt(y, x);
          while (same(v, a[p])) p++;
          let t = a[p];
          a[p] = v;
          v = t;
          while (p !== s) {
            p = s;
            for (let i = s + 1; i < n; i++) if (lt(a[i], v)) p++;
            while (same(v, a[p])) p++;
            t = a[p];
            a[p] = v;
            v = t;
          }
        }
      }
    },
    pancake: {
      say: 'pancake sort',
      run: (a, lt) => {
        for (let e = a.length; e > 1; e--) {
          let m = 0;
          for (let i = 1; i < e; i++) if (lt(a[m], a[i])) m = i;
          if (m === e - 1) continue;
          SD.tim.reverse(a, 0, m + 1);
          SD.tim.reverse(a, 0, e);
        }
      }
    },
    stooge: {
      say: 'stooge sort',
      run: (a, lt) => {
        (function go(l, h) {
          if (l >= h) return;
          if (lt(a[h], a[l])) swap(a, l, h);
          if (h - l + 1 > 2) {
            const t = Math.floor((h - l + 1) / 3);
            go(l, h - t);
            go(l + t, h);
            go(l, h - t);
          }
        })(0, a.length - 1);
      }
    },
    tree: {
      say: 'tree sort (binary search tree without balancing)',
      run: (a, lt) => {
        let root = null;
        for (const v of a) {
          const node = { v: v, l: null, r: null };
          if (!root) {
            root = node;
            continue;
          }
          let t = root;
          for (;;)
            if (lt(v, t.v)) {
              if (!t.l) {
                t.l = node;
                break;
              }
              t = t.l;
            } else {
              if (!t.r) {
                t.r = node;
                break;
              }
              t = t.r;
            }
        }
        let k = 0;
        const st = [];
        let t = root;
        while (t || st.length) {
          while (t) {
            st.push(t);
            t = t.l;
          }
          t = st.pop();
          a[k++] = t.v;
          t = t.r;
        }
      }
    },
    strand: {
      say: 'strand sort',
      run: (a, lt) => {
        let rest = a.slice(),
          out = [];
        while (rest.length) {
          const s = [rest[0]],
            next = [];
          for (let i = 1; i < rest.length; i++)
            if (lt(rest[i], s[s.length - 1])) next.push(rest[i]);
            else s.push(rest[i]);
          rest = next;
          const m = [];
          let i = 0,
            j = 0;
          while (i < out.length && j < s.length) m.push(lt(s[j], out[i]) ? s[j++] : out[i++]);
          while (i < out.length) m.push(out[i++]);
          while (j < s.length) m.push(s[j++]);
          out = m;
        }
        for (let i = 0; i < out.length; i++) a[i] = out[i];
      }
    }
  });
  F.simple = {
    id: 'simple',
    name: 'elementary sort',
    sort: function (a, cmp, x) {
      if (a.length < 2) return;
      const k = pick(x, 'kind', F.KIND);
      let ask = null;
      k.run(a, (p, q) => (ask || (ask = asks(x, cmp)))(p, q));
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
