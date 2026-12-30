/* The battery of inputs. Everything is made from a seed, so that a file of traces only has to name it.
 * An input: { kind, keys, runs, prey, twin }
 *   runs   the lengths of the planted runs
 *   prey   whom a killer input is made for
 *   twin   the number of the same input earlier on */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {});
  /* run lengths that tell all merge policies of policies.js, and their mirror images, from each other: any two of them
   * merge in a different order in at least three of these. A policy that treats ties in another way, say with < instead
   * of <=, does so in at least two. Found by eval/profiles.js. All runs are longer than the 65 elements that some
   * libraries ask for. */
  SD.PROFILES = [
    [69, 66, 66, 152, 76],
    [67, 66, 67, 66, 66],
    [66, 67, 67, 66, 68],
    [68, 66, 66, 67, 66],
    [66, 66, 66, 132, 66, 66, 66],
    [68, 68, 68, 67, 67, 134, 68],
    [68, 134, 66, 133, 67, 66, 66],
    [134, 67, 67, 67],
    [136, 69, 67, 67, 68],
    [115, 436, 85, 81, 70],
    [71, 71, 71, 71, 66, 137, 71],
    [138, 66, 66, 202, 67, 66, 68, 66],
    [69, 83, 109, 386, 193],
    [66, 68, 66, 67, 202, 66, 66, 138],
    [82, 188, 202, 67, 66, 68, 66],
    [66, 68, 66, 67, 202, 188, 82],
    [96, 66, 66, 414, 207],
    [66, 204, 202, 67, 66, 68, 66],
    [66, 68, 66, 67, 202, 204, 66]
  ];
  /* whose quicksort is to be led into its worst case, and for how many elements */
  const PREY = [
    ['libstdc++', 260],
    ['libc++', 400],
    ['libc++-16', 420],
    ['libc++-16-big', 300],
    ['msvc', 330],
    ['pdqsort', 400],
    ['pdqsort-branchless', 420],
    ['go', 300],
    ['go', 40],
    ['go-1.18', 300],
    ['zig-pdq', 420],
    ['rust-unstable', 500],
    ['rust-unstable-16', 500],
    ['rust-unstable-large', 420],
    ['rust-unstable-cell', 420],
    ['rust-unstable-1.80', 420],
    ['rust-unstable-1.80', 2200],
    ['rust-unstable-1.74', 420],
    ['rust-unstable-1.68', 420],
    ['driftsort', 600],
    ['driftsort-large', 420],
    ['driftsort-cell', 420],
    ['dotnet', 300],
    ['crystal-unstable', 260],
    ['numpy-quick', 260],
    ['d', 420],
    ['d-32', 420],
    ['macos', 260],
    ['openbsd', 260],
    ['lua-5.1', 420],
    ['glibc-quick', 200],
    ['v8-6', 200],
    ['quickjs', 300]
  ];

  /* The input for glibc's old quicksort is written down. So the battery is the same without the files in copyleft/ */
  const WRITTEN = {
    'glibc-quick':
      '0 148 2 100 4 194 6 102 8 150 10 104 12 174 14 106 16 152 18 108 20 186 22 110 24 154 26 112 28 176 30 114 ' +
      '32 156 34 116 36 192 38 118 40 158 42 120 44 178 46 122 48 160 50 124 52 188 54 126 56 162 58 128 60 180 62 ' +
      '130 64 164 66 132 68 196 70 134 72 166 74 136 76 182 78 138 80 168 82 140 84 190 86 142 88 170 90 144 92 184 ' +
      '94 146 96 172 98 1 3 5 7 9 11 13 15 17 19 21 23 25 27 29 31 33 35 37 39 41 43 45 47 49 51 53 55 57 59 61 63 ' +
      '65 67 69 71 73 75 77 79 81 83 85 87 89 91 93 95 97 99 101 103 105 107 109 111 113 115 117 119 121 123 125 ' +
      '127 129 131 133 135 137 139 141 143 145 147 149 151 153 155 157 159 161 163 165 167 169 171 173 175 177 179 ' +
      '181 183 185 187 189 191 193 195 197 198 199'
  };

  /* McIlroy's adversary ("A killer adversary for quicksort", 1999): decides the order only when it is asked, and so
   * that the pivots are bad */
  SD.killer = function (sort, n) {
    const gas = n - 1,
      val = new Int32Array(n).fill(gas),
      a = Array.from({ length: n }, (_, i) => i);
    let solid = 0,
      candidate = 0;
    const cmp = (x, y) => {
      if (val[x] === gas && val[y] === gas) {
        if (x === candidate) val[x] = solid++;
        else val[y] = solid++;
      }
      if (val[x] === gas) candidate = x;
      else if (val[y] === gas) candidate = y;
      return val[x] - val[y];
    };
    try {
      sort(a, cmp, { random: () => 0, shuffle: () => {} });
    } catch (e) {
      /* what there is will do */
    }
    return val;
  };

  /* + and * give the same result in every JavaScript engine, Math.exp need not */
  const exp = (x) => {
    let s = 1,
      t = 1;
    for (let k = 1; k < 60; k++) {
      t *= x / k;
      s += t;
    }
    return s;
  };
  /* of all the keys. It stands in the files of probes and of traces, because a battery changes with the detector: the
   * killer inputs depend on the ports */
  SD.checksum = function (B) {
    if (!B.checksum) {
      let h = 2166136261;
      for (const p of B.probes) {
        h = Math.imul(h ^ p.keys.length, 16777619);
        for (let i = 0; i < p.keys.length; i++) h = Math.imul(h ^ p.keys[i], 16777619);
      }
      B.checksum = (h >>> 0).toString(16).padStart(8, '0');
    }
    return B.checksum;
  };

  SD.battery = function (seed) {
    const rnd = SD.rng(Math.imul(seed + 1, 2654435761)),
      int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)),
      P = [],
      add = (kind, keys, o) => {
        P.push(Object.assign({ kind: kind, keys: Int32Array.from(keys) }, o));
        return P.length - 1;
      };
    const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
      perm = (n) => {
        const a = list(n, (i) => i);
        for (let i = n - 1; i > 0; i--) {
          const j = int(0, i),
            t = a[i];
          a[i] = a[j];
          a[j] = t;
        }
        return a;
      },
      up = (a) => a.sort((x, y) => x - y),
      few = (n, k) => list(n, () => int(1, k));
    /* sorted runs of these lengths, none of which can be continued into the next; a negative length: from the top down
     */
    const planted = (L) => {
      const n = L.reduce((s, l) => s + Math.abs(l), 0);
      for (;;) {
        const p = perm(n),
          a = [];
        let at = 0,
          ok = true,
          down = false;
        for (const l of L) {
          const r = up(p.slice(at, at + Math.abs(l)));
          if (l < 0) r.reverse();
          if (at && a[at - 1] < r[0] !== down) {
            ok = false;
            break;
          }
          a.push(...r);
          at += Math.abs(l);
          down = l < 0;
        }
        if (ok) return a;
      }
    };
    /* two or more runs that take turns in blocks of very different lengths, so that galloping pays */
    const blocks = (n, k, top) => {
      const R = list(k, () => []);
      for (let v = 0; v < n;) {
        const m = Math.min(n - v, Math.floor(exp(rnd() * top))),
          r = R[int(0, k - 1)];
        for (let i = 0; i < m; i++) r.push(v++);
      }
      return [].concat(...R);
    };

    /* informative ones first: they rule out nearly everything */
    const again = [];
    for (const n of [300, 60, 1000]) again.push(add('random', perm(n)));
    add('equal', few(200, 12));
    add('equal', few(60, 5));
    for (const n of [2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 7, 7, 8, 8]) again.push(add('random', perm(n)));
    for (let n = 9; n <= 72; n++)
      if (n !== 60) {
        const i = add('random', perm(n));
        if (n <= 40) again.push(i);
      }
    for (const n of [96, 100, 128, 129, 200, 256, 257, 512, 513, 1001, 1020, 1025, 2050, 4200]) add('random', perm(n));
    for (let n = 2; n <= 24; n++) add('equal', few(n, n < 8 ? 2 : 4));
    for (const [n, k] of [
      [50, 3],
      [100, 2],
      [130, 8],
      [300, 17],
      [600, 3],
      [1500, 40],
      [1300, 12],
      [2100, 30]
    ])
      add('equal', few(n, k));
    for (const n of [3, 30, 130, 600])
      add(
        'equal',
        list(n, () => 1)
      );
    for (const n of [5, 12, 40, 100, 600]) {
      add(
        'ordered',
        list(n, (i) => i)
      );
      add(
        'ordered',
        list(n, (i) => n - i)
      );
    }
    add(
      'ordered',
      list(200, (i) => (200 - i) >> 1)
    );
    add(
      'ordered',
      list(90, (i) => (90 - i) >> 2)
    );
    for (const n of [70, 300]) {
      const a = list(n, (i) => i);
      for (let k = 0; k < 3; k++) {
        const i = int(0, n - 1),
          j = int(0, n - 1),
          t = a[i];
        a[i] = a[j];
        a[j] = t;
      }
      add('ordered', a);
      add(
        'ordered',
        up(perm(n))
          .map((v) => 2 * v)
          .concat(list(10, () => int(0, 2 * n)))
      );
      add('ordered', [2 * n].concat(list(n, (i) => i)));
      add(
        'ordered',
        list(n, (i) => (i < n / 2 ? 2 * i : 2 * (n - i) - 1))
      );
      add(
        'ordered',
        list(n, (i) => (i + Math.floor(n / 3)) % n)
      );
      add(
        'ordered',
        list(n, (i) => i + int(0, 12))
      );
    }
    /* in order but for some neighbors in the right half that have changed places, the last two among them: how many
     * does a quicksort put right before it gives up? */
    for (const [n, k] of [
      [60, 4],
      [70, 5],
      [80, 6],
      [90, 7],
      [100, 8],
      [110, 9]
    ]) {
      const a = list(n, (i) => i),
        slots = perm(Math.floor(0.2 * n))
          .slice(0, k - 1)
          .map((s) => n - 4 - 2 * s);
      for (const i of [n - 2].concat(slots)) {
        const t = a[i];
        a[i] = a[i + 1];
        a[i + 1] = t;
      }
      add('ordered', a);
    }
    /* and but for a few elements that stand far away */
    for (const [n, k] of [
      [55, 1],
      [64, 2],
      [130, 1],
      [130, 3],
      [200, 5],
      [400, 4]
    ]) {
      const a = list(n, (i) => i);
      for (let j = 0; j < k; j++) {
        const x = j & 1 ? n - 1 - int(0, 3) : int(0, n - 1),
          y = int(0, n - 1),
          t = a[x];
        a[x] = a[y];
        a[y] = t;
      }
      add('ordered', a);
      if (k === 3) add('ordered', a.slice().reverse());
    }
    for (const L of SD.PROFILES) add('runs', planted(L), { runs: L.slice() });
    add('runs', planted([-70, 90, -66, 120, -80]));
    add('runs', planted([20, -30, 45, 10, -12, 64, 8, 33, -5, 90]));
    add('runs', planted([-9, 11, 24, -25, 32, 31, 16, 7, -48, 12, 100, 3]));
    add('runs', planted([70, 9, 70, 10, 70, 11, 70, 19, 70, 20, 70, 21, 70, 23, 70, 24, 70, 25, 70]));
    add('runs', planted([70, 15, 70, 16, 70, 17, 70, 31, 70, 32, 70, 33, 70, 63, 70, 64, 70, 65, 70]));
    {
      const a = planted([-70, 90, -66, 120, -80]);
      add(
        'runs',
        a.map((v) => v >> 2)
      );
      add(
        'runs',
        planted([-100, -100, -100]).map((v) => v >> 1)
      );
    }
    add('runs', planted(list(80, () => int(56, 94))));
    for (const [n, k, top] of [
      [300, 2, 4],
      [800, 2, 5.5],
      [700, 3, 5],
      [1200, 5, 5],
      [400, 2, 4.5],
      [400, 2, 3.5],
      [500, 2, 5],
      [600, 2, 4],
      [900, 3, 4.5],
      [1000, 4, 4]
    ])
      add('blocks', blocks(n, k, top));
    add(
      'blocks',
      blocks(500, 2, 5).map((v) => v >> 2)
    );
    add(
      'blocks',
      blocks(600, 2, 4).map((v) => v >> 1)
    );
    if (SD.library)
      for (const [id, n] of PREY) {
        const e = SD.libraryById(id),
          w = WRITTEN[id];
        if (w) add('killer', Int32Array.from(w.split(' '), Number), { prey: id });
        else if (e) add('killer', SD.killer(e.sort, n), { prey: id });
      }
    /* some of the first ones once more: does the sort still do the same? */
    for (const i of again) add('again', P[i].keys, { twin: i });
    return { name: 'B' + seed, seed: seed, probes: P };
  };
  /* from a name to the battery */
  SD.batteryByName = (name) => {
    const m = /^B(\d+)$/.exec(name || '');
    return m ? SD.battery(+m[1]) : null;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
