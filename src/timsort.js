/* Timsort, Powersort and what the libraries made of them: ports that ask the same questions in the same order as the
 * originals. Sources: CPython Objects/listobject.c, java.util.TimSort, V8 third_party/v8/builtins/array-sort.tq, WebKit
 * runtime/StableSort.h. test/real.js compares the ports with the real thing, question by question. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {});
  const T = (SD.tim = {});
  const reverse = (T.reverse = function (a, i, j) {
    j--;
    while (i < j) {
      const t = a[i];
      a[i++] = a[j];
      a[j--] = t;
    }
  });

  /* ---------- runs */
  /* the run that begins at lo: the longest a[lo] <= a[lo+1] <= ..., or a[lo] > a[lo+1] > ..., which is turned around.
   * Gives its length. */
  T.countRun = function (a, lo, hi, cmp) {
    let n = lo + 1;
    if (n >= hi) return hi - lo;
    if (cmp(a[n], a[n - 1]) < 0) {
      for (n++; n < hi && cmp(a[n], a[n - 1]) < 0;) n++;
      reverse(a, lo, n);
    } else for (n++; n < hi && !(cmp(a[n], a[n - 1]) < 0);) n++;
    return n - lo;
  };
  /* only a[lo] <= a[lo+1] <= ... (WebKit 2025) */
  T.countUp = function (a, lo, hi, cmp) {
    let n = lo + 1;
    while (n < hi && !(cmp(a[n], a[n - 1]) < 0)) n++;
    return n - lo;
  };
  /* CPython since 3.13: equal elements may also be part of a run that goes down */
  T.countRunEq = function (a, lo, hi, cmp) {
    let n = lo + 1,
      neq = 0;
    const back = () => {
      if (neq) {
        reverse(a, n - neq - 1, n);
        neq = 0;
      }
    };
    while (n < hi && !(cmp(a[n], a[n - 1]) < 0)) n++;
    if (n >= hi) return hi - lo;
    if (n - lo > 1) {
      if (cmp(a[lo], a[n - 1]) < 0) return n - lo;
      reverse(a, lo, n);
    }
    for (n++; n < hi; n++) {
      if (cmp(a[n], a[n - 1]) < 0) back();
      else if (cmp(a[n - 1], a[n]) < 0) break;
      else neq++;
    }
    back();
    reverse(a, lo, n);
    while (n < hi && !(cmp(a[n], a[n - 1]) < 0)) n++;
    return n - lo;
  };
  /* a[lo..start) is sorted; insert the rest, each by binary search */
  T.binaryInsertion = function (a, lo, hi, start, cmp) {
    if (start === lo) start++;
    for (; start < hi; start++) {
      const p = a[start];
      let l = lo,
        r = start;
      while (l < r) {
        const m = (l + r) >> 1;
        if (cmp(p, a[m]) < 0) r = m;
        else l = m + 1;
      }
      for (let k = start; k > l; k--) a[k] = a[k - 1];
      a[l] = p;
    }
  };

  /* the shortest run that is allowed. Gives a function that is asked anew for every run. */
  T.minrun = {
    cpython: (n) => {
      let r = 0;
      while (n >= 64) {
        r |= n & 1;
        n >>= 1;
      }
      return () => n + r;
    },
    java: (n) => {
      let r = 0;
      while (n >= 32) {
        r |= n & 1;
        n >>= 1;
      }
      return () => n + r;
    },
    next: (n) => {
      let e = 0,
        at = 0;
      while (n >> e >= 64) e++;
      const mask = (1 << e) - 1;
      return () => {
        at += n;
        const r = at >> e;
        at &= mask;
        return r;
      };
    } // CPython since 3.15, V8 since 15
  };

  /* ---------- merging */
  /* where does key belong in a[base .. base+n)? Left: before its equals. Right: after them. The search begins at base +
   * hint. javaArgs: java.util.TimSort asks compare(key, a[i]) also in gallopLeft */
  T.gallopLeft = function (key, a, base, n, hint, cmp, javaArgs) {
    const less = javaArgs === true ? (i) => cmp(key, a[base + i]) > 0 : (i) => cmp(a[base + i], key) < 0,
      probe = javaArgs === 'twice' ? (i) => !(cmp(key, a[base + i]) < 0) && less(i) : less;
    let last = 0,
      ofs = 1; // twice: cpp-TimSort 1.0
    if (probe(hint)) {
      const most = n - hint;
      while (ofs < most && probe(hint + ofs)) {
        last = ofs;
        ofs = 2 * ofs + 1;
      }
      if (ofs > most) ofs = most;
      last += hint;
      ofs += hint;
    } else {
      const most = hint + 1;
      while (ofs < most && !probe(hint - ofs)) {
        last = ofs;
        ofs = 2 * ofs + 1;
      }
      if (ofs > most) ofs = most;
      const k = last;
      last = hint - ofs;
      ofs = hint - k;
    }
    last++;
    while (last < ofs) {
      const m = last + ((ofs - last) >> 1);
      if (less(m)) last = m + 1;
      else ofs = m;
    }
    return ofs;
  };
  T.gallopRight = function (key, a, base, n, hint, cmp) {
    const less = (i) => cmp(key, a[base + i]) < 0;
    let last = 0,
      ofs = 1;
    if (less(hint)) {
      const most = hint + 1;
      while (ofs < most && less(hint - ofs)) {
        last = ofs;
        ofs = 2 * ofs + 1;
      }
      if (ofs > most) ofs = most;
      const k = last;
      last = hint - ofs;
      ofs = hint - k;
    } else {
      const most = n - hint;
      while (ofs < most && !less(hint + ofs)) {
        last = ofs;
        ofs = 2 * ofs + 1;
      }
      if (ofs > most) ofs = most;
      last += hint;
      ofs += hint;
    }
    last++;
    while (last < ofs) {
      const m = last + ((ofs - last) >> 1);
      if (less(m)) ofs = m;
      else last = m + 1;
    }
    return ofs;
  };
  const MIN_GALLOP = 7;
  /* S: { a, cmp, minGallop, javaArgs } */
  function mergeLo(S, base1, n1, base2, n2) {
    const a = S.a,
      cmp = S.cmp,
      tmp = a.slice(base1, base1 + n1),
      J = S.javaArgs;
    let c1 = 0,
      c2 = base2,
      d = base1,
      g = S.minGallop;
    const rest1 = () => {
        while (n1-- > 0) a[d++] = tmp[c1++];
      },
      copyB = () => {
        while (n2-- > 0) a[d++] = a[c2++];
        a[d] = tmp[c1];
      };
    a[d++] = a[c2++];
    if (--n2 === 0) return rest1();
    if (n1 === 1) return copyB();
    for (;;) {
      let w1 = 0,
        w2 = 0;
      for (;;) {
        if (cmp(a[c2], tmp[c1]) < 0) {
          a[d++] = a[c2++];
          w2++;
          w1 = 0;
          if (--n2 === 0) return rest1();
          if (w2 >= g) break;
        } else {
          a[d++] = tmp[c1++];
          w1++;
          w2 = 0;
          if (--n1 === 1) return copyB();
          if (w1 >= g) break;
        }
      }
      g++;
      do {
        if (g > 1) g--;
        S.minGallop = g;
        w1 = T.gallopRight(a[c2], tmp, c1, n1, 0, cmp);
        if (w1) {
          for (let i = 0; i < w1; i++) a[d++] = tmp[c1++];
          n1 -= w1;
          if (n1 === 1) return copyB();
          if (n1 === 0) return;
        }
        a[d++] = a[c2++];
        if (--n2 === 0) return rest1();
        w2 = T.gallopLeft(tmp[c1], a, c2, n2, 0, cmp, J);
        if (w2) {
          for (let i = 0; i < w2; i++) a[d++] = a[c2++];
          n2 -= w2;
          if (n2 === 0) return rest1();
        }
        a[d++] = tmp[c1++];
        if (--n1 === 1) return copyB();
      } while (w1 >= MIN_GALLOP || w2 >= MIN_GALLOP);
      g++;
      S.minGallop = g;
    }
  }
  function mergeHi(S, base1, n1, base2, n2) {
    const a = S.a,
      cmp = S.cmp,
      tmp = a.slice(base2, base2 + n2),
      J = S.javaArgs;
    let c1 = base1 + n1 - 1,
      c2 = n2 - 1,
      d = base2 + n2 - 1,
      g = S.minGallop;
    const rest2 = () => {
        while (n2-- > 0) a[d--] = tmp[c2--];
      },
      copyA = () => {
        while (n1-- > 0) a[d--] = a[c1--];
        a[d] = tmp[c2];
      };
    a[d--] = a[c1--];
    if (--n1 === 0) return rest2();
    if (n2 === 1) return copyA();
    for (;;) {
      let w1 = 0,
        w2 = 0;
      for (;;) {
        if (cmp(tmp[c2], a[c1]) < 0) {
          a[d--] = a[c1--];
          w1++;
          w2 = 0;
          if (--n1 === 0) return rest2();
          if (w1 >= g) break;
        } else {
          a[d--] = tmp[c2--];
          w2++;
          w1 = 0;
          if (--n2 === 1) return copyA();
          if (w2 >= g) break;
        }
      }
      g++;
      do {
        if (g > 1) g--;
        S.minGallop = g;
        w1 = n1 - T.gallopRight(tmp[c2], a, base1, n1, n1 - 1, cmp);
        if (w1) {
          for (let i = 0; i < w1; i++) a[d--] = a[c1--];
          n1 -= w1;
          if (n1 === 0) return rest2();
        }
        a[d--] = tmp[c2--];
        if (--n2 === 1) return copyA();
        w2 = n2 - T.gallopLeft(a[c1], tmp, 0, n2, n2 - 1, cmp, J);
        if (w2) {
          for (let i = 0; i < w2; i++) a[d--] = tmp[c2--];
          n2 -= w2;
          if (n2 === 1) return copyA();
          if (n2 === 0) return;
        }
        a[d--] = a[c1--];
        if (--n1 === 0) return rest2();
      } while (w1 >= MIN_GALLOP || w2 >= MIN_GALLOP);
      g++;
      S.minGallop = g;
    }
  }
  /* merge a[lo..mid) and a[mid..hi) as list.sort does: skip what is in place at both ends, then merge into the gap of
   * the shorter run */
  T.mergeGallop = function (S, lo, mid, hi) {
    const a = S.a,
      k = T.gallopRight(a[mid], a, lo, mid - lo, 0, S.cmp),
      b1 = lo + k,
      n1 = mid - b1;
    if (n1 === 0) return;
    const n2 = T.gallopLeft(a[mid - 1], a, mid, hi - mid, hi - mid - 1, S.cmp, S.javaArgs);
    if (n2 === 0) return;
    if (n1 <= n2) mergeLo(S, b1, n1, mid, n2);
    else mergeHi(S, b1, n1, mid, n2);
  };
  /* take the smaller of the two first elements, the left one if they are equal */
  T.mergeLinear = function (S, lo, mid, hi) {
    const a = S.a,
      cmp = S.cmp,
      b = a.slice(lo, hi),
      m = mid - lo,
      e = hi - lo;
    let i = 0,
      j = m,
      k = lo;
    while (i < m && j < e) a[k++] = cmp(b[j], b[i]) < 0 ? b[j++] : b[i++];
    while (i < m) a[k++] = b[i++];
    while (j < e) a[k++] = b[j++];
  };
  /* WebKit since 2026: galloping, but always from the left, and until one of the runs is used up */
  T.mergeWebKit = function (S, lo, mid, hi) {
    const a = S.a,
      cmp = S.cmp,
      src = a.slice(lo, hi);
    let l = 0,
      r = mid - lo,
      d = lo;
    const lEnd = mid - lo;
    let rEnd = hi - lo;
    l = T.gallopRight(src[r], src, 0, lEnd, 0, cmp);
    d += l;
    if (l === lEnd) return;
    rEnd = r + T.gallopLeft(src[lEnd - 1], src, r, rEnd - r, rEnd - r - 1, cmp);
    if (rEnd === r) return;
    const finish = () => {
        while (l < lEnd) a[d++] = src[l++];
        while (r < rEnd) a[d++] = src[r++];
      },
      over = () => l >= lEnd || r >= rEnd;
    let w1, w2;
    for (;;) {
      w1 = w2 = 0;
      while (w1 < S.minGallop && w2 < S.minGallop) {
        if (over()) return finish();
        if (cmp(src[r], src[l]) < 0) {
          a[d++] = src[r++];
          w2++;
          w1 = 0;
        } else {
          a[d++] = src[l++];
          w1++;
          w2 = 0;
        }
      }
      S.minGallop++;
      do {
        if (S.minGallop > 1) S.minGallop--;
        if (over()) return finish();
        w1 = T.gallopRight(src[r], src, l, lEnd - l, 0, cmp);
        for (let i = 0; i < w1; i++) a[d++] = src[l++];
        a[d++] = src[r++];
        if (over()) return finish();
        w2 = T.gallopLeft(src[l], src, r, rEnd - r, 0, cmp);
        for (let i = 0; i < w2; i++) a[d++] = src[r++];
        a[d++] = src[l++];
        if (over()) return finish();
      } while (w1 >= MIN_GALLOP || w2 >= MIN_GALLOP);
      S.minGallop++;
    }
  };

  /* ---------- the run stack */
  T.PowersortStack = function (S, n, merge, force) {
    const st = [],
      join = (i) => {
        const l = st[i],
          r = st[i + 1];
        merge(S, l.lo, r.lo, r.hi);
        l.hi = r.hi;
        l.power = r.power;
        st.splice(i + 1, 1);
      };
    return {
      found(lo, hi) {
        if (st.length) {
          const t = st[st.length - 1],
            p = SD.policies.power(t.lo, t.hi - t.lo, hi - lo, n);
          while (st.length > 1 && st[st.length - 2].power > p) join(st.length - 2);
          st[st.length - 1].power = p;
        }
        st.push({ lo: lo, hi: hi, power: 0 });
      },
      finish() {
        while (st.length > 1) {
          let i = st.length - 2;
          if (force && i > 0 && st[i - 1].hi - st[i - 1].lo < st[i + 1].hi - st[i + 1].lo) i--;
          join(i);
        }
      }
    };
  };
  T.TimsortStack = function (S, n, merge, rules) {
    const st = [],
      len = (i) => st[i].hi - st[i].lo,
      join = (i) => {
        const l = st[i],
          r = st[i + 1];
        merge(S, l.lo, r.lo, r.hi);
        l.hi = r.hi;
        st.splice(i + 1, 1);
      };
    return {
      found(lo, hi) {
        st.push({ lo: lo, hi: hi });
        while (st.length > 1) {
          const i = st.length - 2;
          if (
            (i > 0 && len(i - 1) <= len(i) + len(i + 1)) ||
            (rules === 4 && i > 1 && len(i - 2) <= len(i - 1) + len(i))
          )
            join(len(i - 1) < len(i + 1) ? i - 1 : i);
          else if (len(i) <= len(i + 1)) join(i);
          else break;
        }
      },
      finish() {
        while (st.length > 1) {
          let i = st.length - 2;
          if (i > 0 && len(i - 1) < len(i + 1)) i--;
          join(i);
        }
      }
    };
  };

  /* list.sort() and its relatives.
   * o: { minrun, count, policy: 'power' | 'tim3' | 'tim4', merge, javaArgs, tiny: up to this length only binary
   * insertion } */
  T.listsort = function (o) {
    return function (a, cmp) {
      const n = a.length;
      if (n < 2) return;
      if (o.tiny && n <= o.tiny) return void T.binaryInsertion(a, 0, n, 0, cmp);
      const S = { a: a, cmp: cmp, minGallop: MIN_GALLOP, javaArgs: o.javaArgs },
        merge = o.merge || T.mergeGallop,
        need = T.minrun[o.minrun](n),
        count = o.count || T.countRun;
      const st =
        o.policy === 'power'
          ? T.PowersortStack(S, n, merge, true)
          : T.TimsortStack(S, n, merge, o.policy === 'tim4' ? 4 : 3);
      for (let lo = 0; lo < n;) {
        let len = count(a, lo, n, cmp);
        const least = need();
        if (len < least) {
          const f = Math.min(least, n - lo);
          T.binaryInsertion(a, lo, lo + f, lo + len, cmp);
          len = f;
        }
        st.found(lo, lo + len);
        lo += len;
      }
      st.finish();
    };
  };
  /* WebKit's arrayStableSort. o: { count, merge } */
  T.webkit = function (o) {
    return function (a, cmp) {
      const n = a.length;
      if (n < 2) return;
      if (n < 8) return void T.binaryInsertion(a, 0, n, 0, cmp);
      const S = { a: a, cmp: cmp, minGallop: MIN_GALLOP },
        st = T.PowersortStack(S, n, o.merge, false);
      for (let lo = 0; lo < n;) {
        let hi = lo + o.count(a, lo, n, cmp);
        if (hi - lo <= 8) {
          const f = Math.min(64, n - lo);
          T.binaryInsertion(a, lo, lo + f, hi, cmp);
          hi = lo + f;
        }
        while (hi < n && !(cmp(a[hi], a[hi - 1]) < 0)) hi++;
        st.found(lo, hi);
        lo = hi;
      }
      st.finish();
    };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
