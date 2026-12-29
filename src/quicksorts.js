/* Quicksorts and introsorts of standard libraries. Ports with the questions of the originals, in their order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    M = SD.merge,
    H = SD.heap,
    T = SD.tim,
    swap = H.swap;
  const Q = (SD.quick = {});
  const lg = (n) => 31 - Math.clz32(n);

  /* sorting networks and little trees of a few elements */
  const sort2 = (Q.sort2 = (a, i, j, cmp) => {
    if (cmp(a[j], a[i]) < 0) {
      swap(a, i, j);
      return true;
    }
    return false;
  });
  const sort3 = (a, x, y, z, cmp) => {
    if (!(cmp(a[y], a[x]) < 0)) {
      if (!(cmp(a[z], a[y]) < 0)) return;
      swap(a, y, z);
      if (cmp(a[y], a[x]) < 0) swap(a, x, y);
      return;
    }
    if (cmp(a[z], a[y]) < 0) return void swap(a, x, z);
    swap(a, x, y);
    if (cmp(a[z], a[y]) < 0) swap(a, y, z);
  };
  const sinkIn = (a, idx, cmp) => {
    for (let k = idx.length - 1; k > 0 && cmp(a[idx[k]], a[idx[k - 1]]) < 0; k--) swap(a, idx[k], idx[k - 1]);
  };
  const small = (a, idx, cmp) => {
    if (idx.length === 2) return void sort2(a, idx[0], idx[1], cmp);
    sort3(a, idx[0], idx[1], idx[2], cmp);
    for (let k = 4; k <= idx.length; k++) sinkIn(a, idx.slice(0, k), cmp);
  };
  const ins = (a, lo, hi, cmp, open) => {
    for (let i = lo + 1; i < hi; i++) {
      const p = a[i];
      let j = i;
      while ((open || j > lo) && cmp(p, a[j - 1]) < 0) {
        a[j] = a[j - 1];
        j--;
      }
      a[j] = p;
    }
  };

  Q.llvm = function (a, cmp) {
    // libc++ std::sort since LLVM 17
    const lt = (x, y) => cmp(x, y) < 0;
    const n = a.length,
      range = (lo, hi) => Array.from({ length: hi - lo }, (_, i) => lo + i);
    const incomplete = (lo, hi) => {
      const m = hi - lo;
      if (m < 2) return true;
      if (m <= 5) {
        small(a, range(lo, hi), cmp);
        return true;
      }
      sort3(a, lo, lo + 1, lo + 2, cmp);
      let count = 0;
      for (let i = lo + 3; i < hi; i++)
        if (lt(a[i], a[i - 1])) {
          const p = a[i];
          let j = i;
          do {
            a[j] = a[j - 1];
            j--;
          } while (j !== lo && lt(p, a[j - 1]));
          a[j] = p;
          if (++count === 8) return i + 1 === hi;
        }
      return true;
    };
    (function loop(lo, hi, depth, leftmost) {
      for (;;) {
        const m = hi - lo;
        if (m < 2) return;
        if (m <= 5) return void small(a, range(lo, hi), cmp);
        if (m < 24) return void ins(a, lo, hi, cmp, !leftmost);
        if (depth-- === 0) return void H.llvm(a, lo, hi, cmp);
        const h = m >> 1;
        if (m > 128) {
          sort3(a, lo, lo + h, hi - 1, cmp);
          sort3(a, lo + 1, lo + h - 1, hi - 2, cmp);
          sort3(a, lo + 2, lo + h + 1, hi - 3, cmp);
          sort3(a, lo + h - 1, lo + h, lo + h + 1, cmp);
          swap(a, lo, lo + h);
        } else sort3(a, lo + h, lo, hi - 1, cmp);
        const p = a[lo];
        let i = lo,
          j = hi;
        if (!leftmost && !lt(a[lo - 1], p)) {
          if (lt(p, a[hi - 1])) {
            do i++;
            while (!lt(p, a[i]));
          } else while (++i < j && !lt(p, a[i]));
          if (i < j)
            do j--;
            while (lt(p, a[j]));
          while (i < j) {
            swap(a, i, j);
            do i++;
            while (!lt(p, a[i]));
            do j--;
            while (lt(p, a[j]));
          }
          const q = i - 1;
          a[lo] = a[q];
          a[q] = p;
          lo = i;
          continue;
        }
        do i++;
        while (lt(a[i], p));
        if (lo === i - 1) {
          while (i < j && !lt(a[--j], p));
        } else
          do j--;
          while (!lt(a[j], p));
        const done = i >= j;
        while (i < j) {
          swap(a, i, j);
          do i++;
          while (lt(a[i], p));
          do j--;
          while (!lt(a[j], p));
        }
        const q = i - 1;
        a[lo] = a[q];
        a[q] = p;
        if (done) {
          const fs = incomplete(lo, q);
          if (incomplete(q + 1, hi)) {
            if (fs) return;
            hi = q;
            continue;
          } else if (fs) {
            lo = q + 1;
            continue;
          }
        }
        loop(lo, q, depth, leftmost);
        leftmost = false;
        lo = q + 1;
      }
    })(0, n, n < 2 ? 0 : 2 * lg(n), true);
  };

  /* libc++ std::sort until LLVM 16. o: { small: insertion sort up to this length, 30 for types that can simply be
   * copied, else 6; limit: the heapsort, since LLVM 14 } */
  Q.llvmOld = (o) =>
    function (a, cmp) {
      const lt = (i, j) => cmp(a[i], a[j]) < 0;
      let r;
      const x = (i, j) => {
        swap(a, i, j);
        r++;
      };
      const s3 = (p, q, s) => {
          if (!lt(q, p)) {
            if (!lt(s, q)) return;
            x(q, s);
            if (lt(q, p)) x(p, q);
            return;
          }
          if (lt(s, q)) return void x(p, s);
          x(p, q);
          if (lt(s, q)) x(q, s);
        },
        s4 = (p, q, s, t) => {
          s3(p, q, s);
          if (lt(t, s)) {
            x(s, t);
            if (lt(s, q)) {
              x(q, s);
              if (lt(q, p)) x(p, q);
            }
          }
        },
        s5 = (p, q, s, t, u) => {
          s4(p, q, s, t);
          if (lt(u, t)) {
            x(t, u);
            if (lt(t, s)) {
              x(s, t);
              if (lt(s, q)) {
                x(q, s);
                if (lt(q, p)) x(p, q);
              }
            }
          }
        };
      const little = (lo, n) => {
        r = 0;
        if (n < 2) return;
        if (n === 2) {
          if (lt(lo + 1, lo)) x(lo, lo + 1);
        } else if (n === 3) s3(lo, lo + 1, lo + 2);
        else if (n === 4) s4(lo, lo + 1, lo + 2, lo + 3);
        else s5(lo, lo + 1, lo + 2, lo + 3, lo + 4);
      };
      const insertion = (lo, hi, most) => {
        if (hi - lo <= 5) {
          little(lo, hi - lo);
          return true;
        }
        s3(lo, lo + 1, lo + 2);
        let c = 0;
        for (let i = lo + 3; i < hi; i++)
          if (lt(i, i - 1)) {
            const v = a[i];
            let j = i;
            do {
              a[j] = a[j - 1];
              j--;
            } while (j !== lo && cmp(v, a[j - 1]) < 0);
            a[j] = v;
            if (most && ++c === most) return i + 1 === hi;
          }
        return true;
      };
      (function sort(lo, hi, depth) {
        restart: for (;;) {
          const n = hi - lo;
          if (n <= 5) return little(lo, n);
          if (n <= o.small) return void insertion(lo, hi);
          if (o.limit && depth-- === 0) return void o.limit(a, lo, hi, cmp);
          r = 0;
          let m = lo + (n >> 1);
          if (n >= 1000) {
            const d = n >> 2;
            s5(lo, lo + d, m, m + d, hi - 1);
          } else s3(lo, m, hi - 1);
          let i = lo,
            j = hi - 1;
          if (!lt(i, m))
            for (;;) {
              if (i === --j) {
                i++;
                j = hi;
                if (!lt(lo, --j))
                  for (;;) {
                    if (i === j) return;
                    if (lt(lo, i)) {
                      x(i, j);
                      i++;
                      break;
                    }
                    i++;
                  }
                if (i === j) return;
                for (;;) {
                  while (!lt(lo, i)) i++;
                  while (lt(lo, --j));
                  if (i >= j) break;
                  x(i, j);
                  i++;
                }
                lo = i;
                continue restart;
              }
              if (lt(j, m)) {
                x(i, j);
                break;
              }
            }
          i++;
          if (i < j)
            for (;;) {
              while (lt(i, m)) i++;
              while (!lt(--j, m));
              if (i > j) break;
              x(i, j);
              if (m === i) m = j;
              i++;
            }
          if (i !== m && lt(m, i)) x(i, m);
          if (r === 0) {
            const fs = insertion(lo, i, 8);
            if (insertion(i + 1, hi, 8)) {
              if (fs) return;
              hi = i;
              continue;
            }
            if (fs) {
              lo = i + 1;
              continue;
            }
          }
          if (i - lo < hi - i) {
            sort(lo, i, depth);
            lo = i + 1;
          } else {
            sort(i + 1, hi, depth);
            hi = i;
          }
        }
      })(0, a.length, a.length < 2 ? 0 : 2 * lg(a.length));
    };

  Q.pdq = (branchless) =>
    function (a, cmp) {
      // Orson Peters' pdqsort
      const lt = (x, y) => cmp(x, y) < 0,
        s3 = (x, y, z) => {
          sort2(a, x, y, cmp);
          sort2(a, y, z, cmp);
          sort2(a, x, y, cmp);
        };
      const partial = (lo, hi) => {
        let limit = 0;
        for (let i = lo + 1; i < hi; i++) {
          const p = a[i];
          let j = i;
          while (j > lo && lt(p, a[j - 1])) {
            a[j] = a[j - 1];
            j--;
          }
          a[j] = p;
          limit += i - j;
          if (limit > 8) return false;
        }
        return true;
      };
      const partition = (lo, hi) => {
        const p = a[lo];
        let i = lo,
          j = hi;
        do i++;
        while (lt(a[i], p));
        if (i - 1 === lo) {
          while (i < j && !lt(a[--j], p));
        } else
          do j--;
          while (!lt(a[j], p));
        const done = i >= j;
        if (!branchless)
          while (i < j) {
            swap(a, i, j);
            do i++;
            while (lt(a[i], p));
            do j--;
            while (!lt(a[j], p));
          }
        else if (!done) {
          swap(a, i, j);
          i++;
          let L = [],
            R = [],
            bl = i,
            br = j;
          while (i < j) {
            const u = j - i,
              l = L.length ? 0 : R.length ? u : u >> 1,
              r = R.length ? 0 : u - l;
            for (let k = 0, e = Math.min(64, l); k < e; k++, i++) if (!lt(a[i], p)) L.push(k);
            for (let k = 1, e = Math.min(64, r); k <= e; k++) {
              j--;
              if (lt(a[j], p)) R.push(k);
            }
            const num = Math.min(L.length, R.length);
            if (L.length === R.length) for (let k = 0; k < num; k++) swap(a, bl + L[k], br - R[k]);
            else if (num) {
              let x = bl + L[0],
                y = br - R[0];
              const t = a[x];
              a[x] = a[y];
              for (let k = 1; k < num; k++) {
                x = bl + L[k];
                a[y] = a[x];
                y = br - R[k];
                a[x] = a[y];
              }
              a[y] = t;
            }
            L = L.slice(num);
            R = R.slice(num);
            if (!L.length) bl = i;
            if (!R.length) br = j;
          }
          if (L.length) {
            while (L.length) swap(a, bl + L.pop(), --j);
            i = j;
          }
          if (R.length) {
            while (R.length) {
              swap(a, br - R.pop(), i);
              i++;
            }
            j = i;
          }
        }
        const q = i - 1;
        a[lo] = a[q];
        a[q] = p;
        return [q, done];
      };
      (function loop(lo, hi, bad, leftmost) {
        for (;;) {
          const m = hi - lo;
          if (m < 24) return void ins(a, lo, hi, cmp, !leftmost);
          const h = m >> 1;
          if (m > 128) {
            s3(lo, lo + h, hi - 1);
            s3(lo + 1, lo + h - 1, hi - 2);
            s3(lo + 2, lo + h + 1, hi - 3);
            s3(lo + h - 1, lo + h, lo + h + 1);
            swap(a, lo, lo + h);
          } else s3(lo + h, lo, hi - 1);
          if (!leftmost && !lt(a[lo - 1], a[lo])) {
            const p = a[lo];
            let i = lo,
              j = hi;
            do j--;
            while (lt(p, a[j]));
            if (j + 1 === hi) {
              while (i < j && !lt(p, a[++i]));
            } else
              do i++;
              while (!lt(p, a[i]));
            while (i < j) {
              swap(a, i, j);
              do j--;
              while (lt(p, a[j]));
              do i++;
              while (!lt(p, a[i]));
            }
            a[lo] = a[j];
            a[j] = p;
            lo = j + 1;
            continue;
          }
          const [q, done] = partition(lo, hi),
            l = q - lo,
            r = hi - q - 1;
          if (l < m >> 3 || r < m >> 3) {
            if (--bad === 0) return void H.msvc(a, lo, hi, cmp);
            const ql = l >> 2,
              qr = r >> 2;
            if (l >= 24) {
              swap(a, lo, lo + ql);
              swap(a, q - 1, q - ql);
              if (l > 128) {
                swap(a, lo + 1, lo + ql + 1);
                swap(a, lo + 2, lo + ql + 2);
                swap(a, q - 2, q - ql - 1);
                swap(a, q - 3, q - ql - 2);
              }
            }
            if (r >= 24) {
              swap(a, q + 1, q + 1 + qr);
              swap(a, hi - 1, hi - qr);
              if (r > 128) {
                swap(a, q + 2, q + 2 + qr);
                swap(a, q + 3, q + 3 + qr);
                swap(a, hi - 2, hi - 1 - qr);
                swap(a, hi - 3, hi - 2 - qr);
              }
            }
          } else if (done && partial(lo, q) && partial(q + 1, hi)) return;
          loop(lo, q, bad, leftmost);
          lo = q + 1;
          leftmost = false;
        }
      })(0, a.length, a.length < 2 ? 1 : lg(a.length), true);
    };

  Q.go = function (a, cmp) {
    // Go since 1.19: sort.Sort, sort.Slice, slices.SortFunc
    const lt = (x, y) => cmp(x, y) < 0,
      n = a.length;
    (function loop(lo, hi, limit) {
      let balanced = true,
        partitioned = true;
      for (;;) {
        const m = hi - lo;
        if (m <= 12) return void ins(a, lo, hi, cmp);
        if (limit === 0) return void H.usual(a, lo, hi, cmp);
        if (!balanced) {
          if (m >= 8) {
            let r = BigInt(m);
            const mod = 1n << BigInt(32 - Math.clz32(m));
            for (let i = lo + (m >> 2) * 2 - 1, k = 0; k < 3; i++, k++) {
              r ^= (r << 13n) & 0xffffffffffffffffn;
              r ^= r >> 7n;
              r ^= (r << 17n) & 0xffffffffffffffffn;
              let o = Number(r & (mod - 1n));
              if (o >= m) o -= m;
              swap(a, i, lo + o);
            }
          }
          limit--;
        }
        let swaps = 0;
        const order = (x, y) => {
            if (lt(a[y], a[x])) {
              swaps++;
              return [y, x];
            }
            return [x, y];
          },
          med = (x, y, z) => {
            [x, y] = order(x, y);
            [y, z] = order(y, z);
            [x, y] = order(x, y);
            return y;
          };
        const q = m >> 2;
        let i = lo + q,
          piv = lo + 2 * q,
          k = lo + 3 * q;
        if (m >= 8) {
          if (m >= 50) {
            i = med(i - 1, i, i + 1);
            piv = med(piv - 1, piv, piv + 1);
            k = med(k - 1, k, k + 1);
          }
          piv = med(i, piv, k);
        }
        let up = swaps === 0;
        if (swaps === 12) {
          T.reverse(a, lo, hi);
          piv = hi - 1 - (piv - lo);
          up = true;
        }
        if (balanced && partitioned && up) {
          let i2 = lo + 1,
            sorted = false;
          for (let s = 0; s < 5; s++) {
            while (i2 < hi && !lt(a[i2], a[i2 - 1])) i2++;
            if (i2 === hi) {
              sorted = true;
              break;
            }
            if (m < 50) break;
            swap(a, i2, i2 - 1);
            if (i2 - lo >= 2)
              for (let j = i2 - 1; j >= 1; j--) {
                if (!lt(a[j], a[j - 1])) break;
                swap(a, j, j - 1);
              }
            if (hi - i2 >= 2)
              for (let j = i2 + 1; j < hi; j++) {
                if (!lt(a[j], a[j - 1])) break;
                swap(a, j, j - 1);
              }
          }
          if (sorted) return;
        }
        if (lo > 0 && !lt(a[lo - 1], a[piv])) {
          swap(a, lo, piv);
          let x = lo + 1,
            y = hi - 1;
          for (;;) {
            while (x <= y && !lt(a[lo], a[x])) x++;
            while (x <= y && lt(a[lo], a[y])) y--;
            if (x > y) break;
            swap(a, x, y);
            x++;
            y--;
          }
          lo = x;
          continue;
        }
        swap(a, lo, piv);
        let x = lo + 1,
          y = hi - 1,
          first = true;
        partitioned = false;
        for (;;) {
          while (x <= y && lt(a[x], a[lo])) x++;
          while (x <= y && !lt(a[y], a[lo])) y--;
          if (x > y) {
            if (first) partitioned = true;
            break;
          }
          swap(a, x, y);
          x++;
          y--;
          first = false;
        }
        swap(a, y, lo);
        const mid = y,
          l = mid - lo,
          r = hi - mid;
        if (l < r) {
          balanced = l >= m >> 3;
          loop(lo, mid, limit);
          lo = mid + 1;
        } else {
          balanced = r >= m >> 3;
          loop(mid + 1, hi, limit);
          hi = mid;
        }
      }
    })(0, n, 32 - Math.clz32(n));
  };

  Q.go118 = function (a, cmp) {
    // Go until 1.18
    const lt = (i, j) => cmp(a[i], a[j]) < 0,
      med3 = (m1, m0, m2) => {
        if (lt(m1, m0)) swap(a, m1, m0);
        if (lt(m2, m1)) {
          swap(a, m2, m1);
          if (lt(m1, m0)) swap(a, m1, m0);
        }
      };
    (function quick(lo, hi, depth) {
      while (hi - lo > 12) {
        if (depth === 0) return void H.usual(a, lo, hi, cmp);
        depth--;
        const m = (lo + hi) >> 1,
          n = hi - lo;
        if (n > 40) {
          const s = n >> 3;
          med3(lo, lo + s, lo + 2 * s);
          med3(m, m - s, m + s);
          med3(hi - 1, hi - 1 - s, hi - 1 - 2 * s);
        }
        med3(lo, m, hi - 1);
        const p = lo;
        let x = lo + 1,
          c = hi - 1;
        for (; x < c && lt(x, p); x++);
        let b = x;
        for (;;) {
          for (; b < c && !lt(p, b); b++);
          for (; b < c && lt(p, c - 1); c--);
          if (b >= c) break;
          swap(a, b, c - 1);
          b++;
          c--;
        }
        let protect = hi - c < 5;
        if (!protect && hi - c < n >> 2) {
          let d = 0;
          if (!lt(p, hi - 1)) {
            swap(a, c, hi - 1);
            c++;
            d++;
          }
          if (!lt(b - 1, p)) {
            b--;
            d++;
          }
          if (!lt(m, p)) {
            swap(a, m, b - 1);
            b--;
            d++;
          }
          protect = d > 1;
        }
        if (protect)
          for (;;) {
            for (; x < b && !lt(b - 1, p); b--);
            for (; x < b && lt(x, p); x++);
            if (x >= b) break;
            swap(a, x, b - 1);
            x++;
            b--;
          }
        swap(a, p, b - 1);
        const l = b - 1;
        if (l - lo < hi - c) {
          quick(lo, l, depth);
          lo = c;
        } else {
          quick(c, hi, depth);
          hi = l;
        }
      }
      if (hi - lo > 1) {
        for (let i = lo + 6; i < hi; i++) if (lt(i, i - 6)) swap(a, i, i - 6);
        ins(a, lo, hi, cmp);
      }
    })(0, a.length, a.length ? 2 * (32 - Math.clz32(a.length)) : 0);
  };

  Q.lua = (chance) =>
    function (a, cmp, x) {
      // Lua's table.sort. Since 5.3 it chooses pivots by chance after very uneven splits
      const lt = (i, j) => cmp(a[i - 1], a[j - 1]) < 0,
        sw = (i, j) => swap(a, i - 1, j - 1);
      const middle = (lo, up) => {
        const r = (up - lo) >> 2;
        if (!x.see) return lo + r + x.random(2 * r);
        const q = x.see();
        let p = lo + r;
        if (q) for (let i = lo + r; i < lo + 3 * r; i++) if (a[i - 1] === q[0]) p = i;
        x.threw(2 * r, p === (lo + up) >> 1);
        return p;
      };
      (function aux(lo, up, rnd) {
        while (lo < up) {
          if (lt(up, lo)) sw(lo, up);
          if (up - lo === 1) return;
          let p = rnd && up - lo >= 100 ? middle(lo, up) : (lo + up) >> 1;
          if (lt(p, lo)) sw(p, lo);
          else if (lt(up, p)) sw(p, up);
          if (up - lo === 2) return;
          const P = a[p - 1];
          sw(p, up - 1);
          let i = lo,
            j = up - 1;
          for (;;) {
            while (cmp(a[++i - 1], P) < 0);
            while (cmp(P, a[--j - 1]) < 0);
            if (j < i) break;
            sw(i, j);
          }
          sw(up - 1, i);
          p = i;
          let n;
          if (p - lo < up - p) {
            aux(lo, p - 1, rnd);
            n = p - lo;
            lo = p + 1;
          } else {
            aux(p + 1, up, rnd);
            n = up - p;
            up = p - 1;
          }
          if (chance && Math.trunc((up - lo) / 128) > n) rnd = true;
        }
      })(1, a.length, false);
    };

  Q.php = (stable) =>
    function (a, cmp3) {
      // PHP since 7.0: zend_sort. Since 8.0 equal elements are told apart by where they stood
      const cmp = stable ? (x, y) => cmp3(x, y) || x - y : cmp3,
        gt = (i, j) => cmp(a[i], a[j]) > 0,
        s2 = (x, y) => {
          if (gt(x, y)) swap(a, x, y);
        };
      const s3 = (x, y, z) => {
        if (!gt(x, y)) {
          if (!gt(y, z)) return;
          swap(a, y, z);
          s2(x, y);
          return;
        }
        if (!gt(z, y)) return void swap(a, x, z);
        swap(a, x, y);
        s2(y, z);
      };
      const sN = (idx) => {
        s3(idx[0], idx[1], idx[2]);
        for (let k = 3; k < idx.length; k++)
          for (let j = k; j > 0 && gt(idx[j - 1], idx[j]); j--) swap(a, idx[j - 1], idx[j]);
      };
      const insert = (lo, n) => {
        if (n < 2) return;
        if (n === 2) return s2(lo, lo + 1);
        if (n <= 5) return sN(Array.from({ length: n }, (_, i) => lo + i));
        for (let i = lo + 1; i < lo + n; i++) {
          let j = i - 1;
          if (!gt(j, i)) continue;
          if (i < lo + 6) {
            while (j !== lo) {
              j--;
              if (!gt(j, i)) {
                j++;
                break;
              }
            }
          } else
            for (;;) {
              j -= 2;
              if (!gt(j, i)) {
                j++;
                if (!gt(j, i)) j++;
                break;
              }
              if (j === lo) break;
              if (j === lo + 1) {
                j--;
                if (gt(i, j)) j++;
                break;
              }
            }
          const p = a[i];
          for (let k = i; k > j; k--) a[k] = a[k - 1];
          a[j] = p;
        }
      };
      (function sort(lo, n) {
        for (;;) {
          if (n <= 16) return void insert(lo, n);
          const end = lo + n,
            off = n >> 1;
          let p = lo + off;
          if (n >> 10) {
            const d = off >> 1;
            sN([lo, lo + d, p, p + d, end - 1]);
          } else s3(lo, p, end - 1);
          swap(a, lo + 1, p);
          p = lo + 1;
          let i = p + 1,
            j = end - 1;
          part: for (;;) {
            while (gt(p, i)) {
              i++;
              if (i === j) break part;
            }
            j--;
            if (j === i) break;
            while (gt(j, p)) {
              j--;
              if (j === i) break part;
            }
            swap(a, i, j);
            i++;
            if (i === j) break;
          }
          swap(a, p, i - 1);
          if (i - 1 - lo < end - i) {
            sort(lo, i - lo - 1);
            lo = i;
            n = end - i;
          } else {
            sort(i, end - i);
            n = i - lo - 1;
          }
        }
      })(0, a.length);
    };

  /* Bentley and McIlroy 1993, "Engineering a sort function": the C libraries of the BSDs and macOS, newlib, PostgreSQL
   * and others. o: { tie: the side that is sorted first if both are equally long, depth(n): how deep until the heapsort
   * `limit`, check: look first whether all is in order (PostgreSQL), calm: what to do if partitioning swapped nothing:
   * 'insertion' (newlib) or 'try' (macOS) } */
  Q.bsd = (o) =>
    function (a, cmp) {
      const med = (x, y, z) =>
          cmp(a[x], a[y]) < 0
            ? cmp(a[y], a[z]) < 0
              ? y
              : cmp(a[x], a[z]) < 0
                ? z
                : x
            : cmp(a[y], a[z]) > 0
              ? y
              : cmp(a[x], a[z]) < 0
                ? x
                : z,
        mac = o.calm === 'try';
      const insertion = (lo, n, most) => {
        let c = 0;
        for (let i = lo + 1; i < lo + n; i++)
          for (let j = i; j > lo && cmp(a[j - 1], a[j]) > 0; j--) {
            swap(a, j, j - 1);
            if (most && ++c > most) return false;
          }
        return true;
      };
      (function sort(lo, n, depth) {
        for (;;) {
          if (mac && depth-- <= 0) return void o.limit(a, lo, lo + n, cmp);
          if (n < (mac ? 8 : 7)) return void insertion(lo, n);
          if (o.check) {
            let ok = true;
            for (let i = lo + 1; i < lo + n; i++)
              if (cmp(a[i - 1], a[i]) > 0) {
                ok = false;
                break;
              }
            if (ok) return;
          }
          if (!mac && o.limit && depth-- === 0) return void o.limit(a, lo, lo + n, cmp);
          let pm = lo + (n >> 1),
            swapped = false;
          if (n > 7) {
            let pl = lo,
              pn = lo + n - 1;
            if (n > 40) {
              const d = n >> 3;
              pl = med(pl, pl + d, pl + 2 * d);
              pm = med(pm - d, pm, pm + d);
              pn = med(pn - 2 * d, pn - d, pn);
            }
            pm = med(pl, pm, pn);
          }
          swap(a, lo, pm);
          let pa = lo + 1,
            pb = pa,
            pc = lo + n - 1,
            pd = pc,
            r;
          for (;;) {
            while (pb <= pc && (r = cmp(a[pb], a[lo])) <= 0) {
              if (r === 0) {
                swapped = true;
                swap(a, pa, pb);
                pa++;
              }
              pb++;
            }
            while (pb <= pc && (r = cmp(a[pc], a[lo])) >= 0) {
              if (r === 0) {
                swapped = true;
                swap(a, pc, pd);
                pd--;
              }
              pc--;
            }
            if (pb > pc) break;
            swap(a, pb, pc);
            swapped = true;
            pb++;
            pc--;
          }
          if (o.calm === 'insertion' && !swapped) return void insertion(lo, n);
          const pn = lo + n;
          let d = Math.min(pa - lo, pb - pa);
          for (let i = 0; i < d; i++) swap(a, lo + i, pb - d + i);
          d = Math.min(pd - pc, pn - pd - 1);
          for (let i = 0; i < d; i++) swap(a, pb + i, pn - d + i);
          if (mac && !swapped && insertion(lo, n, 1 + (n >> 2))) return;
          const d1 = pb - pa,
            d2 = pd - pc;
          if (d1 < d2 || (d1 === d2 && o.tie !== 'right')) {
            if (d1 > 1) sort(lo, d1, depth);
            if (d2 > 1) {
              lo = pn - d2;
              n = d2;
              continue;
            }
            return;
          }
          if (d2 > 1) sort(pn - d2, d2, depth);
          if (d1 > 1) {
            n = d1;
            continue;
          }
          return;
        }
      })(0, a.length, o.depth && a.length ? o.depth(a.length) : 0);
    };
  Q.freebsd = Q.bsd({});
  Q.netbsd = Q.bsd({ tie: 'right' });
  Q.openbsd = Q.bsd({ tie: 'right', limit: H.bsd, depth: (n) => 2 * (lg(n) + 1) });
  Q.apple = Q.bsd({ calm: 'try', limit: H.bsd, depth: (n) => 2 * lg(n) });
  Q.newlib = Q.bsd({ tie: 'right', calm: 'insertion' });
  Q.postgres = Q.bsd({ check: true });

  Q.dotnet = function (a, cmp) {
    // .NET: Array.Sort, List.Sort, Span.Sort
    const sg = (i, j) => {
        if (cmp(a[i], a[j]) > 0) swap(a, i, j);
      },
      n = a.length;
    (function intro(lo, m, depth) {
      while (m > 1) {
        if (m <= 16) {
          if (m === 2) return sg(lo, lo + 1);
          if (m === 3) {
            sg(lo, lo + 1);
            sg(lo, lo + 2);
            return sg(lo + 1, lo + 2);
          }
          return void ins(a, lo, lo + m, cmp);
        }
        if (depth-- === 0) return void H.usual(a, lo, lo + m, cmp);
        const hi = lo + m - 1,
          mid = lo + ((m - 1) >> 1);
        sg(lo, mid);
        sg(lo, hi);
        sg(mid, hi);
        const p = a[mid];
        swap(a, mid, hi - 1);
        let l = lo,
          r = hi - 1;
        while (l < r) {
          while (cmp(a[++l], p) < 0);
          while (cmp(p, a[--r]) < 0);
          if (l >= r) break;
          swap(a, l, r);
        }
        if (l !== hi - 1) swap(a, l, hi - 1);
        intro(l + 1, hi - l, depth);
        m = l - lo;
      }
    })(0, n, n > 1 ? 2 * (lg(n) + 1) : 0);
  };

  Q.dart = function (a, cmp) {
    // Dart: List.sort, two pivots (Yaroslavskiy)
    (function sort(left, right) {
      if (right - left <= 32) {
        for (let i = left + 1; i <= right; i++) {
          const e = a[i];
          let j = i;
          while (j > left && cmp(a[j - 1], e) > 0) {
            a[j] = a[j - 1];
            j--;
          }
          a[j] = e;
        }
        return;
      }
      const s = Math.floor((right - left + 1) / 6),
        i3 = (left + right) >> 1,
        ix = [left + s, i3 - s, i3, i3 + s, right - s],
        e = ix.map((i) => a[i]);
      for (const [x, y] of [
        [0, 1],
        [3, 4],
        [0, 2],
        [1, 2],
        [0, 3],
        [2, 3],
        [1, 4],
        [1, 2],
        [3, 4]
      ])
        if (cmp(e[x], e[y]) > 0) {
          const t = e[x];
          e[x] = e[y];
          e[y] = t;
        }
      const p1 = e[1],
        p2 = e[3];
      a[ix[0]] = e[0];
      a[ix[2]] = e[2];
      a[ix[4]] = e[4];
      a[ix[1]] = a[left];
      a[ix[3]] = a[right];
      let less = left + 1,
        great = right - 1;
      const same = cmp(p1, p2) === 0;
      const low = (k, ak) => {
        if (k !== less) {
          a[k] = a[less];
          a[less] = ak;
        }
        less++;
      };
      if (same) {
        for (let k = less; k <= great; k++) {
          const ak = a[k],
            c = cmp(ak, p1);
          if (c === 0) continue;
          if (c < 0) low(k, ak);
          else
            for (;;) {
              const d = cmp(a[great], p1);
              if (d > 0) {
                great--;
                continue;
              }
              if (d < 0) {
                a[k] = a[less];
                a[less++] = a[great];
                a[great--] = ak;
              } else {
                a[k] = a[great];
                a[great--] = ak;
              }
              break;
            }
        }
      } else
        for (let k = less; k <= great; k++) {
          const ak = a[k];
          if (cmp(ak, p1) < 0) low(k, ak);
          else if (cmp(ak, p2) > 0)
            for (;;) {
              if (cmp(a[great], p2) > 0) {
                great--;
                if (great < k) break;
                continue;
              }
              if (cmp(a[great], p1) < 0) {
                a[k] = a[less];
                a[less++] = a[great];
                a[great--] = ak;
              } else {
                a[k] = a[great];
                a[great--] = ak;
              }
              break;
            }
        }
      a[left] = a[less - 1];
      a[less - 1] = p1;
      a[right] = a[great + 1];
      a[great + 1] = p2;
      sort(left, less - 2);
      sort(great + 2, right);
      if (same) return;
      if (less < ix[0] && great > ix[4]) {
        while (cmp(a[less], p1) === 0) less++;
        while (cmp(a[great], p2) === 0) great--;
        for (let k = less; k <= great; k++) {
          const ak = a[k];
          if (cmp(ak, p1) === 0) low(k, ak);
          else if (cmp(ak, p2) === 0)
            for (;;) {
              if (cmp(a[great], p2) === 0) {
                great--;
                if (great < k) break;
                continue;
              }
              if (cmp(a[great], p1) < 0) {
                a[k] = a[less];
                a[less++] = a[great];
                a[great--] = ak;
              } else {
                a[k] = a[great];
                a[great--] = ak;
              }
              break;
            }
        }
      }
      sort(less, great);
    })(0, a.length - 1);
  };

  Q.v8old = (sample) =>
    function (a, cmp) {
      // V8 until 6.9: Chrome until 69, Node until 10. sample: the pivot of more than 1000 elements comes from a sample;
      // not for typed arrays
      const insertion = (from, to) => {
        for (let i = from + 1; i < to; i++) {
          const e = a[i];
          let j = i - 1;
          for (; j >= from && cmp(a[j], e) > 0; j--) a[j + 1] = a[j];
          a[j + 1] = e;
        }
      };
      const third = (from, to) => {
        const t = [],
          inc = 200 + ((to - from) & 15);
        for (let i = from + 1; i < to - 1; i += inc) t.push([i, a[i]]);
        Q.v8old(true)(t, (x, y) => cmp(x[1], y[1]));
        return t[t.length >> 1][0];
      };
      (function quick(from, to) {
        for (;;) {
          if (to - from <= 10) return void insertion(from, to);
          const t = sample && to - from > 1000 ? third(from, to) : from + ((to - from) >> 1);
          let v0 = a[from],
            v1 = a[to - 1],
            v2 = a[t],
            x;
          if (cmp(v0, v1) > 0) {
            x = v0;
            v0 = v1;
            v1 = x;
          }
          if (cmp(v0, v2) >= 0) {
            x = v0;
            v0 = v2;
            v2 = v1;
            v1 = x;
          } else if (cmp(v1, v2) > 0) {
            x = v1;
            v1 = v2;
            v2 = x;
          }
          a[from] = v0;
          a[to - 1] = v2;
          const p = v1;
          let low = from + 1,
            high = to - 1;
          a[t] = a[low];
          a[low] = p;
          part: for (let i = low + 1; i < high; i++) {
            let e = a[i],
              o = cmp(e, p);
            if (o < 0) {
              a[i] = a[low];
              a[low] = e;
              low++;
            } else if (o > 0) {
              let y;
              do {
                high--;
                if (high === i) break part;
                y = a[high];
                o = cmp(y, p);
              } while (o > 0);
              a[i] = a[high];
              a[high] = e;
              if (o < 0) {
                e = a[i];
                a[i] = a[low];
                a[low] = e;
                low++;
              }
            }
          }
          if (to - high < low - from) {
            quick(high, to);
            to = low;
          } else {
            quick(from, low);
            from = high;
          }
        }
      })(0, a.length);
    };

  Q.numpy = (twice) =>
    function (a, cmp3) {
      // NumPy's quicksort for arrays of objects. twice, until 2.4: is x < y? If not, is y < x?
      const cmp = twice ? (x, y) => (cmp3(x, y) < 0 ? -1 : cmp3(y, x) < 0 ? 1 : 0) : cmp3,
        st = [],
        n = a.length;
      if (n < 2) return;
      let pl = 0,
        pr = n - 1,
        depth = 2 * lg(n);
      for (;;) {
        if (depth < 0) H.usual(a, pl, pr + 1, cmp);
        else {
          while (pr - pl > 15) {
            const pm = pl + ((pr - pl) >> 1);
            if (cmp(a[pm], a[pl]) < 0) swap(a, pm, pl);
            if (cmp(a[pr], a[pm]) < 0) swap(a, pr, pm);
            if (cmp(a[pm], a[pl]) < 0) swap(a, pm, pl);
            const v = a[pm];
            let i = pl,
              j = pr - 1;
            swap(a, pm, j);
            for (;;) {
              do i++;
              while (cmp(a[i], v) < 0 && i < j);
              do j--;
              while (cmp(v, a[j]) < 0 && i < j);
              if (i >= j) break;
              swap(a, i, j);
            }
            swap(a, i, pr - 1);
            if (i - pl < pr - i) {
              st.push([i + 1, pr, --depth]);
              pr = i - 1;
            } else {
              st.push([pl, i - 1, --depth]);
              pl = i + 1;
            }
          }
          ins(a, pl, pr + 1, cmp);
        }
        if (!st.length) return;
        [pl, pr, depth] = st.pop();
      }
    };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
