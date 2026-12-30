/* More libraries that sort with Powersort, Peeksort or Timsort, and the reference implementations of the papers. Ports
 * with the questions of the originals, in their order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    T = SD.tim,
    M = SD.merge,
    PO = SD.policies,
    swap = SD.heap.swap;
  const W = (SD.power = {});
  const lt = (cmp) => (x, y) => cmp(x, y) < 0;

  /* a run stack for a policy of policies.js that decides while the runs come in; merge(lo, mid, hi) */
  const stack = (id, n, merge) => {
    const S = PO.Stack((l, r) => merge(l.start, r.start, r.start + r.len)),
      P = PO.byId(id).make(n);
    return {
      found(lo, hi) {
        const r = { lo: lo, hi: hi, start: lo, len: hi - lo };
        if (P.before) P.before(S, r);
        S.push(r);
        if (P.after) P.after(S);
      },
      finish() {
        P.finish(S);
      }
    };
  };
  W.stack = stack;

  /* ---------- NumPy, npy_timsort and timsort_ for arrays of objects o: { cmp3: the comparison asks x < y, and then
   * y < x if that is false; first: the first question of a run is a[lo] <= a[lo + 1]; limit: 16 or 64; policy, soft:
   * ties in the lengths count as smaller } */
  W.numpy = (o) =>
    function (a, ask) {
      const n = a.length;
      if (n < 2) return;
      const cmp = o.cmp3 ? (x, y) => (ask(x, y) < 0 ? -1 : ask(y, x) < 0 ? 1 : 0) : ask,
        less = lt(cmp);
      const right = (lo, size, key) => {
        if (less(key, a[lo])) return 0;
        let last = 0,
          ofs = 1;
        for (;;) {
          if (size <= ofs) {
            ofs = size;
            break;
          }
          if (less(key, a[lo + ofs])) break;
          last = ofs;
          ofs = 2 * ofs + 1;
        }
        while (last + 1 < ofs) {
          const m = last + ((ofs - last) >> 1);
          if (less(key, a[lo + m])) ofs = m;
          else last = m;
        }
        return ofs;
      };
      const left = (lo, size, key) => {
        if (less(a[lo + size - 1], key)) return size;
        let last = 0,
          ofs = 1;
        for (;;) {
          if (size <= ofs) {
            ofs = size;
            break;
          }
          if (less(a[lo + size - ofs - 1], key)) break;
          last = ofs;
          ofs = 2 * ofs + 1;
        }
        let l = size - ofs - 1,
          r = size - last - 1;
        while (l + 1 < r) {
          const m = l + ((r - l) >> 1);
          if (less(a[lo + m], key)) l = m;
          else r = m;
        }
        return r;
      };
      const merge = (lo, mid, hi) => {
        const k = right(lo, mid - lo, a[mid]);
        if (k === mid - lo) return;
        let l1 = mid - lo - k,
          l2 = left(mid, hi - mid, a[mid - 1]),
          p1 = lo + k,
          p2 = mid;
        if (l2 < l1) {
          const b = a.slice(mid, mid + l2);
          const start = p1 - 1;
          p1 += l1 - 1;
          p2 += l2 - 1;
          let p3 = l2 - 1;
          a[p2--] = a[p1--];
          while (p1 < p2 && start < p1) a[p2--] = less(b[p3], a[p1]) ? a[p1--] : b[p3--];
          if (p1 !== p2) while (p2 > start) a[p2--] = b[p3--];
        } else {
          const b = a.slice(p1, mid),
            end = mid + l2;
          let p3 = 0;
          a[p1++] = a[p2++];
          while (p1 < p2 && p2 < end) a[p1++] = less(a[p2], b[p3]) ? a[p2++] : b[p3++];
          while (p1 < p2) a[p1++] = b[p3++];
        }
      };
      let r = 0,
        m = n;
      while (m > o.limit) {
        r |= m & 1;
        m >>= 1;
      }
      const minrun = m + r;
      const count = (lo) => {
        if (n - lo === 1) return 1;
        let i = lo + 1;
        if (o.first ? cmp(a[lo], a[lo + 1]) <= 0 : !less(a[lo + 1], a[lo]))
          while (i < n - 1 && (o.first ? cmp(a[i], a[i + 1]) <= 0 : !less(a[i + 1], a[i]))) i++;
        else {
          while (i < n - 1 && less(a[i + 1], a[i])) i++;
          T.reverse(a, lo, i + 1);
        }
        let len = i + 1 - lo;
        if (len < minrun) {
          const e = lo + (lo + minrun < n ? minrun : n - lo);
          for (let k = lo + len; k < e; k++) {
            const v = a[k];
            let j = k;
            while (lo < j && less(v, a[j - 1])) {
              a[j] = a[j - 1];
              j--;
            }
            a[j] = v;
          }
          len = e - lo;
        }
        return len;
      };
      const st = [],
        join = (i) => {
          const l = st[i],
            q = st[i + 1];
          merge(l.lo, q.lo, q.lo + q.len);
          l.len += q.len;
          l.power = q.power;
          st.splice(i + 1, 1);
        };
      for (let lo = 0; lo < n;) {
        const len = count(lo);
        if (o.policy === 'power') {
          if (st.length) {
            const t = st[st.length - 1],
              p = PO.power(t.lo, t.len, len, n);
            while (st.length > 1 && st[st.length - 2].power > p) join(st.length - 2);
            st[st.length - 1].power = p;
          }
          st.push({ lo: lo, len: len, power: 0 });
        } else {
          st.push({ lo: lo, len: len });
          while (st.length > 1) {
            const h = st.length,
              L = (k) => st[h - k].len;
            if ((h > 2 && L(3) <= L(2) + L(1)) || (h > 3 && L(4) <= L(3) + L(2))) join(L(3) <= L(1) ? h - 3 : h - 2);
            else if (L(2) <= L(1)) join(h - 2);
            else break;
          }
        }
        lo += len;
      }
      while (st.length > 2) join(st[st.length - 3].len <= st[st.length - 1].len ? st.length - 3 : st.length - 2);
      if (st.length > 1) join(0);
    };

  /* ---------- run finders, insertion sorts and merges of the reference implementations */
  const reverse = T.reverse;
  /* extend_and_reverse_run_right (wild): the first question is asked twice, always as a[i] against a[i + 1] */
  const runTwice = (a, lo, hi, cmp) => {
    let j = lo;
    if (lo + 1 >= hi) return hi - lo;
    if (cmp(a[j], a[j + 1]) > 0) {
      while (j + 1 < hi && cmp(a[j], a[j + 1]) > 0) j++;
      j++;
      reverse(a, lo, j);
    } else {
      while (j + 1 < hi && cmp(a[j], a[j + 1]) <= 0) j++;
      j++;
    }
    return j - lo;
  };
  const runLR = (W.runLR = (a, lo, hi, cmp) => {
    let n = lo + 1;
    if (n >= hi) return hi - lo;
    if (cmp(a[lo], a[n]) > 0) {
      for (n++; n < hi && cmp(a[n - 1], a[n]) > 0;) n++;
      reverse(a, lo, n);
    } else for (n++; n < hi && cmp(a[n - 1], a[n]) <= 0;) n++;
    return n - lo;
  });
  const linear = (a, lo, hi, start, cmp) => {
    for (let i = Math.max(start, lo + 1); i < hi; i++) {
      const v = a[i];
      let j = i;
      while (j > lo && cmp(v, a[j - 1]) < 0) {
        a[j] = a[j - 1];
        j--;
      }
      a[j] = v;
    }
  };
  W.MERGE = {
    basic: (a, lo, mid, hi, cmp) => {
      const b = a.slice(lo, hi),
        m = mid - lo,
        e = hi - lo;
      let i = 0,
        j = m,
        k = lo;
      while (i < m && j < e) a[k++] = cmp(b[i], b[j]) <= 0 ? b[i++] : b[j++];
      while (i < m) a[k++] = b[i++];
      while (j < e) a[k++] = b[j++];
    },
    half: (a, lo, mid, hi, cmp) => {
      if (mid - lo <= hi - mid) return W.MERGE.basic(a, lo, mid, hi, cmp);
      const b = a.slice(mid, hi);
      let c1 = mid - 1,
        c2 = hi - mid - 1,
        o = hi - 1;
      while (c1 >= lo && c2 >= 0) a[o--] = cmp(a[c1], b[c2]) <= 0 ? b[c2--] : a[c1--];
      while (c2 >= 0) a[o--] = b[c2--];
    },
    bitonic: (a, lo, mid, hi, cmp) => {
      const b = a.slice(lo, mid).concat(a.slice(mid, hi).reverse());
      let i = 0,
        j = hi - lo - 1;
      for (let k = lo; k < hi; k++) a[k] = cmp(b[j], b[i]) < 0 ? b[j--] : b[i++];
    }
  };

  /* github.com/sebawild/powersort (C++). merge: basic (COPY_BOTH), half (COPY_SMALLER), bitonic
   * (UNSTABLE_BITONIC_MERGE) */
  W.wild = (merge) =>
    function (a, cmp) {
      const n = a.length;
      if (n < 2) return;
      const S = stack('powersort', n, (l, m, h) => W.MERGE[merge](a, l, m, h, cmp));
      for (let lo = 0; lo < n;) {
        let len = runTwice(a, lo, n, cmp);
        if (len < 24) {
          const f = Math.min(24, n - lo);
          linear(a, lo, lo + f, lo + len, cmp);
          len = f;
        }
        S.found(lo, lo + len);
        lo += len;
      }
      S.finish();
    };
  /* Peeksort. o: { cut, nix } */
  W.peek = (o) =>
    function (a, cmp) {
      const n = a.length,
        nix = o.nix;
      if (n < 2) return;
      if (nix && n === 2) {
        if (cmp(a[1], a[0]) < 0) swap(a, 0, 1);
        return;
      }
      const down = nix ? (i) => cmp(a[i], a[i - 1]) < 0 : (i) => cmp(a[i - 1], a[i]) > 0,
        merge = nix
          ? (l, m, h) => T.mergeLinear({ a: a, cmp: cmp }, l, m, h)
          : (l, m, h) => W.MERGE.basic(a, l, m, h, cmp);
      (function peek(lo, hi, e, g) {
        // a[lo..e) and a[g..hi) are sorted already
        if (e === hi || g === lo) return;
        const k = hi - lo;
        if (k <= o.cut) return void linear(a, lo, hi, nix ? lo + 1 : e, cmp);
        const m = lo + (k >> 1);
        if (m <= e) {
          peek(e, hi, e + 1, g);
          return merge(lo, e, hi);
        }
        if (m >= g) {
          peek(lo, g, e, g - 1);
          return merge(lo, g, hi);
        }
        const d = down(m);
        let i = m,
          j = m - 1;
        while (i - 1 > e && down(i - 1) === d) i--;
        i--;
        while (j + 1 < g && down(j + 1) === d) j++;
        j++;
        if (d) reverse(a, i, j);
        if (i === lo && j === hi) return;
        if (m - i < j - m) {
          peek(lo, i, e, i - 1);
          peek(i, hi, j, g);
          merge(lo, i, hi);
        } else {
          peek(lo, j, e, i);
          peek(j, hi, j + 1, g);
          merge(lo, j, hi);
        }
      })(0, n, nix ? 0 : 1, nix ? n : n - 1);
    };
  W.nix = W.peek({ cut: 16, nix: true }); // Nix, src/libutil/include/nix/util/sort.hh

  /* merging up to four runs with a tournament tree, by stages (Gelling, Nebel, Smith and Wild 2023). at: the starts of
   * the runs, and the end. As long as no run can run out, the tree is played without a look at the ends; then the loser
   * goes back, and the tree is set up anew. */
  W.multiway = function (a, at, cmp) {
    const lo = at[0],
      hi = at[at.length - 1],
      n = hi - lo,
      b = a.slice(lo, hi);
    b.push(b[n - 1]);
    let l = lo;
    let c = at.slice(0, -1).map((x) => x - lo),
      e = at.slice(1).map((x) => x - lo);
    const le = (i, j) => cmp(b[i], b[j]) <= 0,
      drop = (i) => {
        c.splice(i, 1);
        e.splice(i, 1);
      };
    for (;;) {
      const i = c.findIndex((x, j) => x === e[j]);
      if (i < 0) break;
      drop(i);
    }
    for (; c.length > 2;) {
      const four = c.length === 4;
      let x, y, z;
      const first = () => {
          x = le(c[0], c[1]) ? c[0]++ : c[1]++;
        },
        second = () => {
          y = !four ? c[2]++ : le(c[2], c[3]) ? c[2]++ : c[3]++;
        },
        final = () => {
          z = le(x, y);
        };
      first();
      second();
      final();
      for (;;) {
        let safe = Math.min(...c.map((s, i) => e[i] - s));
        if (safe > 0) {
          for (; safe > 0; safe--) {
            a[l++] = b[z ? x : y];
            if (z) first();
            else second();
            final();
          }
          continue;
        }
        a[l++] = b[z ? x : y];
        const back = z ? y : x;
        c[c.findIndex((s) => s - 1 === back)]--;
        const i = c.findIndex((s, j) => s === e[j]);
        if (i >= 0) {
          drop(i);
          break;
        }
        if (l >= hi) return;
        first();
        second();
        final();
      }
    }
    if (c.length < 2) return;
    while (c[0] < e[0] && c[1] < e[1]) a[l++] = le(c[0], c[1]) ? b[c[0]++] : b[c[1]++];
    while (c[0] < e[0]) a[l++] = b[c[0]++];
    while (c[1] < e[1]) a[l++] = b[c[1]++];
  };
  /* 4-way Powersort: powers to the base of 4, runs of the same power are merged together */
  W.wild4 = function (a, cmp) {
    const n = a.length;
    if (n < 2) return;
    const st = [];
    let A = null;
    const top = () => st[st.length - 1];
    const merge = (k) => {
      const runs = st.splice(st.length - k, k),
        at = runs.map((r) => r.lo).concat([A.lo, A.hi]);
      if (k === 1) W.MERGE.basic(a, at[0], at[1], at[2], cmp);
      else W.multiway(a, at, cmp);
      A.lo = at[0];
    };
    for (let lo = 0; lo < n;) {
      let len = runTwice(a, lo, n, cmp);
      if (len < 24) {
        const f = Math.min(24, n - lo);
        linear(a, lo, lo + f, lo + len, cmp);
        len = f;
      }
      const B = { lo: lo, hi: lo + len };
      if (A) {
        const p = Math.floor((PO.power(A.lo, A.hi - A.lo, len, n) - 1) / 2) + 1;
        while (st.length && top().power > p) {
          let k = 1;
          while (k < st.length && st[st.length - 1 - k].power === top().power) k++;
          merge(k);
        }
        st.push({ lo: A.lo, power: p });
      }
      A = B;
      lo += len;
    }
    if (st.length % 3) merge(st.length % 3);
    while (st.length) merge(3);
  };

  /* Trotsort: Timsort without galloping, from the same repository */
  W.trot = (binary) =>
    function (a, cmp) {
      const n = a.length,
        ins = binary ? T.binaryInsertion : linear;
      if (n < 2) return;
      if (n < 32) {
        const r = runLR(a, 0, n, cmp);
        return void ins(a, 0, n, r, cmp);
      }
      const S = stack('timsort4', n, (l, m, h) => W.MERGE.half(a, l, m, h, cmp)),
        least = T.minrun.java(n)();
      for (let lo = 0; lo < n;) {
        let len = runLR(a, lo, n, cmp);
        if (len < least) {
          const f = Math.min(least, n - lo);
          ins(a, lo, lo + f, lo + len, cmp);
          len = f;
        }
        S.found(lo, lo + len);
        lo += len;
      }
      S.finish();
    };

  /* Kuroko: list.sort(). No shortest run */
  W.kuroko = function (a, cmp) {
    const n = a.length;
    if (n < 2) return;
    const o = { a: a, cmp: cmp },
      S = stack('powersort', n, (l, m, h) =>
        m - l <= h - m ? T.mergeLinear(o, l, m, h) : M.mergeBack(a, l, m, h, lt(cmp))
      );
    for (let lo = 0; lo < n;) {
      const len = T.countRun(a, lo, n, cmp);
      S.found(lo, lo + len);
      lo += len;
    }
    S.finish();
  };
  /* AssemblyScript: Array#sort. Inserts two elements at a time; the merge needs no bounds checks and asks about an
   * element and itself at its end. tight: compiled for small code, one element at a time */
  W.assemblyscript = (tight) =>
    function (a, cmp) {
      const n = a.length,
        order = (i) => {
          if (cmp(a[i], a[i + 1]) > 0) swap(a, i, i + 1);
        };
      if (n < 2) return;
      if (n < 4 && !tight) {
        if (n === 3) {
          order(0);
          order(1);
        }
        return order(0);
      }
      const pairs = tight
        ? (lo, hi, sorted) => linear(a, lo, hi, lo + sorted, cmp)
        : (lo, hi, sorted) => {
            const range = hi - lo;
            for (let i = lo + (sorted === 0 ? range & 1 : sorted - ((range - sorted) & 1)); i < hi; i += 2) {
              let min = a[i + 1],
                max = a[i];
              if (cmp(a[i], a[i + 1]) <= 0) {
                min = a[i];
                max = a[i + 1];
              }
              let j = i - 1;
              while (j >= lo && cmp(a[j], max) > 0) {
                a[j + 2] = a[j];
                j--;
              }
              a[j + 2] = max;
              while (j >= lo && cmp(a[j], min) > 0) {
                a[j + 1] = a[j];
                j--;
              }
              a[j + 1] = min;
            }
          };
      if (n <= 48) return void pairs(0, n, 0);
      const S = stack('powersort', n, (l, m, h) => W.MERGE.bitonic(a, l, m, h, cmp));
      const run = (lo) => {
        let j = lo + 1;
        if (j >= n) return 1;
        if (cmp(a[lo], a[j]) > 0) {
          while (j + 1 < n && cmp(a[j + 1], a[j]) < 0) j++;
          reverse(a, lo, j + 1);
        } else while (j + 1 < n && cmp(a[j + 1], a[j]) >= 0) j++;
        return j + 1 - lo;
      };
      for (let lo = 0; lo < n;) {
        let len = run(lo);
        if (len < 32) {
          const f = Math.min(32, n - lo);
          pairs(lo, lo + f, len);
          len = f;
        }
        S.found(lo, lo + len);
        lo += len;
      }
      S.finish();
    };

  /* cpp-TimSort, gfx::timsort, after Java's. Its galloping threshold is min(threshold, 1) after a merge, not max as in
   * Java. o: { minrun: 'cpython' | 'java', old: version 1.0 } */
  W.gfx = (o) =>
    function (a, cmp) {
      const n = a.length;
      if (n < 2) return;
      if (n < 32) {
        const r = T.countRun(a, 0, n, cmp);
        return void T.binaryInsertion(a, 0, n, r, cmp);
      }
      let least = 7;
      const J = o.old ? 'twice' : false;
      const merge = (lo, mid, hi) => {
        const k = T.gallopRight(a[mid], a, lo, mid - lo, 0, cmp);
        let b1 = lo + k,
          n1 = mid - b1;
        if (!n1) return;
        let n2 = T.gallopLeft(a[mid - 1], a, mid, hi - mid, hi - mid - 1, cmp, J);
        if (!n2) return;
        let g = least,
          w1,
          w2;
        let begun = false;
        const end = () => {
          if (begun || !o.old) least = Math.min(g, 1);
        };
        if (n1 <= n2) {
          if (!o.old && (n1 === 1 || n2 === 1)) {
            const t = a.slice(b1, mid + n2),
              r = n1 === 1 ? t.slice(1).concat([t[0]]) : [t[n1]].concat(t.slice(0, n1));
            for (let i = 0; i < r.length; i++) a[b1 + i] = r[i];
            return;
          }
          const t = a.slice(b1, mid);
          let c1 = 0,
            c2 = mid,
            d = b1;
          const rest = () => {
            if (n1 === 1) {
              while (n2-- > 0) a[d++] = a[c2++];
              a[d] = t[c1];
            } else while (n1-- > 0) a[d++] = t[c1++];
            end();
          };
          a[d++] = a[c2++];
          if (--n2 === 0 || n1 === 1) return rest();
          for (begun = true; ;) {
            w1 = w2 = 0;
            do {
              if (cmp(a[c2], t[c1]) < 0) {
                a[d++] = a[c2++];
                w2++;
                w1 = 0;
                if (--n2 === 0) return rest();
              } else {
                a[d++] = t[c1++];
                w1++;
                w2 = 0;
                if (--n1 === 1) return rest();
              }
            } while ((w1 | w2) < g);
            do {
              w1 = T.gallopRight(a[c2], t, c1, n1, 0, cmp);
              if (w1) {
                for (let i = 0; i < w1; i++) a[d++] = t[c1++];
                n1 -= w1;
                if (n1 <= 1) return rest();
              }
              a[d++] = a[c2++];
              if (--n2 === 0) return rest();
              w2 = T.gallopLeft(t[c1], a, c2, n2, 0, cmp, J);
              if (w2) {
                for (let i = 0; i < w2; i++) a[d++] = a[c2++];
                n2 -= w2;
                if (n2 === 0) return rest();
              }
              a[d++] = t[c1++];
              if (--n1 === 1) return rest();
              g--;
            } while (w1 >= 7 || w2 >= 7);
            if (g < 0) g = 0;
            g += 2;
          }
        }
        if (!o.old && n2 === 1) {
          const v = a[mid];
          for (let i = mid; i > b1; i--) a[i] = a[i - 1];
          a[b1] = v;
          return;
        }
        const t = a.slice(mid, mid + n2);
        let c1 = mid - 1,
          c2 = n2 - 1,
          d = mid + n2 - 1;
        const rest = () => {
          if (n2 === 1) {
            while (n1-- > 0) a[d--] = a[c1--];
            a[d] = t[c2];
          } else while (n2-- > 0) a[d--] = t[c2--];
          end();
        };
        a[d--] = a[c1--];
        if (--n1 === 0 || n2 === 1) return rest();
        for (begun = true; ;) {
          w1 = w2 = 0;
          do {
            if (cmp(t[c2], a[c1]) < 0) {
              a[d--] = a[c1--];
              w1++;
              w2 = 0;
              if (--n1 === 0) return rest();
            } else {
              a[d--] = t[c2--];
              w2++;
              w1 = 0;
              if (--n2 === 1) return rest();
            }
          } while ((w1 | w2) < g);
          do {
            w1 = n1 - T.gallopRight(t[c2], a, b1, n1, n1 - 1, cmp);
            if (w1) {
              for (let i = 0; i < w1; i++) a[d--] = a[c1--];
              n1 -= w1;
              if (n1 === 0) return rest();
            }
            a[d--] = t[c2--];
            if (--n2 === 1) return rest();
            w2 = n2 - T.gallopLeft(a[c1], t, 0, n2, n2 - 1, cmp, J);
            if (w2) {
              for (let i = 0; i < w2; i++) a[d--] = t[c2--];
              n2 -= w2;
              if (n2 <= 1) return rest();
            }
            a[d--] = a[c1--];
            if (--n1 === 0) return rest();
            g--;
          } while (w1 >= 7 || w2 >= 7);
          if (g < 0) g = 0;
          g += 2;
        }
      };
      const S = stack('timsort4', n, merge),
        need = T.minrun[o.minrun](n)();
      for (let lo = 0; lo < n;) {
        let len = T.countRun(a, lo, n, cmp);
        if (len < need) {
          const f = Math.min(need, n - lo);
          T.binaryInsertion(a, lo, lo + f, lo + len, cmp);
          len = f;
        }
        S.found(lo, lo + len);
        lo += len;
      }
      S.finish();
    };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
