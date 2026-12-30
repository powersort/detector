/* What the questions of an unknown sort say about its method, without any list of known sorts.
 *
 * The one exact criterion used here: a set of elements is known to be sorted if and only if every two neighbors in its
 * sorted order have been compared directly. (If not, the answers would be the same with these two exchanged.) So we can
 * tell for every moment what a sort already knows. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    PO = SD.policies;
  const ST = (SD.structure = {});
  const distinct = (keys) => new Set(keys).size === keys.length;

  /* all pairs of neighbors must have been compared in the end. Gives a pair that never was, or null */
  ST.gap = function (keys, t) {
    const n = keys.length;
    if (n < 2 || !distinct(keys) || t.q.length >= 2 * SD.CAP * n) return null;
    const at = Array.from({ length: n }, (_, i) => i).sort((x, y) => keys[x] - keys[y]),
      rank = new Int32Array(n);
    at.forEach((x, r) => {
      rank[x] = r;
    });
    const seen = new Uint8Array(n);
    let left = n - 1;
    for (let k = 0; k < t.q.length; k += 2) {
      const a = rank[t.q[k]],
        b = rank[t.q[k + 1]];
      if (a - b === 1 || b - a === 1) {
        const m = Math.min(a, b);
        if (!seen[m]) {
          seen[m] = 1;
          left--;
        }
      }
    }
    if (!left) return null;
    const m = seen.indexOf(0);
    return [at[m], at[m + 1]];
  };

  /* Follows the groups of elements that are connected by questions. Whenever a question connects two groups, join()
   * learns whether both were known to be sorted at that moment. of: the group in which element i begins (planted runs,
   * or every element for itself). A question at the end of a run does not connect the runs; it is only written down.
   * Such a question compares two neighbors of the input or (easy) is not followed by another one about the same
   * elements. */
  ST.groups = function (keys, t, of, skip, join, easy) {
    const n = keys.length,
      G = new Map(),
      id = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const g = of(i);
      id[i] = g;
      if (!G.has(g)) G.set(g, { list: [], open: new Set(), id: g });
      G.get(g).list.push(i);
    }
    const pair = (x, y) => (x < y ? x * n + y : y * n + x),
      asked = new Set(),
      less = (x, y) => keys[x] - keys[y] || x - y;
    for (const g of G.values()) g.list.sort(less);
    for (let k = 0; k < t.q.length; k += 2) {
      const x = t.q[k],
        y = t.q[k + 1];
      if (x === y) continue;
      const p = pair(x, y);
      if (skip && skip(x, y)) {
        asked.add(p);
        G.get(id[x]).open.delete(p);
        G.get(id[y]).open.delete(p);
        continue;
      }
      if (id[x] !== id[y]) {
        const A = G.get(id[x]),
          B = G.get(id[y]),
          L = [],
          a = A.list,
          b = B.list;
        let i = 0,
          j = 0;
        while (i < a.length || j < b.length)
          L.push(j >= b.length || (i < a.length && less(a[i], b[j]) < 0) ? a[i++] : b[j++]);
        const C = { list: L, open: new Set(), id: A.id };
        for (let i = 1; i < L.length; i++) {
          const e = pair(L[i - 1], L[i]);
          if (e !== p && !asked.has(e) && !(of !== ST.self && of(L[i - 1]) === of(L[i]))) C.open.add(e);
        }
        if (of === ST.self && C.open.size && !A.open.size && !B.open.size) {
          const u = t.q[k + 2],
            v = t.q[k + 3],
            on = (z) => id[z] === A.id || id[z] === B.id;
          if (x - y === 1 || y - x === 1 || (easy && u !== undefined && !(on(u) && on(v)))) {
            asked.add(p);
            continue;
          }
        }
        join(A, B, k >> 1);
        G.delete(B.id);
        G.set(A.id, C);
        for (const e of L) id[e] = A.id;
      }
      asked.add(p);
      G.get(id[x]).open.delete(p);
    }
    return G;
  };
  ST.self = (i) => i;

  /* on an input of planted runs: which gaps between runs are closed, in which order? null if this is not a merge sort
   * that takes the runs as they are */
  ST.merges = function (keys, t, L) {
    const run = new Int32Array(keys.length),
      lo = [];
    let at = 0;
    L.forEach((l, r) => {
      lo.push(at);
      for (let i = 0; i < l; i++) run[at++] = r;
    });
    const span = L.map((_, r) => [r, r]),
      order = [];
    let fine = true,
      proper = 0,
      wide = 0;
    ST.groups(
      keys,
      t,
      (i) => run[i],
      (x, y) => x - y === 1 || y - x === 1,
      (A, B) => {
        const a = span[A.id],
          b = span[B.id];
        if (a[1] + 1 === b[0]) {
          order.push(a[1]);
        } else if (b[1] + 1 === a[0]) order.push(b[1]);
        else {
          fine = false;
          order.push(-1);
        }
        if (A.open.size || B.open.size) wide++;
        else proper++;
        span[A.id] = [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
      }
    );
    return { order: order, fine: fine && order.length === L.length - 1, proper: proper, wide: wide };
  };

  /* the merge policies that explain all planted runs. order: also the times of the merges are right; else only which
   * runs are merged with which */
  ST.policy = function (B, traces) {
    const S = [];
    B.probes.forEach((p, i) => {
      if (p.kind === 'runs' && p.runs && traces[i]) S.push([p.runs, ST.merges(p.keys, traces[i], p.runs)]);
    });
    const fine = S.filter((s) => s[1].fine);
    const out = {
      probes: S.length,
      natural: fine.length,
      wide: fine.reduce((n, s) => n + s[1].wide, 0),
      all: fine.reduce((n, s) => n + s[1].order.length, 0),
      list: []
    };
    if (!fine.length) return out;
    for (const p of PO.list.concat(PO.list.map(PO.mirrored))) {
      let order = 0,
        tree = 0;
      for (const [L, m] of fine) {
        const o = p.run(L);
        if (o.join() === m.order.join()) order++;
        if (PO.key(o, L.length) === PO.key(m.order, L.length)) tree++;
      }
      out.list.push({ id: p.id, name: p.name, order: order, tree: tree, policy: p });
    }
    out.list.sort((a, b) => b.order - a.order || b.tree - a.tree);
    return out;
  };

  /* how a merge sort that does not look at runs cuts its input: into halves, or into blocks that double. splits: [n,
   * size of the left part of the last merge] */
  const cuts = (splits) => {
    if (splits.length < 3) return null;
    if (splits.every(([n, l]) => Math.abs(2 * l - n) <= 1)) return { how: 'halves' };
    for (let c = 1; c <= 64; c++) {
      if (
        splits.every(([n, l]) => {
          let w = c;
          while (2 * w < n) w *= 2;
          return l === w;
        })
      )
        return { how: 'blocks', block: c };
      if (
        splits.every(([n, l]) => {
          let w = c;
          while (2 * w < n) w *= 2;
          return n - l === w;
        })
      )
        return { how: 'blocks from the right', block: c };
    }
    return null;
  };
  /* the kind of method, from random inputs */
  ST.kind = function (B, traces) {
    const F = { joins: 0, sorted: 0, single: 0, questions: 0, n: 0, info: 0 },
      E = { joins: 0, sorted: 0, single: 0 },
      splits = [];
    let star = 0,
      stars = 0,
      heap = [0, 0, 0],
      sib = [0, 0, 0],
      gap = [],
      probes = 0;
    B.probes.forEach((p, i) => {
      const t = traces[i],
        n = p.keys.length;
      if (p.kind !== 'random' || !t || n < 40 || n > 600) return;
      probes++;
      const q = t.q,
        m = q.length >> 1;
      F.questions += m;
      F.n += n;
      F.info += n * Math.log2(n) - 1.4427 * n;
      let last = null;
      for (const X of [F, E])
        ST.groups(
          p.keys,
          t,
          ST.self,
          null,
          (A, C) => {
            X.joins++;
            if (!A.open.size && !C.open.size) X.sorted++;
            if (A.list.length === 1 || C.list.length === 1) X.single++;
            if (X === F) last = [A.list.length, C.list.length, Math.min(...A.list), Math.min(...C.list)];
          },
          X === E
        );
      if (last && last[0] + last[1] === n) splits.push([n, last[2] < last[3] ? last[0] : last[1]]);
      /* quicksort: at first, one element is compared with nearly all others */
      if (n > 256) {
        const seen = new Map();
        for (let k = 0; k < Math.min(m, 2.2 * n); k++) {
          const x = q[2 * k],
            y = q[2 * k + 1];
          if (!seen.has(x)) seen.set(x, new Set());
          if (!seen.has(y)) seen.set(y, new Set());
          seen.get(x).add(y);
          seen.get(y).add(x);
        }
        let most = 0;
        for (const s of seen.values()) most = Math.max(most, s.size);
        star += most / (n - 1);
        stars++;
      }
      /* heapsort: at first, parents, children and siblings of a tree in the array are compared; Shellsort and comb
       * sort: elements at a fixed distance */
      const first = Math.min(m, Math.floor(n / 4)),
        far = new Map();
      for (let k = 0; k < first; k++) {
        const x = Math.min(q[2 * k], q[2 * k + 1]),
          y = Math.max(q[2 * k], q[2 * k + 1]),
          d = y - x;
        far.set(d, (far.get(d) || 0) + 1);
        [2, 3, 4].forEach((c, j) => {
          const up = (z) => Math.floor((z - 1) / c);
          if (up(y) === x) heap[j] += 1 / first;
          else if (up(y) === up(x)) sib[j] += 1 / first;
        });
      }
      let d = 0,
        dc = 0;
      for (const [k, c] of far)
        if (c > dc) {
          dc = c;
          d = k;
        }
      if (n >= 100) gap.push([n, d, dc / first]);
    });
    if (!probes) return null;
    const mean = (l) => l.map((v) => v / probes),
      r = {
        probes: probes,
        sorted: F.sorted / F.joins,
        single: F.single / F.joins,
        easy: E.sorted / E.joins,
        star: stars ? star / stars : 0,
        parents: mean(heap),
        siblings: mean(sib),
        far: gap.reduce((s, g) => s + (g[1] > 1 ? g[2] : 0), 0) / Math.max(1, gap.length),
        gaps: gap,
        perElement: F.questions / F.n,
        overhead: (F.questions - F.info) / F.n
      };
    /* questions per element, for small and for large n: do they grow like n? */
    const per = (lo, hi) => {
      let a = 0,
        b = 0;
      B.probes.forEach((p, i) => {
        const n = p.keys.length;
        if (p.kind === 'random' && traces[i] && n >= lo && n <= hi) {
          a += Math.min(traces[i].q.length >> 1, SD.CAP * n);
          b += n;
        }
      });
      return b ? a / b : 0;
    };
    r.small = per(40, 72);
    r.large = per(256, 600);
    r.quadratic = per(500, 600) >= SD.CAP * 0.95;
    r.children = 0;
    [2, 3, 4].forEach((c, j) => {
      if (!r.children && r.parents[j] > 0.8 / c && r.parents[j] + r.siblings[j] > 0.9) r.children = c;
    });
    r.kind =
      r.sorted > 0.9 && r.single === 1
        ? 'insertion'
        : r.quadratic
          ? 'quadratic'
          : r.star > 0.8
            ? 'quick'
            : r.children
              ? 'heap'
              : r.far > 0.8
                ? 'gaps'
                : r.easy > 0.9
                  ? 'merge'
                  : 'unclear';
    if (r.kind === 'merge') r.cuts = cuts(splits);
    return r;
  };

  /* stable, the same every time, sorted, and how many questions */
  ST.facts = function (B, traces) {
    const f = {
      asked: 0,
      elements: 0,
      capped: 0,
      ties: 0,
      unstable: null,
      checked: 0,
      unsorted: null,
      changed: null,
      same: 0,
      self: 0,
      twice: 0,
      gap: null
    };
    B.probes.forEach((p, i) => {
      const t = traces[i],
        n = p.keys.length;
      if (!t) return;
      f.asked += t.q.length >> 1;
      f.elements += n;
      if (t.q.length >= 2 * SD.CAP * n) f.capped++;
      const seen = new Set();
      for (let k = 0; k < t.q.length; k += 2) {
        const x = t.q[k],
          y = t.q[k + 1];
        if (x === y) f.self++;
        const e = x < y ? x * n + y : y * n + x;
        if (seen.has(e)) f.twice++;
        else seen.add(e);
      }
      if (t.out) {
        f.checked++;
        let tie = false;
        for (let k = 1; k < t.out.length; k++) {
          const a = t.out[k - 1],
            b = t.out[k];
          if (!(p.keys[a] <= p.keys[b])) f.unsorted = f.unsorted === null ? i : f.unsorted;
          if (p.keys[a] === p.keys[b]) {
            tie = true;
            if (a > b && f.unstable === null) f.unstable = { probe: i, a: a, b: b };
          }
        }
        if (tie) f.ties++;
        if (t.out.length !== n || new Set(t.out).size !== n) f.unsorted = f.unsorted === null ? i : f.unsorted;
      }
      if (p.twin !== undefined && traces[p.twin]) {
        const u = traces[p.twin];
        let same = u.q.length === t.q.length;
        for (let k = 0; same && k < t.q.length; k++) if (u.q[k] !== t.q[k]) same = false;
        if (same) f.same++;
        else if (f.changed === null) f.changed = { probe: i, twin: p.twin };
        else f.changed.more = (f.changed.more || 1) + 1;
      }
      if (f.gap === null && p.kind === 'random') {
        const g = ST.gap(p.keys, t);
        if (g) f.gap = { probe: i, pair: g };
      }
    });
    return f;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
