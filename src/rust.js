/* Rust's slice::sort_by and sort_unstable_by, now and before 1.81. Ports with the questions of the originals, in their
 * order. Sources: library/core/src/slice/sort. The small sorts depend on the type of the elements, not only on the
 * version. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    H = SD.heap,
    T = SD.tim,
    swap = H.swap;
  const U = (SD.rust = {});
  const lg = (n) => 31 - Math.clz32(n);
  const NET9 = [
    [0, 3],
    [1, 7],
    [2, 5],
    [4, 8],
    [0, 7],
    [2, 4],
    [3, 8],
    [5, 6],
    [0, 2],
    [1, 3],
    [4, 5],
    [7, 8],
    [1, 4],
    [3, 6],
    [5, 7],
    [0, 1],
    [2, 4],
    [3, 5],
    [6, 8],
    [2, 3],
    [4, 5],
    [6, 7],
    [1, 2],
    [3, 4],
    [5, 6]
  ];
  const NET13 = [
    [0, 12],
    [1, 10],
    [2, 9],
    [3, 7],
    [5, 11],
    [6, 8],
    [1, 6],
    [2, 3],
    [4, 11],
    [7, 9],
    [8, 10],
    [0, 4],
    [1, 2],
    [3, 6],
    [7, 8],
    [9, 10],
    [11, 12],
    [4, 6],
    [5, 9],
    [8, 11],
    [10, 12],
    [0, 5],
    [3, 8],
    [4, 7],
    [6, 11],
    [9, 10],
    [0, 1],
    [2, 5],
    [6, 9],
    [7, 8],
    [10, 11],
    [1, 3],
    [2, 4],
    [5, 6],
    [9, 10],
    [1, 2],
    [3, 4],
    [5, 7],
    [6, 8],
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
    [3, 4],
    [5, 6]
  ];

  function kit(a, cmp) {
    const lt = (x, y) => cmp(x, y) < 0,
      K = { lt: lt };
    K.insert = (lo, hi, from) => {
      for (let i = from; i < hi; i++) {
        const p = a[i];
        let j = i;
        while (j > lo && lt(p, a[j - 1])) {
          a[j] = a[j - 1];
          j--;
        }
        a[j] = p;
      }
    }; // insertion_sort_shift_left
    K.insertHead = (lo, hi) => {
      if (hi - lo < 2 || !lt(a[lo + 1], a[lo])) return;
      const p = a[lo];
      let i = lo + 1;
      do {
        a[i - 1] = a[i];
        i++;
      } while (i < hi && lt(a[i], p));
      a[i - 1] = p;
    };
    K.run = (lo, hi) => {
      const n = hi - lo;
      if (n < 2) return [n, false];
      let r = 2;
      const down = lt(a[lo + 1], a[lo]);
      while (r < n && lt(a[lo + r], a[lo + r - 1]) === down) r++;
      return [r, down];
    };
    /* merge from the end where the buffer is not */
    K.merge = (lo, mid, hi) => {
      if (mid === lo || mid >= hi) return;
      if (mid - lo <= hi - mid) {
        const b = a.slice(lo, mid);
        let i = 0,
          j = mid,
          k = lo;
        while (i < b.length && j < hi) a[k++] = lt(a[j], b[i]) ? a[j++] : b[i++];
        while (i < b.length) a[k++] = b[i++];
      } else {
        const b = a.slice(mid, hi);
        let i = mid,
          j = b.length,
          k = hi;
        while (i > lo && j > 0) a[--k] = lt(b[j - 1], a[i - 1]) ? a[--i] : b[--j];
        while (j > 0) a[--k] = b[--j];
      }
    };
    const both = (s, d, at) => {
      // bidirectional_merge: one element from the left end, one from the right end, in turns
      const n = s.length,
        h = n >> 1;
      let l = 0,
        r = h,
        lr = h - 1,
        rr = n - 1,
        k = 0,
        q = n - 1;
      for (let i = 0; i < h; i++) {
        d[at + k++] = lt(s[r], s[l]) ? s[r++] : s[l++];
        d[at + q--] = lt(s[rr], s[lr]) ? s[lr--] : s[rr--];
      }
      if (n & 1) d[at + k] = l < lr + 1 ? s[l] : s[r];
    };
    const four = (o) => {
      const v = a.slice(o, o + 4),
        c1 = lt(v[1], v[0]),
        c2 = lt(v[3], v[2]),
        A = v[c1 ? 1 : 0],
        B = v[c1 ? 0 : 1],
        C = v[c2 ? 3 : 2],
        D = v[c2 ? 2 : 3],
        c3 = lt(C, A),
        c4 = lt(D, B),
        min = c3 ? C : A,
        max = c4 ? B : D,
        ul = c3 ? A : c4 ? C : B,
        ur = c4 ? D : c3 ? B : C,
        c5 = lt(ur, ul);
      return [min, c5 ? ur : ul, c5 ? ul : ur, max];
    };
    const eight = (o) => {
      const s = four(o).concat(four(o + 4)),
        d = [];
      both(s, d, 0);
      return d;
    };
    K.general = (wide) => (lo, hi) => {
      // small_sort_general: both halves sorted, then merged from both ends
      const n = hi - lo,
        h = n >> 1;
      if (n < 2) return;
      const s = new Array(n),
        put = (o, v) => {
          for (let i = 0; i < v.length; i++) s[o + i] = v[i];
        };
      let pre = 1;
      if (wide && n >= 16) {
        put(0, eight(lo));
        put(h, eight(lo + h));
        pre = 8;
      } else if (n >= 8) {
        put(0, four(lo));
        put(h, four(lo + h));
        pre = 4;
      } else {
        s[0] = a[lo];
        s[h] = a[lo + h];
      }
      for (const o of [0, h])
        for (let i = pre, e = o ? n - h : h; i < e; i++) {
          const p = a[lo + o + i];
          let j = o + i;
          while (j > o && lt(p, s[j - 1])) {
            s[j] = s[j - 1];
            j--;
          }
          s[j] = p;
        }
      both(s, a, lo);
    };
    K.network = (lo, hi) => {
      // small_sort_network
      const n = hi - lo;
      if (n < 2) return;
      const h = n >> 1,
        region = (l, r) => {
          const m = r - l,
            net = m >= 13 ? NET13 : m >= 9 ? NET9 : null;
          if (net) for (const [x, y] of net) if (lt(a[l + y], a[l + x])) swap(a, l + x, l + y);
          K.insert(l, r, l + (m >= 13 ? 13 : m >= 9 ? 9 : 1));
        };
      if (n < 18) return region(lo, hi);
      region(lo, lo + h);
      region(lo + h, hi);
      both(a.slice(lo, hi), a, lo);
    };
    K.insertion = (lo, hi) => {
      if (hi - lo >= 2) K.insert(lo, hi, lo + 1);
    };
    const med3 = (x, y, z) => {
      const p = lt(a[x], a[y]),
        q = lt(a[x], a[z]);
      return p === q ? (lt(a[y], a[z]) !== p ? z : y) : x;
    };
    const rec = (x, y, z, n) => {
      if (n * 8 >= 64) {
        const e = n >> 3;
        x = rec(x, x + 4 * e, x + 7 * e, e);
        y = rec(y, y + 4 * e, y + 7 * e, e);
        z = rec(z, z + 4 * e, z + 7 * e, e);
      }
      return med3(x, y, z);
    };
    K.pivot = (lo, hi) => {
      const n = hi - lo,
        e = n >> 3;
      return n < 64 ? med3(lo, lo + 4 * e, lo + 7 * e) : rec(lo, lo + 4 * e, lo + 7 * e, e);
    };
    return K;
  }

  /* since 1.81: driftsort (Lukas Bergdoll and Orson Peters). Powersort's merge tree over runs that exist, quicksort for
   * what lies between them. type: 'plain' up to 16 bytes, 'large' above that, 'cell' if the elements can change behind
   * a reference */
  U.stable = (type) =>
    function (a, cmp) {
      const N = a.length,
        K = kit(a, cmp),
        lt = K.lt,
        small = type === 'cell' ? 16 : 32,
        smallSort = type === 'cell' ? K.insertion : K.general(type === 'plain');
      if (N < 2) return;
      if (N <= 20) return K.insert(0, N, 1);
      const partition = (lo, hi, p, goesLeft, ask) => {
        const l = [],
          r = [],
          P = a[p];
        for (let i = lo; i < hi; i++) (i === p ? goesLeft : ask(a[i], P)) ? l.push(a[i]) : r.push(a[i]);
        for (let i = 0; i < l.length; i++) a[lo + i] = l[i];
        for (let i = 0; i < r.length; i++) a[lo + l.length + i] = r[i];
        return l.length;
      };
      const quick = (lo, hi, limit, anc) => {
        for (;;) {
          const n = hi - lo;
          if (n <= small) return smallSort(lo, hi);
          if (limit-- === 0) return drift(lo, hi, true);
          const p = K.pivot(lo, hi),
            P = a[p];
          let eq = false,
            left = 0;
          if (anc !== null) eq = !lt(anc, P);
          if (!eq) {
            left = partition(lo, hi, p, false, lt);
            eq = left === 0;
          }
          if (eq) {
            lo += partition(lo, hi, p, true, (x, y) => !lt(y, x));
            anc = null;
            continue;
          }
          quick(lo + left, hi, limit, type === 'cell' ? null : P);
          hi = lo + left;
        }
      };
      const stable = (lo, hi) => quick(lo, hi, 2 * lg((hi - lo) | 1), null);
      const drift = (lo, hi, eager) => {
        const n = hi - lo;
        if (n < 2) return;
        const scale = ((1n << 62n) + BigInt(n) - 1n) / BigInt(n),
          good =
            n <= 4096
              ? Math.min(n - (n >> 1), 64)
              : (() => {
                  const s = (lg(n | 1) + 1) >> 1;
                  return ((1 << s) + (n >> s)) >> 1;
                })();
        const depth = (l, m, r) => {
          let x = (scale * BigInt(l + m)) ^ (scale * BigInt(m + r)),
            z = 64;
          while (x) {
            x >>= 1n;
            z--;
          }
          return z;
        };
        const st = [];
        let scan = 0,
          prev = { len: 0, sorted: true };
        for (;;) {
          let next, want;
          if (scan < n) {
            next = create(lo + scan, hi, good, eager);
            want = depth(scan - prev.len, scan, scan + next.len);
          } else {
            next = { len: 0, sorted: true };
            want = 0;
          }
          while (st.length > 1 && st[st.length - 1].want >= want) {
            const l = st.pop().run,
              s = lo + scan - l.len - prev.len;
            prev = join(s, l, prev);
          }
          st.push({ run: prev, want: want });
          if (scan >= n) break;
          scan += next.len;
          prev = next;
        }
        if (!prev.sorted) stable(lo, hi);
      };
      const create = (lo, hi, good, eager) => {
        const n = hi - lo;
        if (n >= good) {
          const [r, down] = K.run(lo, hi);
          if (r >= good) {
            if (down) T.reverse(a, lo, lo + r);
            return { len: r, sorted: true };
          }
        }
        if (eager) {
          const e = Math.min(small, n);
          quick(lo, lo + e, 0, null);
          return { len: e, sorted: true };
        }
        return { len: Math.min(good, n), sorted: false };
      };
      const join = (s, l, r) => {
        const len = l.len + r.len;
        if (!l.sorted && !r.sorted) return { len: len, sorted: false };
        if (!l.sorted) stable(s, s + l.len);
        if (!r.sorted) stable(s + l.len, s + len);
        K.merge(s, s + l.len, s + len);
        return { len: len, sorted: true };
      };
      drift(0, N, N <= small * 2);
    };

  /* since 1.81: ipnsort. type: 'word' up to 8 bytes that can be copied, 'plain' up to 16 bytes, 'large', 'cell' */
  U.unstable = (type) =>
    function (a, cmp) {
      const N = a.length,
        K = kit(a, cmp),
        lt = K.lt,
        small = type === 'cell' ? 16 : 32,
        smallSort = type === 'cell' ? K.insertion : type === 'word' ? K.network : K.general(type === 'plain');
      if (N < 2) return;
      if (N <= 20) return K.insert(0, N, 1);
      const [r, down] = K.run(0, N);
      if (r === N) {
        if (down) T.reverse(a, 0, N);
        return;
      }
      const partition = (lo, hi, p, ask) => {
        // Lomuto, cyclic: the first element waits in a gap
        swap(a, lo, p);
        const P = a[lo],
          base = lo + 1,
          n = hi - base;
        let lts = 0;
        if (n > 0) {
          const first = a[base];
          let gap = base;
          const step = (x, at) => {
            const l = ask(x, P),
              left = base + lts;
            a[gap] = a[left];
            a[left] = x;
            gap = at;
            if (l) lts++;
          };
          for (let i = base + 1; i < hi; i++) step(a[i], i);
          step(first, gap);
        }
        swap(a, lo, lo + lts);
        return lts;
      };
      (function quick(lo, hi, anc, limit) {
        for (;;) {
          if (hi - lo <= small) return smallSort(lo, hi);
          if (limit-- === 0) return void H.usual(a, lo, hi, cmp);
          const p = K.pivot(lo, hi);
          if (anc !== null && !lt(anc, a[p])) {
            lo += partition(lo, hi, p, (x, y) => !lt(y, x)) + 1;
            anc = null;
            continue;
          }
          const l = partition(lo, hi, p, lt);
          quick(lo, lo + l, anc, limit);
          anc = a[lo + l];
          lo += l + 1;
        }
      })(0, N, null, 2 * lg(N | 1));
    };

  /* until 1.80: "inspired by Timsort". rtl: until 1.66 the runs were found from right to left */
  U.oldStable = (rtl) =>
    function (a, cmp) {
      const n = a.length,
        K = kit(a, cmp),
        lt = K.lt;
      if (n < 2) return;
      if (n <= 20) {
        if (rtl) for (let i = n - 2; i >= 0; i--) K.insertHead(i, n);
        else K.insert(0, n, 1);
        return;
      }
      const st = [],
        len = (i) => st[i].hi - st[i].lo,
        next = () => {
          const k = st.length;
          if (k < 2) return -1;
          const all = rtl ? st[k - 1].lo === 0 : st[k - 1].hi === n;
          return all ||
            len(k - 2) <= len(k - 1) ||
            (k >= 3 && len(k - 3) <= len(k - 2) + len(k - 1)) ||
            (k >= 4 && len(k - 4) <= len(k - 3) + len(k - 2))
            ? k >= 3 && len(k - 3) < len(k - 1)
              ? k - 3
              : k - 2
            : -1;
        };
      const collapse = () => {
        let i;
        while ((i = next()) >= 0) {
          const l = st[rtl ? i + 1 : i],
            r = st[rtl ? i : i + 1];
          K.merge(l.lo, r.lo, r.hi);
          st.splice(i, 2, { lo: l.lo, hi: r.hi });
        }
      };
      if (rtl)
        for (let end = n; end > 0;) {
          let s = end - 1;
          if (s > 0) {
            s--;
            if (lt(a[s + 1], a[s])) {
              while (s > 0 && lt(a[s], a[s - 1])) s--;
              T.reverse(a, s, end);
            } else while (s > 0 && !lt(a[s], a[s - 1])) s--;
          }
          while (s > 0 && end - s < 10) {
            s--;
            K.insertHead(s, end);
          }
          st.push({ lo: s, hi: end });
          end = s;
          collapse();
        }
      else
        for (let lo = 0; lo < n;) {
          const [r, down] = K.run(lo, n);
          let hi = lo + r;
          if (down) T.reverse(a, lo, hi);
          if (r < 10 && hi < n) {
            hi = Math.min(lo + 10, n);
            K.insert(lo, hi, lo + Math.max(r, 1));
          }
          st.push({ lo: lo, hi: hi });
          lo = hi;
          collapse();
        }
    };

  /* until 1.80: pdqsort with partitioning in blocks. o: { shift: how the partial insertion sort goes on, equal: 'old'
   * until 1.7x, rng32: older random numbers } */
  U.oldUnstable = (o) =>
    function (a, cmp) {
      const N = a.length,
        K = kit(a, cmp),
        lt = K.lt;
      const blocks = (lo, hi, P) => {
        let l = lo,
          r = hi,
          L = [],
          R = [],
          bl = 128,
          br = 128;
        for (;;) {
          const done = r - l <= 256;
          if (done) {
            let rem = r - l;
            if (L.length || R.length) rem -= 128;
            if (L.length) br = rem;
            else if (R.length) bl = rem;
            else {
              bl = rem >> 1;
              br = rem - bl;
            }
          }
          if (!L.length) for (let i = 0; i < bl; i++) if (!lt(a[l + i], P)) L.push(i);
          if (!R.length) for (let i = 0; i < br; i++) if (lt(a[r - 1 - i], P)) R.push(i);
          const c = Math.min(L.length, R.length);
          if (c) {
            let x = l + L[0],
              y = r - R[0] - 1;
            const t = a[x];
            a[x] = a[y];
            for (let k = 1; k < c; k++) {
              x = l + L[k];
              a[y] = a[x];
              y = r - R[k] - 1;
              a[x] = a[y];
            }
            a[y] = t;
            L = L.slice(c);
            R = R.slice(c);
          }
          if (!L.length) l += bl;
          if (!R.length) r -= br;
          if (done) break;
        }
        if (L.length) {
          while (L.length) {
            swap(a, l + L.pop(), r - 1);
            r--;
          }
          return r - lo;
        }
        if (R.length) {
          while (R.length) {
            swap(a, l, r - R.pop() - 1);
            l++;
          }
          return l - lo;
        }
        return l - lo;
      };
      const partial = (lo, hi) => {
        const n = hi - lo;
        let i = 1;
        for (let s = 0; s < 5; s++) {
          while (i < n && !lt(a[lo + i], a[lo + i - 1])) i++;
          if (i === n) return true;
          if (n < 50) return false;
          swap(a, lo + i - 1, lo + i);
          if (o.shift === 'old') {
            if (i >= 2) K.insert(lo, lo + i, lo + i - 1);
            K.insertHead(lo + i, hi);
          } else if (i >= 2) {
            K.insert(lo, lo + i, lo + i - 1);
            K.insertHead(lo, lo + i);
          }
        }
        return false;
      };
      (function rec(lo, hi, pred, limit) {
        let balanced = true,
          partitioned = true;
        for (;;) {
          const n = hi - lo;
          if (n <= 20) return K.insertion(lo, hi);
          if (limit === 0) return void H.usual(a, lo, hi, cmp);
          if (!balanced) {
            let r = BigInt(n);
            let m = 1;
            while (m < n) m *= 2;
            const pos = lo + (n >> 2) * 2;
            let w = n >>> 0;
            const u32 = () => {
              w = (w ^ (w << 13)) >>> 0;
              w = (w ^ (w >>> 17)) >>> 0;
              w = (w ^ (w << 5)) >>> 0;
              return w;
            };
            for (let i = 0; i < 3; i++) {
              let q;
              if (o.rng32) {
                u32();
                q = u32() & (m - 1);
              } else {
                r ^= (r << 13n) & 0xffffffffffffffffn;
                r ^= r >> 7n;
                r ^= (r << 17n) & 0xffffffffffffffffn;
                q = Number(r & BigInt(m - 1));
              }
              if (q >= n) q -= n;
              swap(a, pos - 1 + i, lo + q);
            }
            limit--;
          }
          const q = n >> 2;
          let x = lo + q,
            y = lo + 2 * q,
            z = lo + 3 * q,
            swaps = 0,
            sorted;
          const s3 = (i, j, k) => {
            const s = [i, j, k],
              s2 = (u, v) => {
                if (lt(a[s[v]], a[s[u]])) {
                  const t = s[u];
                  s[u] = s[v];
                  s[v] = t;
                  swaps++;
                }
              };
            s2(0, 1);
            s2(1, 2);
            s2(0, 1);
            return s;
          };
          if (n >= 50) {
            x = s3(x - 1, x, x + 1)[1];
            y = s3(y - 1, y, y + 1)[1];
            z = s3(z - 1, z, z + 1)[1];
          }
          y = s3(x, y, z)[1];
          if (swaps < 12) sorted = swaps === 0;
          else {
            T.reverse(a, lo, hi);
            y = lo + hi - 1 - y;
            sorted = true;
          }
          if (balanced && partitioned && sorted && partial(lo, hi)) return;
          if (pred !== null && !lt(pred, a[y])) {
            swap(a, lo, y);
            const P = a[lo];
            let l = lo + 1,
              r = hi;
            for (;;) {
              while (l < r && !lt(P, a[l])) l++;
              if (o.equal === 'old') {
                while (l < r && lt(P, a[r - 1])) r--;
                if (l >= r) break;
                r--;
              } else {
                do r--;
                while (l < r && lt(P, a[r]));
                if (l >= r) break;
              }
              swap(a, l, r);
              l++;
            }
            lo = l;
            continue;
          }
          swap(a, lo, y);
          const P = a[lo];
          let l = lo + 1,
            r = hi;
          while (l < r && lt(a[l], P)) l++;
          while (l < r && !lt(a[r - 1], P)) r--;
          partitioned = l >= r;
          const mid = l - 1 + blocks(l, r, P);
          swap(a, lo, mid);
          const m = mid - lo;
          balanced = Math.min(m, n - m) >= n >> 3;
          if (m < hi - mid - 1) {
            rec(lo, mid, pred, limit);
            lo = mid + 1;
            pred = a[mid];
          } else {
            rec(mid + 1, hi, a[mid], limit);
            hi = mid;
          }
        }
      })(0, N, null, N ? 32 - Math.clz32(N) : 0);
    };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
