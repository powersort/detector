/* Sorts of smaller languages and engines, and of SQLite. Ports with the questions of the originals, in their order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    M = SD.merge,
    H = SD.heap,
    F = SD.families,
    swap = H.swap;
  const O = (SD.others = {});
  const lg = (n) => 31 - Math.clz32(n);
  const linear = (a, lo, hi, less) => {
    for (let i = lo + 1; i < hi; i++) for (let j = i; j > lo && less(a[j], a[j - 1]); j--) swap(a, j, j - 1);
  };

  /* QuickJS, cutils.c: three-way quicksort (Bentley and McIlroy). Equal elements are told apart by where they stood, so
   * there are never any */
  O.quickjs = function (a, cmp) {
    const C = (p, q) => cmp(p, q) || p - q,
      st = [[0, a.length, 0]];
    const med3 = (i, j, k) =>
      C(a[i], a[j]) < 0
        ? C(a[j], a[k]) < 0
          ? j
          : C(a[i], a[k]) < 0
            ? k
            : i
        : C(a[j], a[k]) > 0
          ? j
          : C(a[i], a[k]) < 0
            ? i
            : k;
    const heap = (b, n) => {
      const sift = (r, m) => {
        for (let c; (c = 2 * r + 1) < m; r = c) {
          if (c < m - 1 && C(a[b + c], a[b + c + 1]) <= 0) c++;
          if (C(a[b + r], a[b + c]) > 0) break;
          swap(a, b + r, b + c);
        }
      };
      for (let i = n >> 1; i > 0;) sift(--i, n);
      for (let i = n - 1; i > 0; i--) {
        swap(a, b, b + i);
        sift(0, i);
      }
    };
    while (st.length) {
      let [b, n, depth] = st.pop();
      while (n > 6) {
        if (++depth > 50) {
          heap(b, n);
          n = 0;
          break;
        }
        const m4 = n >> 2;
        swap(a, b, med3(b + m4, b + 2 * m4, b + 3 * m4));
        let i = 1,
          j = n;
        for (;;) {
          while (i < j && C(a[b], a[b + i]) >= 0) i++;
          while (i < --j && C(a[b], a[b + j]) <= 0);
          if (i >= j) break;
          swap(a, b + i, b + j);
          i++;
        }
        swap(a, b, b + i - 1);
        if (i - 1 > n - i) {
          st.push([b, i - 1, depth]);
          b += i;
          n -= i;
        } else {
          st.push([b + i, n - i, depth]);
          n = i - 1;
        }
      }
      for (let i = 1; i < n; i++) for (let j = b + i; j > b && C(a[j - 1], a[j]) > 0; j--) swap(a, j, j - 1);
    }
  };
  /* Duktape, duk_bi_array.c: quicksort whose pivot is chosen by chance */
  O.duktape = function (a, cmp, x) {
    (function go(lo, hi) {
      if (hi - lo < 1) return;
      swap(a, F.chance(a, lo, hi, x, hi - lo === 1), lo);
      let l = lo + 1,
        r = hi;
      for (;;) {
        while (l < hi && cmp(a[l], a[lo]) < 0) l++;
        while (r > lo && cmp(a[lo], a[r]) < 0) r--;
        if (l >= r) break;
        swap(a, l++, r--);
      }
      swap(a, lo, r);
      go(lo, r - 1);
      go(r + 1, hi);
    })(0, a.length - 1);
  };
  /* Hermes, JSLib/Sorting.cpp: introsort, stable because equal elements are told apart by where they stood */
  O.hermes = function (a, cmp) {
    const n = a.length,
      less = (p, q) => {
        const c = cmp(p, q);
        return c ? c < 0 : p < q;
      };
    if (n <= 6) return void linear(a, 0, n, less);
    const sink = (b, i, e) => {
      if (e - b <= 1) return;
      const last = b + ((e - b - 2) >> 1);
      while (i <= last) {
        let j = 2 * (i - b) + 1 + b;
        if (j + 1 < e && less(a[j], a[j + 1])) j++;
        if (!less(a[i], a[j])) break;
        swap(a, i, j);
        i = j;
      }
    };
    const heap = (b, e) => {
      if (e - b <= 1) return;
      for (let s = b + ((e - b - 2) >> 1); s >= b; s--) sink(b, s, e);
      while (e - b > 1) {
        e--;
        swap(a, b, e);
        sink(b, b, e);
      }
    };
    (function go(limit, l, r) {
      for (;;) {
        if (limit <= 0) return heap(l, r + 1);
        swap(a, l + 1, l + ((r - l) >> 1));
        if (less(a[r], a[l + 1])) swap(a, r, l + 1);
        if (less(a[l + 1], a[l])) swap(a, l + 1, l);
        if (less(a[r], a[l + 1])) swap(a, r, l + 1);
        const p = l + 1;
        let i = p + 1,
          j = r;
        for (;;) {
          while (i <= j && less(a[i], a[p])) i++;
          while (i <= j && less(a[p], a[j])) j--;
          if (i >= j) break;
          swap(a, i++, j--);
        }
        if (j !== p) swap(a, p, j);
        const L = j - l,
          R = r - j,
          left = () => (L > 6 ? go(limit - 1, l, j - 1) : linear(a, l, j, less)),
          right = () => (R > 6 ? go(limit - 1, j + 1, r) : linear(a, j + 1, r + 1, less));
        if (L <= R) {
          left();
          if (R <= 6) return right();
          l = j + 1;
        } else {
          right();
          if (L <= 6) return left();
          r = j - 1;
        }
        limit--;
      }
    })(2 * lg(n), 0, n - 1);
  };
  /* Luau (Roblox), ltablib.cpp: Lua's quicksort with a heapsort as a safety net */
  O.luau = function (a, cmp) {
    const less = (i, j) => cmp(a[i], a[j]) < 0;
    const sink = (l, u, r) => {
      const n = u - l + 1;
      while (2 * r + 2 < n) {
        let c = less(l + r, l + 2 * r + 1) ? 2 * r + 1 : r;
        if (less(l + c, l + 2 * r + 2)) c = 2 * r + 2;
        if (c === r) break;
        swap(a, l + r, l + c);
        r = c;
      }
      if (2 * r + 1 === n - 1 && less(l + r, l + 2 * r + 1)) swap(a, l + r, l + 2 * r + 1);
    };
    (function go(l, u, limit) {
      while (l < u) {
        if (limit === 0) {
          const n = u - l + 1;
          for (let i = (n >> 1) - 1; i >= 0; i--) sink(l, u, i);
          for (let i = n - 1; i > 0; i--) {
            swap(a, l, l + i);
            sink(l, l + i - 1, 0);
          }
          return;
        }
        if (less(u, l)) swap(a, u, l);
        if (u - l === 1) break;
        const m = l + ((u - l) >> 1);
        if (less(m, l)) swap(a, m, l);
        else if (less(u, m)) swap(a, m, u);
        if (u - l === 2) break;
        const p = u - 1;
        swap(a, m, p);
        let i = l,
          j = p;
        for (;;) {
          while (less(++i, p));
          while (less(p, --j));
          if (j < i) break;
          swap(a, i, j);
        }
        swap(a, p, i);
        limit = (limit >> 1) + (limit >> 2);
        if (i - l < u - i) {
          go(l, i - 1, limit);
          l = i + 1;
        } else {
          go(i + 1, u, limit);
          u = i - 1;
        }
      }
    })(0, a.length - 1, a.length);
  };
  /* SQLite, vdbesort.c: ORDER BY without an index, as long as everything fits into the memory. The list begins with the
   * last row */
  O.sqlite = function (a, cmp) {
    const merge = (p, q) => {
        const r = [];
        let i = 0,
          j = 0;
        while (i < p.length && j < q.length) r.push(cmp(p[i], q[j]) <= 0 ? p[i++] : q[j++]);
        while (i < p.length) r.push(p[i++]);
        while (j < q.length) r.push(q[j++]);
        return r;
      },
      slot = [];
    for (let k = a.length - 1; k >= 0; k--) {
      let p = [a[k]],
        i = 0;
      for (; slot[i]; i++) {
        p = merge(p, slot[i]);
        slot[i] = null;
      }
      slot[i] = p;
    }
    let p = null;
    for (const s of slot) if (s) p = p ? merge(p, s) : s;
    if (p) for (let i = 0; i < a.length; i++) a[i] = p[i];
  };
  /* SBCL, sort.lisp: lists, from the top down. From 8 elements on it looks first whether one half comes before the
   * other */
  O.sbclList = function (a, cmp) {
    const less = (p, q) => cmp(p, q) < 0;
    (function go(lo, hi) {
      const n = hi - lo;
      if (n < 2) return;
      if (n === 2) {
        if (less(a[lo + 1], a[lo])) swap(a, lo, lo + 1);
        return;
      }
      if (n === 3) {
        if (less(a[lo + 1], a[lo])) swap(a, lo, lo + 1);
        const z = a[lo + 2];
        if (less(z, a[lo + 1])) {
          a[lo + 2] = a[lo + 1];
          if (less(z, a[lo])) {
            a[lo + 1] = a[lo];
            a[lo] = z;
          } else a[lo + 1] = z;
        }
        return;
      }
      const mid = lo + (n >> 1);
      go(lo, mid);
      go(mid, hi);
      if (n >= 8) {
        if (!less(a[mid], a[mid - 1])) return;
        if (less(a[hi - 1], a[lo])) {
          const b = a.slice(lo, hi),
            m = mid - lo;
          for (let i = 0; i < n; i++) a[lo + i] = b[(i + m) % n];
          return;
        }
      }
      M.merge(a, lo, mid, hi, less);
    })(0, a.length);
  };
  /* Racket, private/sort.rkt: merge sort from the top down that copies only one half (Juszczak); the right half first
   */
  O.racket = function (a, cmp) {
    const n = a.length,
      less = (p, q) => cmp(p, q) < 0;
    let k = 1;
    while (k < n && !less(a[k], a[k - 1])) k++;
    if (k >= n) return;
    if (n === 2) return void swap(a, 0, 1);
    if (n === 3) {
      const [x, y, z] = a,
        r = less(y, x)
          ? less(z, y)
            ? [z, y, x]
            : less(z, x)
              ? [y, z, x]
              : [y, x, z]
          : less(z, x)
            ? [z, x, y]
            : [x, z, y];
      for (let i = 0; i < 3; i++) a[i] = r[i];
      return;
    }
    const A = a.slice(),
      merge = (left, a1, b1, b2, c) => {
        for (;;) {
          const x = A[a1],
            y = A[b1];
          if (left ? !less(y, x) : less(x, y)) {
            A[c++] = x;
            a1++;
            if (!(c < b1)) return;
          } else {
            A[c++] = y;
            b1++;
            if (b2 <= b1) {
              while (c < b1) A[c++] = A[a1++];
              return;
            }
          }
        }
      };
    const sort = (s, t, m) => {
      if (m === 1) {
        A[t] = A[s];
        return;
      }
      if (m === 2) {
        const x = A[s],
          y = A[s + 1];
        if (less(y, x)) {
          A[t] = y;
          A[t + 1] = x;
        } else {
          A[t] = x;
          A[t + 1] = y;
        }
        return;
      }
      if (m < 16) {
        A[t] = A[s];
        for (let i = 1; i < m; i++) {
          const r = A[s + i];
          let j = t + i;
          while (t < j && less(r, A[j - 1])) {
            A[j] = A[j - 1];
            j--;
          }
          A[j] = r;
        }
        return;
      }
      const lo = m >> 1,
        up = m - lo;
      sort(s + lo, t + lo, up);
      sort(s, s + up, lo);
      merge(true, s + up, t + lo, t + m, t);
    };
    const lo = n >> 1,
      up = n - lo;
    sort(lo, n, up);
    if (lo) sort(0, up, lo);
    merge(false, n, up, n, 0);
    for (let i = 0; i < n; i++) a[i] = A[i];
  };
  /* Chez Scheme, 5_6.ss: Olin Shivers’s opportunistic merge sort, whose leaves are runs that go up; plain merge sort
   * for lists of less than 25 elements */
  O.chez = (rightFirst) =>
    function (a, cmp) {
      const n = a.length,
        less = (p, q) => cmp(p, q) < 0;
      if (n < 2) return;
      if (n < 25)
        return void (function go(lo, hi) {
          const m = hi - lo;
          if (m < 2) return;
          const mid = lo + (m >> 1);
          if (rightFirst) {
            go(mid, hi);
            go(lo, mid);
          } else {
            go(lo, mid);
            go(mid, hi);
          }
          M.merge(a, lo, mid, hi, less);
        })(0, n);
      (function sort(l, want) {
        let len = 1;
        while (l + len < n && !less(a[l + len], a[l + len - 1])) len++;
        while (len < want && len < n - l) {
          const m = sort(l + len, len);
          M.merge(a, l, l + len, l + len + m, less);
          len += m;
        }
        return len;
      })(0, n);
    };
  /* Julia, base/sort.jl: quicksort between two buffers, where the larger elements come out in reverse order, so that it
   * is stable. The pivot stands at a place that is computed from the left end by the hash function for integers.
   * version: 1.10 (since 1.9), 1.12 (since 1.11), 1.13 */
  const ALL = (1n << 64n) - 1n,
    hash64 = (x) => {
      let h = (~x + (x << 21n)) & ALL;
      h ^= h >> 24n;
      h = (h + (h << 3n) + (h << 8n)) & ALL;
      h ^= h >> 14n;
      h = (h + (h << 2n) + (h << 4n)) & ALL;
      h ^= h >> 28n;
      return (h + (h << 31n)) & ALL;
    };
  const hash113 = (x) => {
    let h = (3n * 0xbdd89aa982704029n - x) & ALL;
    h ^= h >> 32n;
    h = (h * 0x63652a4cd374b267n) & ALL;
    return h ^ (h >> 33n);
  };
  O.julia = (version) =>
    function (a, cmp) {
      const n = a.length,
        less = (p, q) => cmp(p, q) < 0;
      if (n < 2) return;
      if (n <= 10) return void linear(a, 0, n, less);
      let k = 1;
      while (k < n && !less(a[k], a[k - 1])) k++;
      if (k >= n) return;
      k = 1;
      while (k < n && less(a[k], a[k - 1])) k++;
      if (k >= n) {
        a.reverse();
        return;
      }
      const v = [null].concat(a),
        t = new Array(n + 1),
        place = (lo, m) => {
          const x = BigInt(lo);
          return (
            lo +
            Number(
              (version === '1.10' ? hash64(x) : ((version === '1.13' ? hash113(x) : hash64(x)) - x) & ALL) % BigInt(m)
            )
          );
        };
      const split = (to, from, lo, hi, rev) => {
        const at = place(lo, hi - lo + 1),
          pivot = from[at];
        let over = 0;
        const put = (x, up) => {
          to[(up ? hi : lo) - over] = x;
          if (up) over++;
        };
        for (; lo < at; lo++) {
          const x = from[lo];
          put(x, rev ? !less(x, pivot) : less(pivot, x));
        }
        for (; lo < hi; lo++) {
          const x = from[lo + 1];
          put(x, rev ? less(pivot, x) : !less(x, pivot));
        }
        v[lo - over] = pivot;
        return lo - over;
      };
      (function go(lo, hi, swapped, rev) {
        while (lo < hi && hi - lo > 20) {
          const j = swapped ? split(v, t, lo, hi, rev) : split(t, v, lo, hi, rev);
          swapped = !swapped;
          if (j - lo < hi - j) {
            go(lo, j - 1, swapped, rev);
            lo = j + 1;
            rev = !rev;
          } else {
            go(j + 1, hi, swapped, !rev);
            hi = j - 1;
          }
        }
        if (hi < lo) return;
        if (swapped) for (let i = lo; i <= hi; i++) v[i] = t[i];
        if (rev) SD.tim.reverse(v, lo, hi + 1);
        linear(v, lo, hi + 1, less);
      })(1, n, false, false);
      for (let i = 0; i < n; i++) a[i] = v[i + 1];
    };
  /* Wolfram Language: Sort with an ordering function. The source is not public: this is what its questions show. Merge
   * sort from the top down, 3 = 2 + 1, else the left half is the smaller one. It looks first whether the halves are in
   * order, and does not ask again what it knows from that. Only for two halves of three elements it asks something
   * twice, if the first two elements of the right half come first */
  O.wolfram = function (a, cmp) {
    (function go(lo, hi) {
      const n = hi - lo;
      if (n < 2) return;
      const mid = lo + (n === 3 ? 2 : n >> 1);
      go(lo, mid);
      go(mid, hi);
      if (cmp(a[mid - 1], a[mid]) <= 0) return;
      const A = a.slice(lo, mid),
        B = a.slice(mid, hi);
      let i = 0,
        j = 0,
        k = lo;
      for (; i < A.length; i++) {
        if (n === 6 && i === 1 && j === 2) cmp(A[1], B[1]);
        if (i === A.length - 1 && !j) a[k++] = B[j++];
        while (j < B.length && cmp(A[i], B[j]) > 0) a[k++] = B[j++];
        a[k++] = A[i];
      }
      while (j < B.length) a[k++] = B[j++];
    })(0, a.length);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
