#!/usr/bin/env node
/* Near misses: known sorts with one small change in their code, at a place that is really executed: a constant one
 * larger or smaller, < instead of <=, + instead of -, and so on. Those that still sort, but ask other questions
 * somewhere, are sorts of their own, and the closest ones to the known sorts that there are. How many of them does the
 * detector take for a known sort?
 * A changed sort that uses chance is a sort of its own if it asks something that the original could not ask, or if it
 * does not use chance anymore.
 *   node eval/mutants.js SEED NUMBER [--battery N] [--only id,...] [--pool FILE]
 *       FILE: all changed sorts that are sorts of their own, for --check
 *   node eval/mutants.js --check FILE [--battery N]
 *       are they still told apart, after a change of the battery? */
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  inspector = require('inspector'),
  SD = require('../src/all.js');
const args = process.argv.slice(2),
  opt = (n, d) => {
    const i = args.indexOf(n);
    return i < 0 ? d : args.splice(i, 2)[1];
  },
  bat = +opt('--battery', 1),
  only = opt('--only', '').split(',').filter(Boolean),
  poolFile = opt('--pool', null),
  check = opt('--check', null),
  seed = +(args[0] || 1),
  N = +(args[1] || 200),
  rnd = SD.rng(seed * 97 + 11),
  int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)),
  of = (l) => l[int(0, l.length - 1)],
  t0 = Date.now();
const PORTS = new Set([
  'policies',
  'timsort',
  'mergesorts',
  'heapsorts',
  'quicksorts',
  'rust',
  'powersorts',
  'languages',
  'families',
  'textbook',
  'others',
  'described',
  ...SD.modules.filter((m) => m.startsWith('copyleft/'))
]);
let code = '';
const part = [];
for (const m of SD.modules) {
  const s = fs.readFileSync(path.join(__dirname, '../src', m + '.js'), 'utf8') + '\n';
  part.push([m, code.length, code.length + s.length]);
  code += s;
}
const moduleOf = (at) => part.find((p) => at >= p[1] && at < p[2]);

/* the places that can be changed */
const TOKEN =
  /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|\b\d+(?:\.\d+)?n?\b|[A-Za-z_$][\w$]*|=>|>>>=|<<=|>>=|>>>|===|!==|<=|>=|<<|>>|&&|\|\||\+\+|--|\+=|-=|[^\s\w]/g;
const SWAP = {
    '<': ['<=', '>'],
    '<=': ['<', '>='],
    '>': ['>=', '<'],
    '>=': ['>', '<='],
    '===': ['!=='],
    '!==': ['==='],
    '&&': ['||'],
    '||': ['&&'],
    '+': ['-'],
    '-': ['+'],
    '>>': ['<<'],
    '!': ['']
  },
  sites = [];
for (const m of code.matchAll(TOKEN)) {
  const t = m[0],
    p = moduleOf(m.index);
  if (!PORTS.has(p[0])) continue;
  if (/^\d+$/.test(t)) {
    const v = +t;
    sites.push({
      at: m.index,
      len: t.length,
      to: [v + 1].concat(v > 0 ? [v - 1] : [], v > 3 ? [v * 2, v >> 1] : []).map(String)
    });
  } else if (SWAP[t]) sites.push({ at: m.index, len: t.length, to: SWAP[t] });
}

/* inputs to tell whether a changed sort is a sort of its own: other lengths and other patterns than in the batteries */
const DR = SD.rng(seed * 13 + 4711),
  dint = (lo, hi) => lo + Math.floor(DR() * (hi - lo + 1)),
  shuffled = (n) => {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = dint(0, i),
        t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  };
const D = [];
for (let k = 0; k < 420; k++) {
  const n = Math.floor(Math.pow(2, 1 + DR() * (k % 12 ? 9.5 : 12.3))),
    p = shuffled(n),
    kind = k % 7;
  let a = p;
  if (kind === 1) {
    const m = 1 + dint(1, 1 + Math.floor(Math.sqrt(n)));
    a = p.map((v) => v % m);
  } else if (kind === 2 || kind === 3) {
    a = [];
    for (let i = 0; i < n;) {
      const l = Math.min(n - i, 1 + Math.floor(Math.pow(2, DR() * Math.log2(n + 1)))),
        r = p.slice(i, i + l).sort((x, y) => x - y);
      if (kind === 3 && DR() < 0.3) r.reverse();
      a.push(...r);
      i += l;
    }
  } else if (kind === 4) {
    a = p.slice().sort((x, y) => x - y);
    for (let i = dint(0, 1 + (n >> 4)); i > 0; i--) {
      const x = dint(0, n - 1),
        y = dint(0, n - 1),
        t = a[x];
      a[x] = a[y];
      a[y] = t;
    }
    if (DR() < 0.3) a.reverse();
  } else if (kind === 5) {
    const m = dint(2, 5),
      h = Array.from({ length: m }, () => []);
    for (let v = 0; v < n;) {
      const l = 1 + Math.floor(Math.pow(2, DR() * 6)),
        r = of2(h);
      for (let i = 0; i < l && v < n; i++) r.push(v++);
    }
    a = [].concat(...h);
  } else if (kind === 6 && DR() < 0.5) a = p.map((v) => v >> 2);
  D.push(Int32Array.from(a));
}
function of2(l) {
  return l[dint(0, l.length - 1)];
}

const B = SD.battery(bat),
  KEYS = B.probes.map((p) => p.keys),
  ALL = KEYS.concat(D),
  nB = KEYS.length;
/* runs inside the context of the changed code: a hash of every trace. Stops at the first input that does not come out
 * sorted */
const RUN = `(function (id, all) { const e = SD.libraryById(id), h = []; for (const keys of all) { const t = SD.record(e.sort, keys, { most: 60 * keys.length * keys.length + 1000 }); if (t.error) return 'error'; for (let i = 1; i < t.out.length; i++) if (!(keys[t.out[i - 1]] <= keys[t.out[i]])) return 'unsorted'; if (t.out.length !== keys.length || new Set(t.out).size !== keys.length) return 'unsorted'; let x = 17; for (let i = 0; i < t.q.length; i++) x = Math.imul(x, 1000003) ^ t.q[i]; h.push(x + ':' + t.asked); } return h; })(__id, __all)`;
/* the same for sorts that use chance: their traces */
const DICE = `(function (id, all, seed) { const e = SD.libraryById(id), rnd = SD.rng(seed), T = []; for (const keys of all) { const t = SD.record(e.sort, keys, { rnd: rnd, most: 60 * keys.length * keys.length + 1000 }); if (t.error) return 'error'; for (let i = 1; i < t.out.length; i++) if (!(keys[t.out[i - 1]] <= keys[t.out[i]])) return 'unsorted'; if (t.out.length !== keys.length || new Set(t.out).size !== keys.length) return 'unsorted'; T.push(t); } return T; })(__id, __all, __seed)`;
const load = (text, name) => {
  const ctx = vm.createContext({ __id: null, __all: ALL });
  vm.runInContext(text, ctx, { timeout: 2000, filename: name || 'mutant.js' });
  return ctx;
};

/* which places does a sort reach? */
const session = new inspector.Session();
session.connect();
const post = (m, p) => {
  let r = null;
  session.post(m, p, (e, x) => {
    if (e) throw e;
    r = x;
  });
  return r;
};
const base = load(code, 'original.js');
post('Profiler.enable');
post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
const known = {},
  reach = {},
  limit = {},
  pool = [];
for (const e of SD.library) {
  if ((e.chance && check) || (only.length && !only.includes(e.id))) continue;
  const fresh = load(code, 'original.js'),
    run = e.chance ? DICE : RUN;
  fresh.__id = e.id;
  fresh.__seed = 7;
  const t1 = Date.now();
  known[e.id] = vm.runInContext(run, fresh);
  limit[e.id] = 300 + 5 * (Date.now() - t1);
  if (check) continue;
  post('Profiler.takePreciseCoverage');
  vm.runInContext(run, fresh);
  const script = post('Profiler.takePreciseCoverage').result.filter((s) => s.url === 'original.js');
  const R = [];
  for (const s of script) for (const f of s.functions) for (const r of f.ranges) R.push(r);
  R.sort((a, b) => a.endOffset - a.startOffset - (b.endOffset - b.startOffset));
  reach[e.id] = sites.filter((s) => {
    for (const r of R) if (r.startOffset <= s.at && s.at < r.endOffset) return r.count > 0;
    return false;
  });
}
post('Profiler.stopPreciseCoverage');
session.disconnect();
if (check) {
  // only the battery, and only until the first difference
  const P = JSON.parse(fs.readFileSync(check, 'utf8')),
    missed = [];
  let changed = 0;
  for (const [id, mod, off, len, to, onB, onD, name] of P) {
    const at = part.find((x) => x[0] === mod)[1] + off;
    if (code.slice(at, at + len) !== name.match(/⟦(.*?)→/)[1]) {
      changed++;
      continue;
    }
    const ctx = load(code.slice(0, at) + ' ' + to + ' ' + code.slice(at + len));
    ctx.__id = id;
    ctx.__h = known[id];
    ctx.__n = nB;
    let first = -1;
    try {
      first = vm.runInContext(
        '(function () { const e = SD.libraryById(__id); for (let i = 0; i < __n; i++) { const t = SD.record(e.sort, __all[i], {}); let x = 17; for (let j = 0; j < t.q.length; j++) x = Math.imul(x, 1000003) ^ t.q[j]; if (x + ":" + t.asked !== __h[i]) return i; } return -1; })()',
        ctx,
        { timeout: 8000 }
      );
    } catch (e) {
      first = 0;
    }
    if (first < 0) missed.push([name, onD]);
  }
  console.log(
    JSON.stringify(
      {
        battery: B.name,
        elements: KEYS.reduce((a, k) => a + k.length, 0),
        mutants: P.length - changed,
        codeHasChanged: changed,
        missed: missed.length,
        which: missed,
        seconds: (Date.now() - t0) / 1000
      },
      null,
      1
    )
  );
  process.exit(0);
}
const E = Object.keys(known).filter((id) => Array.isArray(known[id]) && reach[id].length),
  out = {
    seed: seed,
    battery: B.name,
    mutants: 0,
    notASort: 0,
    sameEverywhere: 0,
    different: 0,
    other: 0,
    taken: 0,
    which: [],
    likeAnother: []
  };
for (let k = 0; k < N; k++) {
  const id = of(E),
    s = of(reach[id]),
    to = of(s.to),
    was = code.slice(s.at, s.at + s.len);
  out.mutants++;
  let h;
  try {
    const ctx = load(code.slice(0, s.at) + ' ' + to + ' ' + code.slice(s.at + s.len));
    ctx.__id = id;
    const at = moduleOf(s.at),
      line = code.slice(at[1], s.at).split('\n').length,
      name =
        id +
        ': ' +
        at[0] +
        '.js:' +
        line +
        ' ' +
        code.slice(s.at - 25, s.at) +
        '⟦' +
        was +
        '→' +
        to +
        '⟧' +
        code.slice(s.at + s.len, s.at + s.len + 25),
      e = SD.libraryById(id);
    if (e.chance) {
      ctx.__seed = int(1, 1e9);
      const T = vm.runInContext(DICE, ctx, { timeout: limit[id] });
      if (typeof T === 'string') {
        out.notASort++;
        continue;
      }
      const L = Array.from(T),
        fits = (o) => {
          let d = 0;
          for (let i = nB; i < ALL.length; i++) if (!SD.match(o, { keys: ALL[i] }, L[i]).all) d++;
          return d;
        };
      const R = SD.detect(B, L.slice(0, nB), { libraryOnly: true }),
        named = R.level === 'library' ? R.exact[0].entry : null,
        misses = named ? fits(named) : 0;
      if (named === e && !misses) {
        out.sameEverywhere++;
        continue;
      }
      out.different++;
      if (named && misses) {
        out.taken++;
        out.which.push([name + (named === e ? '' : ' taken for ' + named.id), misses]);
      } else if (named) {
        out.other++;
        out.likeAnother.push(id + ' → ' + named.id);
      }
      continue;
    }
    h = vm.runInContext(RUN, ctx, { timeout: limit[id] });
    if (Array.isArray(h) === false && typeof h !== 'string') h = Array.from(h);
    if (typeof h !== 'string') {
      let onB = 0,
        onD = 0;
      for (let i = 0; i < ALL.length; i++)
        if (h[i] !== known[id][i]) {
          if (i < nB) onB++;
          else onD++;
        }
      if (!onB && !onD) {
        out.sameEverywhere++;
        continue;
      }
      out.different++;
      pool.push([id, at[0], s.at - at[1], s.len, to, onB, onD, name]);
      if (!onB) {
        out.taken++;
        out.which.push([name, onD]);
        continue;
      }
      const T = vm.runInContext(
        '__all.slice(0, ' + nB + ').map((k) => SD.record(SD.libraryById(__id).sort, k, {}))',
        ctx,
        { timeout: 8000 }
      );
      const R = SD.detect(B, Array.from(T), { libraryOnly: true });
      if (R.level === 'library') {
        const o = R.exact[0].entry.id,
          same = Array.isArray(known[o]) && !R.exact[0].entry.chance && known[o].every((x, i) => x === h[i]);
        if (same) {
          out.other++;
          out.likeAnother.push(id + ' → ' + o);
        } else {
          out.taken++;
          out.which.push([name + ' taken for ' + o, onD]);
        }
      }
    } else out.notASort++;
  } catch (e) {
    out.notASort++;
  }
}
if (poolFile) fs.writeFileSync(poolFile, JSON.stringify(pool));
out.seconds = (Date.now() - t0) / 1000;
out.elements = ALL.reduce((a, k) => a + k.length, 0);
console.log(JSON.stringify(out, null, process.stdout.isTTY ? 1 : 0));
