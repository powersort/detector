/* The sorts of further languages and C libraries. Ports with the questions of the originals, in their order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    T = SD.tim,
    M = SD.merge,
    H = SD.heap,
    Q = SD.quick,
    W = SD.power,
    swap = H.swap;
  const X = (SD.lang = {});
  const lg = (n) => 31 - Math.clz32(n);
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

  /* ---------- D, std.algorithm.sorting */
  X.dStable = function (a, cmp) {
    // TimSortImpl
    const n = a.length;
    if (n < 2) return;
    if (n <= 128) return void T.binaryInsertion(a, 0, n, 1, cmp);
    let g = 7;
    const lt = (x, y) => cmp(x, y) < 0;
    const forward = (ask) => (at, len) => {
      let lo = 0,
        gap = 1,
        up = len;
      while (lo + gap < up) {
        if (ask(at(lo + gap))) {
          lo += gap;
          gap *= 2;
        } else {
          up = lo + gap;
          break;
        }
      }
      while (lo !== up) {
        const c = lo + ((up - lo) >> 1);
        if (ask(at(c))) lo = c + 1;
        else up = c;
      }
      return lo;
    };
    const backward = (ask) => (at, len) => {
      let lo = 0,
        gap = 1,
        up = len;
      while (gap <= up) {
        if (ask(at(up - gap))) {
          up -= gap;
          gap *= 2;
        } else {
          lo = up - gap;
          break;
        }
      }
      while (up !== lo) {
        const c = lo + ((up - lo) >> 1);
        if (ask(at(c))) up = c;
        else lo = c + 1;
      }
      return lo;
    };
    const fLower = (v) => forward((x) => lt(x, v)),
      fUpper = (v) => forward((x) => !lt(v, x)),
      rLower = (v) => backward((x) => !lt(x, v)),
      rUpper = (v) => backward((x) => lt(v, x));
    const mergeLo = (b, len, mid) => {
      const t = a.slice(b, b + mid),
        le = t.length - 1;
      a[b] = a[b + mid];
      let i = 1,
        l = 0,
        r = mid + 1,
        cl,
        cr;
      if (l < le && r < len)
        outer: for (;;) {
          cl = cr = 0;
          while ((cl | cr) < g) {
            if (!lt(a[b + r], t[l])) {
              a[b + i++] = t[l++];
              if (l >= le) break outer;
              cl++;
              cr = 0;
            } else {
              a[b + i++] = a[b + r++];
              if (r >= len) break outer;
              cl = 0;
              cr++;
            }
          }
          do {
            cl = fUpper(a[b + r])((k) => t[l + k], t.length - l);
            for (let j = 0; j < cl; j++) a[b + i++] = t[l++];
            if (l >= t.length) break outer;
            cr = fLower(t[l])((k) => a[b + r + k], len - r);
            for (let j = 0; j < cr; j++) a[b + i++] = a[b + r++];
            if (r >= len) {
              while (l < t.length) a[b + i++] = t[l++];
              break outer;
            }
            if (g > 0) g--;
          } while (cl >= 7 || cr >= 7);
          g += 2;
        }
      while (r < len) a[b + i++] = a[b + r++];
      while (l < t.length) a[b + i++] = t[l++];
      g = g > 0 ? g : 1;
    };
    const mergeHi = (b, len, mid) => {
      const t = a.slice(b + mid, b + len);
      a[b + len - 1] = a[b + mid - 1];
      let i = len - 2,
        l = mid - 2,
        r = t.length - 1,
        cl,
        cr;
      const rest = () => {
        for (; r >= 0; r--) a[b + i--] = t[r];
      };
      outer: for (;;) {
        cl = cr = 0;
        while ((cl | cr) < g) {
          if (!lt(t[r], a[b + l])) {
            a[b + i--] = t[r];
            if (r === 1) {
              for (; l >= 0; l--) a[b + i--] = a[b + l];
              a[b + i] = t[0];
              break outer;
            }
            r--;
            cl = 0;
            cr++;
          } else {
            a[b + i--] = a[b + l];
            if (l === 0) {
              rest();
              break outer;
            }
            l--;
            cl++;
            cr = 0;
          }
        }
        do {
          cr = r - rLower(a[b + l])((k) => t[k], r);
          for (let j = 0; j < cr; j++) {
            a[b + i--] = t[r];
            if (r === 0) break outer;
            r--;
          }
          cl = l - rUpper(t[r])((k) => a[b + k], l);
          for (let j = 0; j < cl; j++) {
            a[b + i--] = a[b + l];
            if (l === 0) {
              rest();
              break outer;
            }
            l--;
          }
          if (g > 0) g--;
        } while (cl >= 7 || cr >= 7);
        g += 2;
      }
      g = g > 0 ? g : 1;
    };
    const merge = (b, mid, end) => {
      const f = fUpper(a[mid])((k) => a[b + k], mid - b),
        l = rLower(a[mid - 1])((k) => a[mid + k], end - mid),
        from = b + f,
        len = mid + l - from,
        m = mid - from;
      if (m === 0 || m === len) return;
      if (m <= len >> 1) mergeLo(from, len, m);
      else mergeHi(from, len, m);
    };
    const st = [],
      join = (i) => {
        const l = st[i],
          r = st[i + 1];
        merge(l.lo, r.lo, r.lo + r.len);
        l.len += r.len;
        st.splice(i + 1, 1);
      },
      L = (k) => st[st.length - k].len,
      need = (n >> (lg(n) - 5)) + 1; // always + 1, as in the original
    for (let lo = 0; lo < n;) {
      let len = T.countRun(a, lo, n, cmp);
      if (len < need) {
        const f = Math.min(need, n - lo);
        T.binaryInsertion(a, lo, lo + f, lo + len, cmp);
        len = f;
      }
      st.push({ lo: lo, len: len });
      lo += len;
      while (st.length > 1) {
        const h = st.length;
        if ((h > 2 && L(3) <= L(2) + L(1)) || (h > 3 && L(4) <= L(2) + L(3))) join(L(3) < L(1) ? h - 3 : h - 2);
        else if (L(2) > L(1)) break;
        else join(h - 2);
      }
    }
    while (st.length > 1) join(st.length > 2 && L(3) <= L(1) ? st.length - 3 : st.length - 2);
  };
  /* cut: max(32, 1024 / size of an element) */
  X.d = (cut) =>
    function (a, cmp) {
      // quickSortImpl
      const lt = (i, j) => cmp(a[i], a[j]) < 0,
        order = (i, j) => {
          if (lt(j, i)) swap(a, i, j);
        };
      const heap = (lo, n) => {
        const down = (p, end) => {
          for (;;) {
            let c = 2 * (p + 1);
            if (c >= end) {
              if (c === end && lt(lo + p, lo + --c)) swap(a, lo + p, lo + c);
              return;
            }
            if (lt(lo + c, lo + c - 1)) c--;
            if (!lt(lo + p, lo + c)) return;
            swap(a, lo + p, lo + c);
            p = c;
          }
        };
        const percolate = (end) => {
          let p = 0;
          for (;;) {
            let c = 2 * (p + 1);
            if (c >= end) {
              if (c === end) {
                c--;
                swap(a, lo + p, lo + c);
                p = c;
              }
              break;
            }
            if (lt(lo + c, lo + c - 1)) c--;
            swap(a, lo + p, lo + c);
            p = c;
          }
          for (let c = p; c > 0; c = p) {
            p = (c - 1) >> 1;
            if (!lt(lo + p, lo + c)) break;
            swap(a, lo + p, lo + c);
          }
        };
        for (let i = n >> 1; i-- > 0;) down(i, n);
        for (let i = n - 1; i > 0; i--) {
          swap(a, lo, lo + i);
          percolate(i);
        }
      };
      const three = (x, y, z) => {
        if (lt(z, x)) {
          if (lt(x, y)) {
            swap(a, x, y);
            swap(a, x, z);
          } else {
            swap(a, x, z);
            order(x, y);
          }
        } else if (lt(y, x)) swap(a, x, y);
        else order(y, z);
      };
      const five = (p, q, r, s, t) => {
        order(p, r);
        order(q, s);
        if (lt(s, r)) {
          swap(a, r, s);
          swap(a, p, q);
        }
        order(q, t);
        if (lt(t, r)) {
          swap(a, r, t);
          order(p, r);
        } else order(q, r);
      };
      const short = (lo, n) => {
        if (n < 2) return;
        if (n === 2) return order(lo, lo + 1);
        if (n === 3) return three(lo, lo + 1, lo + 2);
        if (n === 4) {
          order(lo, lo + 1);
          order(lo + 2, lo + 3);
          order(lo, lo + 2);
          order(lo + 1, lo + 3);
          return order(lo + 1, lo + 2);
        }
        const s = lo + n - 5;
        order(s, s + 1);
        order(s + 2, s + 3);
        if (lt(s + 3, s + 1)) {
          swap(a, s, s + 2);
          swap(a, s + 1, s + 3);
        }
        if (lt(s + 4, s + 1)) {
          swap(a, s + 3, s + 4);
          swap(a, s + 1, s + 3);
          order(s, s + 1);
        } else order(s + 3, s + 4);
        if (lt(s + 2, s + 1)) {
          swap(a, s + 1, s + 2);
          order(s, s + 1);
        } else order(s + 2, s + 3);
        for (let i = s - 1; i >= lo; i--) {
          const t = a[i];
          let j = i + 1;
          while (j < lo + n && cmp(a[j], t) < 0) {
            a[j - 1] = a[j];
            j++;
          }
          a[j - 1] = t;
        }
      };
      (function quick(lo, n, depth) {
        while (n > cut) {
          if (depth === 0) return heap(lo, n);
          depth = Math.floor((depth * 2) / 3);
          const mid = n >> 1,
            q = n >> 2;
          if (n < 512) {
            if (n >= 32) three(lo, lo + mid, lo + n - 1);
          } else five(lo, lo + mid - q, lo + mid, lo + mid + q, lo + n - 1);
          const p = a[lo + mid];
          swap(a, lo + mid, lo + n - 1);
          let l = lo - 1,
            g = lo + n - 1;
          outer: for (;;) {
            while (cmp(a[++l], p) < 0);
            for (;;) {
              if (g === l) break outer;
              if (!(cmp(p, a[--g]) < 0)) break;
            }
            if (l === g) break;
            swap(a, l, g);
          }
          swap(a, lo + n - 1, l);
          const nl = l - lo,
            nr = lo + n - l - 1;
          if (nr > nl) {
            quick(lo, nl, depth);
            lo = l + 1;
            n = nr;
          } else {
            quick(l + 1, nr, depth);
            n = nl;
          }
        }
        short(lo, n);
      })(0, a.length, a.length);
    };

  /* ---------- Erlang, lists:sort/2: finds runs that are open at both ends, two at a time, and merges them back and
   * forth. Asks x <= y */
  X.erlang = function (a, cmp) {
    const le = (x, y) => cmp(x, y) <= 0,
      n = a.length;
    if (n < 2) return;
    const up = le(a[0], a[1]),
      ok = up ? le : (x, y) => !le(x, y);
    let y = a[1],
      x = a[0],
      r = [],
      rs = [],
      s = null; // a run: r reversed, then x, y
    const close = () => {
      rs.push(r.concat([x, y]));
      r = [];
    };
    for (let i = 2; i < n; i++) {
      const z = a[i];
      if (ok(y, z)) {
        r.push(x);
        x = y;
        y = z;
      } else if (ok(x, z)) {
        r.push(x);
        x = z;
      } else if (s === null) {
        if (!r.length) r.push(z);
        else s = z;
      } else {
        const t = s;
        s = null;
        close();
        if (ok(t, z)) {
          x = t;
          y = z;
        } else {
          x = z;
          y = t;
        }
      }
    }
    /* runs as lists: here each is written from its first to its last taken element, so its list is the reverse of it */
    close();
    if (s !== null) rs.push([s]);
    let L = rs.reverse().map((q) => q.reverse()),
      rev = up;
    const fwd = (l, r2) => {
      const m = [];
      let i = 0,
        j = 0;
      while (i < l.length && j < r2.length)
        if (le(l[i], r2[j])) m.push(l[i++]);
        else m.push(r2[j++]);
      while (i < l.length) m.push(l[i++]);
      while (j < r2.length) m.push(r2[j++]);
      return m.reverse();
    };
    const bwd = (l, r2) => {
      const m = [];
      let i = 0,
        j = 0;
      while (i < l.length && j < r2.length)
        if (le(l[i], r2[j])) m.push(r2[j++]);
        else m.push(l[i++]);
      while (i < l.length) m.push(l[i++]);
      while (j < r2.length) m.push(r2[j++]);
      return m.reverse();
    };
    for (;;) {
      const acc = [];
      if (!rev && L.length === 1) return L[0];
      let i = 0;
      for (; i + 1 < L.length; i += 2) {
        const first = L[i],
          second = L[i + 1];
        acc.unshift(
          rev ? (up ? bwd(second, first) : bwd(first, second)) : up ? fwd(first, second) : fwd(second, first)
        );
      }
      if (i < L.length) acc.unshift(L[i].slice().reverse());
      L = acc;
      rev = !rev;
    }
  };

  /* ---------- .NET: Enumerable.OrderBy sorts indices, and tells equal ones apart by where they stood */
  X.linq = (a, cmp) => Q.dotnet(a, (x, y) => cmp(x, y) || x - y);

  /* ---------- Crystal */
  X.crystal = function (a, cmp) {
    // sort: Slice.merge_sort!, after the Timsort of early Rust: from the right end
    const n = a.length,
      lt = (i, j) => cmp(a[i], a[j]) < 0;
    const head = (lo, hi) => {
      if (hi - lo >= 2 && lt(lo + 1, lo)) {
        const x = a[lo];
        a[lo] = a[lo + 1];
        let i = lo + 2;
        while (i < hi && cmp(a[i], x) < 0) {
          a[i - 1] = a[i];
          i++;
        }
        a[i - 1] = x;
      }
    };
    if (n <= 10) {
      if (n >= 2) for (let i = n - 1; i >= 0; i--) head(i, n);
      return;
    }
    const st = [],
      len = (k) => st[k].hi - st[k].lo;
    let last = n;
    while (last > 0) {
      let s = last - 1;
      if (s > 0) {
        s--;
        if (lt(s + 1, s)) {
          while (s > 0 && lt(s, s - 1)) s--;
          T.reverse(a, s, last);
        } else while (s > 0 && cmp(a[s], a[s - 1]) > 0) s--;
      }
      while (s > 0 && last - s < 10) {
        s--;
        head(s, last);
      }
      st.push({ lo: s, hi: last });
      last = s;
      for (;;) {
        const k = st.length;
        if (!(
          k >= 2 &&
          (st[k - 1].lo === 0 ||
            len(k - 2) <= len(k - 1) ||
            (k >= 3 && len(k - 3) <= len(k - 2) + len(k - 1)) ||
            (k >= 4 && len(k - 4) <= len(k - 3) + len(k - 2)))
        ))
          break;
        const r = k >= 3 && len(k - 3) < len(k - 1) ? k - 3 : k - 2,
          l = st[r + 1],
          q = st[r];
        if (l.hi - l.lo <= q.hi - q.lo) M.merge(a, l.lo, l.hi, q.hi, M.right(cmp));
        else M.mergeBack(a, l.lo, l.hi, q.hi, M.right(cmp));
        st.splice(r, 2, { lo: l.lo, hi: q.hi });
      }
    }
  };
  X.crystalUnstable = function (a, cmp) {
    // unstable_sort: Slice.intro_sort!
    const n = a.length;
    if (n < 2) return;
    const c = (i, j) => cmp(a[i], a[j]);
    const heapify = (lo, p, m) => {
      const v = a[lo + p];
      let k = p;
      while (k < (m - 1) >> 1) {
        k = 2 * (k + 1);
        if (c(lo + k, lo + k - 1) < 0) k--;
        if (!(cmp(v, a[lo + k]) <= 0)) break;
        a[lo + p] = a[lo + k];
        p = k;
      }
      if (!(m & 1) && k === (m >> 1) - 1) {
        k = 2 * k + 1;
        if (cmp(v, a[lo + k]) < 0) {
          a[lo + p] = a[lo + k];
          p = k;
        }
      }
      a[lo + p] = v;
    };
    const heap = (lo, m) => {
      for (let p = m >> 1; p >= 0; p--) if (p < m) heapify(lo, p, m);
      while (m > 1) {
        m--;
        swap(a, lo, lo + m);
        heapify(lo, 0, m);
      }
    };
    (function quick(lo, m, d) {
      while (m > 16) {
        if (d === 0) return heap(lo, m);
        d--;
        const p = lo,
          q = lo + (m >> 1),
          r = lo + m - 1,
          rot = (x, y, z) => {
            const t = [a[x], a[y], a[z]];
            a[p] = t[0];
            a[q] = t[1];
            a[r] = t[2];
          };
        if (c(p, q) <= 0) {
          if (c(q, r) <= 0);
          else if (c(p, r) <= 0) rot(p, r, q);
          else rot(r, p, q);
        } else if (c(p, r) <= 0) rot(q, p, r);
        else if (c(q, r) <= 0) rot(q, r, p);
        else rot(r, q, p);
        const v = a[q];
        let l = lo + 1,
          h = lo + m - 1;
        for (;;) {
          while (l < lo + m && cmp(a[l], v) < 0) l++;
          h--;
          while (h >= lo && cmp(v, a[h]) < 0) h--;
          if (!(l < h)) break;
          swap(a, l, h);
          l++;
        }
        quick(l, m - (l - lo), d);
        m = l - lo;
      }
    })(0, n, 2 * lg(n));
    linear(a, 0, n, 1, cmp);
  };

  /* ---------- Swift 5: Timsort's rules, linear insertion, no galloping, and from the top down at the end */
  X.swift = function (a, cmp) {
    const n = a.length;
    if (n < 64) return void linear(a, 0, n, 1, cmp);
    const need = T.minrun.cpython(n)(),
      o = { a: a, cmp: cmp },
      S = W.stack('timsort4', n, (l, m, h) =>
        m - l < h - m ? T.mergeLinear(o, l, m, h) : M.mergeBack(a, l, m, h, M.right(cmp))
      );
    for (let lo = 0; lo < n;) {
      let len = T.countRun(a, lo, n, cmp);
      if (lo + len < n && len < need) {
        const f = Math.min(need, n - lo);
        linear(a, lo, lo + f, lo + len, cmp);
        len = f;
      }
      S.found(lo, lo + len);
      lo += len;
    }
    S.finish();
  };

  /* ---------- Zig: std.sort.pdq (std.mem.sortUnstable) and std.sort.heap */
  X.zigHeap = function (a, lo, hi, cmp) {
    const lt = (i, j) => cmp(a[i], a[j]) < 0,
      down = (t, b) => {
        let c = t;
        for (;;) {
          let k = 2 * (c - lo) + lo + 1;
          if (k >= b) return;
          if (k + 1 < b && lt(k, k + 1)) k++;
          if (lt(k, c)) return;
          swap(a, k, c);
          c = k;
        }
      };
    for (let i = lo + ((hi - lo) >> 1); i > lo;) down(--i, hi);
    for (let i = hi; i > lo;) {
      i--;
      swap(a, lo, i);
      down(lo, i);
    }
  };
  X.zig = function (a, cmp) {
    const n = a.length,
      lt = (i, j) => cmp(a[i], a[j]) < 0,
      st = [];
    let R = { a: 0, b: n, limit: n > 1 ? lg(n) : 0, left: true, bal: true, part: true };
    const breakUp = (lo, len) => {
      if (len < 8) return;
      let r = BigInt(len);
      const M64 = 0xffffffffffffffffn;
      let m = 1;
      while (m < len) m *= 2;
      const i0 = lo + (len >> 2) * 2 - 1;
      for (let i = i0; i <= i0 + 2; i++) {
        r ^= (r << 13n) & M64;
        r ^= r >> 7n;
        r ^= (r << 17n) & M64;
        let o = Number(r & BigInt(m - 1));
        if (o >= len) o -= len;
        swap(a, i, lo + o);
      }
    };
    const partition = (lo, hi, piv) => {
      swap(a, lo, piv);
      let i = lo + 1,
        j = hi - 1;
      while (i <= j && lt(i, lo)) i++;
      while (i <= j && !lt(j, lo)) j--;
      if (i > j) {
        swap(a, j, lo);
        return [j, true];
      }
      swap(a, i, j);
      i++;
      j--;
      let L = [],
        Q2 = [],
        bl = i,
        br = j;
      while (i <= j) {
        const u = j + 1 - i,
          ls = L.length ? 0 : Math.min(64, Q2.length ? u : u >> 1),
          rs = Q2.length ? 0 : Math.min(64, u - ls);
        for (let k = 0; k < ls; k++) if (!lt(i + k, lo)) L.push(k);
        i += ls;
        for (let k = 0; k < rs; k++) if (lt(j - k, lo)) Q2.push(k);
        j -= rs;
        const m = Math.min(L.length, Q2.length);
        for (let k = 0; k < m; k++) swap(a, bl + L[k], br - Q2[k]);
        L = L.slice(m);
        Q2 = Q2.slice(m);
        if (!L.length) bl = i;
        if (!Q2.length) br = j;
      }
      if (L.length) {
        while (L.length) {
          swap(a, bl + L.pop(), j);
          j--;
        }
        i = j + 1;
      }
      if (Q2.length) {
        while (Q2.length) {
          swap(a, br - Q2.pop(), i);
          i++;
        }
        j = i - 1;
      }
      swap(a, j, lo);
      return [j, false];
    };
    const partial = (lo, hi) => {
      let i = lo + 1;
      for (let s = 0; s < 5; s++) {
        while (i < hi && !lt(i, i - 1)) i++;
        if (i === hi) return true;
        if (hi - lo < 50) return false;
        swap(a, i, i - 1);
        if (i - lo >= 2)
          for (let j = i - 1; j > lo; j--) {
            if (!lt(j, j - 1)) break;
            swap(a, j, j - 1);
          }
        if (hi - i >= 2)
          for (let j = i + 1; j < hi; j++) {
            if (!lt(j, j - 1)) break;
            swap(a, j, j - 1);
          }
      }
      return false;
    };
    for (;;) {
      for (;;) {
        const lo = R.a,
          hi = R.b,
          len = hi - lo;
        if (len <= 24) {
          for (let i = lo + 1; i < hi; i++) for (let j = i; (!R.left || j > lo) && lt(j, j - 1); j--) swap(a, j, j - 1);
          break;
        }
        if (R.limit === 0) {
          X.zigHeap(a, lo, hi, cmp);
          break;
        }
        if (!R.bal) {
          breakUp(lo, len);
          R.limit--;
        }
        let swaps = 0;
        const s2 = (x, y) => {
            if (lt(y, x)) {
              swaps++;
              swap(a, x, y);
            }
          },
          s3 = (x, y, z) => {
            s2(x, y);
            s2(y, z);
            s2(x, y);
          },
          q = len >> 2,
          i = lo + q,
          j = lo + 2 * q,
          k = lo + 3 * q;
        if (len >= 8) {
          if (len >= 50) {
            s3(i - 1, i, i + 1);
            s3(j - 1, j, j + 1);
            s3(k - 1, k, k + 1);
          }
          s3(i, j, k);
        }
        let piv = j,
          up = swaps === 0;
        if (swaps === 12) {
          T.reverse(a, lo, hi);
          piv = hi - 1 - (piv - lo);
          up = true;
        }
        if (R.bal && R.part && up && partial(lo, hi)) break;
        if (lo > 0 && !lt(lo - 1, piv)) {
          swap(a, lo, piv);
          let x = lo + 1,
            y = hi - 1;
          for (;;) {
            while (x <= y && !lt(lo, x)) x++;
            while (x <= y && lt(lo, y)) y--;
            if (x > y) break;
            swap(a, x, y);
            x++;
            y--;
          }
          R.a = x;
          continue;
        }
        const [mid, was] = partition(lo, hi, piv),
          l = mid - lo,
          r = hi - mid - 1,
          small = l < r,
          bal = Math.min(l, r) >= len >> 3,
          left = R.left,
          limit = R.limit;
        st.push({
          a: small ? mid + 1 : lo,
          b: small ? hi : mid,
          limit: limit,
          left: small ? false : left,
          bal: bal,
          part: was
        });
        R = {
          a: small ? lo : mid + 1,
          b: small ? mid : hi,
          limit: limit,
          left: small ? left : false,
          bal: true,
          part: was
        };
      }
      if (!st.length) return;
      R = st.pop();
    }
  };

  /* Zig: std.sort.block (std.mem.sort), after Mike McFadden's WikiSort: a stable merge sort in place, with a cache of
   * 512 elements */
  const NETS = {
    4: '01 23 02 13 12',
    5: '01 34 24 23 14 03 02 13 12',
    6: '12 45 02 35 01 34 25 03 14 24 13 23',
    7: '12 34 56 02 35 46 01 45 26 04 15 03 25 13 24 23',
    8: '01 23 45 67 02 13 46 57 12 56 04 37 15 26 14 36 24 35 34'
  };
  X.zigBlock = function (a, cmp) {
    const C = 512,
      n = a.length,
      lt = (x, y) => cmp(x, y) < 0,
      len = (r) => r.e - r.s,
      R = (s, e) => ({ s: s, e: e });
    let cache = [];
    if (n < 4) {
      const o = (i) => lt(a[i + 1], a[i]) && (swap(a, i, i + 1), true);
      if (n === 3) {
        o(0);
        if (o(1)) o(0);
      } else if (n === 2) o(0);
      return;
    }
    const rotate = (s, e, k) => {
        const t = a.slice(s + k, e).concat(a.slice(s, s + k));
        for (let i = 0; i < t.length; i++) a[s + i] = t[i];
      },
      blockSwap = (i, j, m) => {
        for (let k = 0; k < m; k++) swap(a, i + k, j + k);
      };
    const first = (v, s, e) => {
        if (s >= e) return e;
        let c = s,
          m = e - s;
        while (m > 0) {
          const o = m & 1;
          m >>= 1;
          if (lt(a[c + m], v)) c += m + o;
        }
        return c;
      },
      last = (v, s, e) => {
        if (s >= e) return e;
        let c = s,
          m = e - s;
        while (m > 0) {
          const o = m & 1;
          m >>= 1;
          if (!lt(v, a[c + m])) c += m + o;
        }
        return c;
      };
    const forward = (bin, on) => (v, s, e, u) => {
      if (s === e) return s;
      const k = Math.max(Math.floor((e - s) / u), 1);
      let i = s + k;
      while (on(v, a[i - 1])) {
        if (i >= e - k) return bin(v, i, e);
        i += k;
      }
      return bin(v, i - k, i);
    };
    const backward = (bin, on) => (v, s, e, u) => {
      if (s === e) return s;
      const k = Math.max(Math.floor((e - s) / u), 1);
      let i = e - k;
      while (i > s && on(v, a[i - 1])) {
        if (i < s + k) return bin(v, s, i);
        i -= k;
      }
      return bin(v, i, i + k);
    };
    const firstForward = forward(first, (v, x) => lt(x, v)),
      firstBackward = backward(first, (v, x) => !lt(x, v)),
      lastForward = forward(last, (v, x) => !lt(v, x)),
      lastBackward = backward(last, (v, x) => lt(v, x));
    const into = (f, A, B, t, at) => {
      let i = A.s,
        j = B.s,
        k = at;
      for (;;)
        if (!lt(f[j], f[i])) {
          t[k++] = f[i++];
          if (i === A.e) {
            while (j < B.e) t[k++] = f[j++];
            return;
          }
        } else {
          t[k++] = f[j++];
          if (j === B.e) {
            while (i < A.e) t[k++] = f[i++];
            return;
          }
        }
    };
    const external = (A, B) => {
      const m = len(A);
      let i = 0,
        j = B.s,
        k = A.s;
      if (len(B) > 0 && m > 0)
        for (;;)
          if (!lt(a[j], cache[i])) {
            a[k++] = cache[i++];
            if (i === m) break;
          } else {
            a[k++] = a[j++];
            if (j === B.e) break;
          }
      while (i < m) a[k++] = cache[i++];
    };
    const internal = (A, B, buf) => {
      let i = 0,
        j = 0,
        k = 0;
      if (len(B) > 0 && len(A) > 0)
        for (;;)
          if (!lt(a[B.s + j], a[buf.s + i])) {
            swap(a, A.s + k, buf.s + i);
            i++;
            k++;
            if (i >= len(A)) break;
          } else {
            swap(a, A.s + k, B.s + j);
            j++;
            k++;
            if (j >= len(B)) break;
          }
      blockSwap(buf.s + i, A.s + k, len(A) - i);
    };
    const inPlace = (A, B) => {
      if (!len(A) || !len(B)) return;
      for (;;) {
        const m = first(a[A.s], B.s, B.e),
          k = m - A.e;
        rotate(A.s, m, len(A));
        if (B.e === m) return;
        B = R(m, B.e);
        A = R(A.s + k, B.s);
        A.s = last(a[A.s], A.s, A.e);
        if (!len(A)) return;
      }
    };
    let p2 = 1;
    while (2 * p2 <= n) p2 *= 2;
    const den = p2 >> 2;
    let step = Math.floor(n / den),
      nstep = n % den,
      dec = 0,
      num = 0;
    const begin = () => {
        dec = num = 0;
      },
      next = () => {
        const s = dec;
        dec += step;
        num += nstep;
        if (num >= den) {
          num -= den;
          dec++;
        }
        return R(s, dec);
      },
      level = () => {
        step += step;
        nstep += nstep;
        if (nstep >= den) {
          nstep -= den;
          step++;
        }
        return step < n;
      };
    while (dec < n) {
      const r = next(),
        o = [0, 1, 2, 3, 4, 5, 6, 7];
      for (const p of NETS[len(r)].split(' ')) {
        const x = +p[0],
          y = +p[1];
        if (lt(a[r.s + y], a[r.s + x]) || (o[x] > o[y] && !lt(a[r.s + x], a[r.s + y]))) {
          swap(a, r.s + x, r.s + y);
          swap(o, x, y);
        }
      }
    }
    if (n < 8) return;
    for (;;) {
      if (step < C) {
        const four = (step + 1) * 4 <= C && step * 4 <= n;
        begin();
        while (dec < n) {
          if (!four) {
            const A = next(),
              B = next();
            if (lt(a[B.e - 1], a[A.s])) rotate(A.s, B.e, len(A));
            else if (lt(a[B.s], a[A.e - 1])) {
              cache = a.slice(A.s, A.e);
              external(A, B);
            }
            continue;
          }
          let A1 = next();
          const B1 = next();
          let A2 = next();
          const B2 = next(),
            c = [];
          const put = (at, r) => {
            for (let i = r.s; i < r.e; i++) c[at + i - r.s] = a[i];
          };
          if (lt(a[B1.e - 1], a[A1.s])) {
            put(len(B1), A1);
            put(0, B1);
          } else if (lt(a[B1.s], a[A1.e - 1])) into(a, A1, B1, c, 0);
          else {
            if (!lt(a[B2.s], a[A2.e - 1]) && !lt(a[A2.s], a[B1.e - 1])) continue;
            put(0, A1);
            put(len(A1), B1);
          }
          A1 = R(A1.s, B1.e);
          if (lt(a[B2.e - 1], a[A2.s])) {
            put(len(A1) + len(B2), A2);
            put(len(A1), B2);
          } else if (lt(a[B2.s], a[A2.e - 1])) into(a, A2, B2, c, len(A1));
          else {
            put(len(A1), A2);
            put(len(A1) + len(A2), B2);
          }
          A2 = R(A2.s, B2.e);
          const A3 = R(0, len(A1)),
            B3 = R(len(A1), len(A1) + len(A2)),
            back = (at, r) => {
              for (let i = r.s; i < r.e; i++) a[at + i - r.s] = c[i];
            };
          if (lt(c[B3.e - 1], c[A3.s])) {
            back(A1.s + len(A2), A3);
            back(A1.s, B3);
          } else if (lt(c[B3.s], c[A3.e - 1])) into(c, A3, B3, a, A1.s);
          else {
            back(A1.s, A3);
            back(A1.s + len(A1), B3);
          }
        }
        if (four) level();
      } else {
        let bs = Math.floor(Math.sqrt(step)),
          buf = Math.floor(step / bs) + 1,
          index = 0,
          lst,
          count,
          pi = 0;
        const pull = [0, 1].map(() => ({ from: 0, to: 0, count: 0, range: R(0, 0) }));
        let b1 = R(0, 0),
          b2 = R(0, 0),
          find = 2 * buf,
          apart = false;
        if (bs <= C) find = buf;
        else if (find > step) {
          find = buf;
          apart = true;
        }
        begin();
        while (dec < n) {
          const A = next(),
            B = next();
          const take = (to, left) => {
            // gives true if that is enough
            const at = (from, m) =>
                left ? R(A.s + from, A.s + from + m) : R(B.e - count + from, B.e - count + from + m),
              P = () => ({ range: R(A.s, B.e), count: count, from: index, to: to });
            if (count >= buf) {
              pull[pi] = P();
              pi = 1;
              if (count === 2 * buf) {
                b1 = at(0, buf);
                b2 = at(buf, count - buf);
                return true;
              }
              if (find === 2 * buf) {
                b1 = at(0, count);
                find = buf;
              } else if (bs <= C) {
                b1 = at(0, count);
                return true;
              } else if (apart) {
                b1 = at(0, count);
                apart = false;
              } else {
                if (!left && pull[0].range.s === A.s) pull[0].range.e -= pull[1].count;
                b2 = at(0, count);
                return true;
              }
            } else if (pi === 0 && count > len(b1)) {
              b1 = at(0, count);
              pull[pi] = P();
            }
            return false;
          };
          lst = A.s;
          for (count = 1; count < find; lst = index, count++) {
            index = lastForward(a[lst], lst + 1, A.e, find - count);
            if (index === A.e) break;
          }
          index = lst;
          if (take(A.s, true)) break;
          lst = B.e - 1;
          for (count = 1; count < find; lst = index - 1, count++) {
            index = firstBackward(a[lst], B.s, lst, find - count);
            if (index === B.s) break;
          }
          index = lst;
          if (take(B.e, false)) break;
        }
        for (const p of pull) {
          if (p.to < p.from) {
            index = p.from;
            for (count = 1; count < p.count; count++) {
              index = firstBackward(a[index - 1], p.to, p.from - (count - 1), p.count - count);
              const r = R(index + 1, p.from + 1);
              rotate(r.s, r.e, len(r) - count);
              p.from = index + count;
            }
          } else if (p.to > p.from) {
            index = p.from + 1;
            for (count = 1; count < p.count; count++) {
              index = lastForward(a[index], index, p.to, p.count - count);
              rotate(p.from, index - 1, count);
              p.from = index - 1 - count;
            }
          }
        }
        buf = len(b1);
        bs = Math.floor(step / buf) + 1;
        begin();
        outer: while (dec < n) {
          const A = next(),
            B = next(),
            start = A.s;
          for (const p of pull)
            if (start === p.range.s) {
              if (p.from > p.to) {
                A.s += p.count;
                if (!len(A)) continue outer;
              } else if (p.from < p.to) {
                B.e -= p.count;
                if (!len(B)) continue outer;
              }
            }
          if (lt(a[B.e - 1], a[A.s])) rotate(A.s, B.e, len(A));
          else if (lt(a[A.e], a[A.e - 1])) {
            const bA = R(A.s, A.e),
              fA = R(A.s, A.s + (len(bA) % bs));
            let iA = b1.s;
            for (index = fA.e; index < bA.e; iA++, index += bs) swap(a, iA, index);
            let lA = R(fA.s, fA.e),
              lB = R(0, 0);
            const bB = R(B.s, B.s + Math.min(bs, len(B)));
            bA.s += len(fA);
            iA = b1.s;
            const keep = () => {
                if (len(lA) <= C) cache = a.slice(lA.s, lA.e);
                else if (len(b2) > 0) blockSwap(lA.s, b2.s, len(lA));
              },
              merge = (e) => {
                const Z = R(lA.e, e);
                if (len(lA) <= C) external(lA, Z);
                else if (len(b2) > 0) internal(lA, Z, b2);
                else inPlace(lA, Z);
              };
            keep();
            if (len(bA) > 0)
              for (;;) {
                if ((len(lB) > 0 && !lt(a[lB.e - 1], a[iA])) || len(bB) === 0) {
                  const split = first(a[iA], lB.s, lB.e),
                    rest = lB.e - split;
                  let min = bA.s;
                  for (let f = min + bs; f < bA.e; f += bs) if (lt(a[f], a[min])) min = f;
                  blockSwap(bA.s, min, bs);
                  swap(a, bA.s, iA);
                  iA++;
                  merge(split);
                  if (len(b2) > 0 || bs <= C) {
                    if (bs <= C) cache = a.slice(bA.s, bA.s + bs);
                    else blockSwap(bA.s, b2.s, bs);
                    blockSwap(split, bA.s + bs - rest, rest);
                  } else rotate(split, bA.s + bs, bA.s - split);
                  lA = R(bA.s - rest, bA.s - rest + bs);
                  lB = R(lA.e, lA.e + rest);
                  bA.s += bs;
                  if (!len(bA)) break;
                } else if (len(bB) < bs) {
                  rotate(bA.s, bB.e, bB.s - bA.s);
                  lB = R(bA.s, bA.s + len(bB));
                  bA.s += len(bB);
                  bA.e += len(bB);
                  bB.e = bB.s;
                } else {
                  blockSwap(bA.s, bB.s, bs);
                  lB = R(bA.s, bA.s + bs);
                  bA.s += bs;
                  bA.e += bs;
                  bB.s += bs;
                  bB.e = bB.e > B.e - bs ? B.e : bB.e + bs;
                }
              }
            merge(B.e);
          }
        }
        for (let i = b2.s + 1; i < b2.e; i++) for (let j = i; j > b2.s && lt(a[j], a[j - 1]); j--) swap(a, j, j - 1);
        for (const p of pull) {
          let u = 2 * p.count;
          if (p.from > p.to) {
            const b = R(p.range.s, p.range.s + p.count);
            while (len(b) > 0) {
              index = firstForward(a[b.s], b.e, p.range.e, u);
              const k = index - b.e;
              rotate(b.s, index, len(b));
              b.s += k + 1;
              b.e += k;
              u -= 2;
            }
          } else if (p.from < p.to) {
            const b = R(p.range.e - p.count, p.range.e);
            while (len(b) > 0) {
              index = lastBackward(a[b.e - 1], p.range.s, b.s, u);
              const k = b.s - index;
              rotate(index, b.e, k);
              b.s -= k;
              b.e -= k + 1;
              u -= 2;
            }
          }
        }
      }
      if (!level()) return;
    }
  };

  /* ---------- Microsoft's C++ library (release mode) */
  X.msvc = function (a, cmp) {
    // std::sort
    const lt = (i, j) => cmp(a[i], a[j]) < 0,
      med = (x, y, z) => {
        if (lt(y, x)) swap(a, x, y);
        if (lt(z, y)) {
          swap(a, y, z);
          if (lt(y, x)) swap(a, x, y);
        }
      };
    (function sort(lo, hi, ideal) {
      for (;;) {
        if (hi - lo <= 32) return void M.guarded(a, lo, hi, cmp);
        if (ideal <= 0) return void H.msvc(a, lo, hi, cmp);
        const mid = lo + ((hi - lo) >> 1),
          z = hi - 1,
          n = z - lo;
        if (n > 40) {
          const s = (n + 1) >> 3,
            t = 2 * s;
          med(lo, lo + s, lo + t);
          med(mid - s, mid, mid + s);
          med(z - t, z - s, z);
          med(lo + s, mid, z - s);
        } else med(lo, mid, z);
        let pf = mid,
          pl = mid + 1;
        while (lo < pf && !lt(pf - 1, pf) && !lt(pf, pf - 1)) pf--;
        while (pl < hi && !lt(pl, pf) && !lt(pf, pl)) pl++;
        let gf = pl,
          gl = pf;
        for (;;) {
          for (; gf < hi; gf++) {
            if (lt(pf, gf)) continue;
            if (lt(gf, pf)) break;
            if (pl !== gf) swap(a, pl, gf);
            pl++;
          }
          for (; lo < gl; gl--) {
            if (lt(gl - 1, pf)) continue;
            if (lt(pf, gl - 1)) break;
            if (--pf !== gl - 1) swap(a, pf, gl - 1);
          }
          if (gl === lo && gf === hi) break;
          if (gl === lo) {
            if (pl !== gf) swap(a, pf, pl);
            pl++;
            swap(a, pf, gf);
            pf++;
            gf++;
          } else if (gf === hi) {
            if (--gl !== --pf) swap(a, gl, pf);
            swap(a, pf, --pl);
          } else {
            swap(a, gf, --gl);
            gf++;
          }
        }
        ideal = (ideal >> 1) + (ideal >> 2);
        if (pf - lo < hi - pl) {
          sort(lo, pf, ideal);
          lo = pl;
        } else {
          sort(pl, hi, ideal);
          hi = pf;
        }
      }
    })(0, a.length, a.length);
  };
  X.msvcStable = function (a, cmp) {
    // std::stable_sort
    const n = a.length,
      mid = n - (n >> 1),
      ask = M.right(cmp);
    if (n <= 32) return void M.guarded(a, 0, n, cmp);
    for (const [lo, hi] of [
      [0, mid],
      [mid, n]
    ]) {
      for (let i = lo; i < hi; i += 32) M.guarded(a, i, Math.min(hi, i + 32), cmp);
      for (let w = 32; w < hi - lo; w *= 2)
        for (let i = lo; i + w < hi; i += 2 * w) M.merge(a, i, i + w, Math.min(hi, i + 2 * w), ask);
    }
    let f = 0,
      l = n;
    for (; ; f++) {
      if (f === mid) return;
      if (ask(a[mid], a[f])) break;
    }
    do {
      l--;
      if (l === mid) break;
    } while (!ask(a[l], a[mid - 1]));
    l++;
    if (l === mid + 1 || f === mid - 1) {
      const v = a.slice(mid, l).concat(a.slice(f, mid));
      for (let i = 0; i < v.length; i++) a[f + i] = v[i];
      return;
    }
    if (mid - f <= l - mid) {
      const t = a.slice(f, mid);
      let i = 0,
        j = mid,
        k = f;
      a[k++] = a[j++];
      for (;;)
        if (ask(a[j], t[i])) {
          a[k++] = a[j++];
          if (j === l) {
            while (i < t.length) a[k++] = t[i++];
            return;
          }
        } else {
          a[k++] = t[i++];
          if (i === t.length - 1) {
            while (j < l) a[k++] = a[j++];
            a[k] = t[i];
            return;
          }
        }
    }
    const t = a.slice(mid, l);
    let i = mid - 1,
      j = t.length - 1,
      k = l;
    a[--k] = a[i--];
    for (;;)
      if (ask(t[j], a[i])) {
        a[--k] = a[i];
        if (i === f) {
          while (j >= 0) a[--k] = t[j--];
          return;
        }
        i--;
      } else {
        a[--k] = t[j--];
        if (j === 0) {
          while (i >= f) a[--k] = a[i--];
          a[f] = t[0];
          return;
        }
      }
  };

  /* ---------- Ruby where the C library has no qsort_r: qs6 by Tomoyuki Kawamura */
  X.ruby = function (a, cmp) {
    const nel = a.length;
    if (nel <= 1) return;
    const c = (i, j) => cmp(a[i], a[j]),
      sw = (i, j) => {
        if (i !== j) swap(a, i, j);
      },
      rot = (i, j, k) => {
        const s = a[i];
        a[i] = a[j];
        a[j] = a[k];
        a[k] = s;
      };
    const med = (x, y, z) =>
      c(x, y) < 0 ? (c(y, z) < 0 ? y : c(x, z) < 0 ? z : x) : c(y, z) > 0 ? y : c(x, z) < 0 ? x : z;
    let L = 0,
      R = nel - 1,
      chk = 63,
      l,
      r,
      m,
      el,
      er;
    const st = [];
    const region = () => {
      // sorts out a[L..R]; gives false if there is nothing left to do in it
      if (L + 1 === R) {
        if (c(L, R) > 0) sw(L, R);
        return false;
      }
      if (L >= R) return false;
      l = L;
      r = R;
      let n = r - l + 1;
      m = l + (n >> 1);
      if (n >= 60) {
        let m1, m3;
        if (n >= 200) {
          n >>= 3;
          m1 = med(l + n, l + 2 * n, l + 3 * n);
          m3 = med(m + n, m + 2 * n, m + 3 * n);
        } else {
          n >>= 2;
          m1 = l + n;
          m3 = m + n;
        }
        m = med(m1, m, m3);
      }
      let t = c(l, m),
        A = null;
      if (t < 0) {
        t = c(m, r);
        if (t < 0) {
          if (chk && nel >= chk) {
            chk = 0;
            let ok = true;
            for (let p = l; p < r; p++)
              if (c(p, p + 1) > 0) {
                ok = false;
                break;
              }
            if (ok) return false;
          }
          A = true;
        } else if (t > 0) {
          if (c(l, r) <= 0) sw(m, r);
          else rot(r, m, l);
          A = true;
        } else A = false;
      } else if (t > 0) {
        t = c(m, r);
        if (t > 0) {
          if (chk && nel >= chk) {
            chk = 0;
            let ok = true;
            for (let p = l; p < r; p++)
              if (c(p, p + 1) < 0) {
                ok = false;
                break;
              }
            if (ok) {
              while (l < r) sw(l++, r--);
              return false;
            }
          }
          sw(l, r);
          A = true;
        } else if (t < 0) {
          if (c(l, r) <= 0) {
            sw(l, m);
            A = false;
          } else {
            rot(l, m, r);
            A = true;
          }
        } else {
          sw(l, r);
          A = true;
        }
      } else {
        t = c(m, r);
        if (t < 0) A = true;
        else if (t > 0) {
          sw(l, r);
          A = false;
        } else
          for (;;) {
            if (++l === r) return false;
            if (l === m) continue;
            t = c(l, m);
            if (t > 0) {
              sw(l, r);
              l = L;
              A = true;
              break;
            }
            if (t < 0) {
              sw(L, l);
              l = L;
              A = false;
              break;
            }
          }
      }
      el = er = true;
      const endA = () => {
          l--;
          if (l !== m) sw(m, l);
          l--;
        },
        endB = () => {
          r++;
          if (r !== m) sw(r, m);
          r++;
        };
      if (A)
        for (;;) {
          for (;;) {
            if (++l === r) return (endA(), true);
            if (l === m) continue;
            t = c(l, m);
            if (t > 0) {
              er = false;
              break;
            }
            if (t < 0) el = false;
          }
          for (;;) {
            if (l === --r) return (endA(), true);
            if (r === m) {
              m = l;
              break;
            }
            t = c(r, m);
            if (t < 0) {
              el = false;
              break;
            }
            if (t === 0) break;
          }
          sw(l, r);
        }
      for (;;) {
        for (;;) {
          if (l === --r) return (endB(), true);
          if (r === m) continue;
          t = c(r, m);
          if (t < 0) {
            el = false;
            break;
          }
          if (t > 0) er = false;
        }
        for (;;) {
          if (++l === r) return (endB(), true);
          if (l === m) {
            m = r;
            break;
          }
          t = c(l, m);
          if (t > 0) {
            er = false;
            break;
          }
          if (t === 0) break;
        }
        sw(l, r);
      }
    };
    for (;;) {
      if (region()) {
        if (!el) {
          if (!er) {
            if (l - L < R - r) {
              st.push([r, R]);
              R = l;
            } else {
              st.push([L, l]);
              L = r;
            }
          } else R = l;
          continue;
        }
        if (!er) {
          L = r;
          continue;
        }
      }
      if (!st.length) return;
      [L, R] = st.pop();
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
