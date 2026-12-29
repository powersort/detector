#!/usr/bin/env node
/* Checks that need nothing but Node.js: npm test, or node build.js && node test/selftest.js */
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  { spawnSync } = require('child_process'),
  SD = require('../src/all.js'),
  CARD = require('../gadget/check.js'),
  L = SD.library,
  B = SD.battery(1);
let bad = 0;
const check = (name, f) => {
  const t = Date.now();
  let r;
  try {
    r = f();
  } catch (e) {
    r = e.stack;
  }
  if (r === true || typeof r === 'number')
    console.log('ok    ' + name + (typeof r === 'number' ? ' (' + r + ')' : '') + ', ' + (Date.now() - t) + ' ms');
  else {
    bad++;
    console.log('WRONG ' + name + ': ' + r);
  }
};
const write = (e, seed) => {
    const rnd = SD.rng(seed || 5);
    return B.probes.map((p) => SD.record(e.sort, p.keys, { rnd: rnd }));
  },
  traces = new Map(L.map((e) => [e.id, write(e)]));
check('every known sort sorts, and gives the elements back', () => {
  for (const e of L) {
    const T = traces.get(e.id);
    for (let i = 0; i < T.length; i++) {
      const k = B.probes[i].keys,
        o = T[i].out;
      if (
        T[i].error ||
        o.length !== k.length ||
        new Set(o).size !== k.length ||
        o.some((x, j) => j && k[o[j - 1]] > k[x])
      )
        return e.id + ' on input ' + (i + 1) + ' ' + (T[i].error || '');
    }
  }
  return L.length;
});
check('every known sort is recognized, and as nothing else', () => {
  for (const e of L) {
    const R = SD.detect(B, traces.get(e.id), { libraryOnly: true });
    if (R.level !== 'library' || R.exact.length !== 1 || R.exact[0].entry !== e)
      return e.id + ' is taken for ' + R.level + ' ' + R.exact.map((x) => x.entry.id);
  }
  return L.length;
});
check('the inputs made to slow down a quicksort are up to date', () => {
  const list = B.probes.filter((p) => p.prey),
    old = list.filter((p) => SD.killer(SD.libraryById(p.prey).sort, p.keys.length).join() !== p.keys.join());
  return old.length ? 'other keys for ' + old.map((p) => p.prey).join() : list.length;
});
check('any two known sorts differ on at least 3 inputs', () => {
  const D = L.filter((e) => !e.chance),
    H = D.map((e) =>
      traces.get(e.id).map((t) => {
        let h = 17;
        for (let i = 0; i < t.q.length; i++) h = Math.imul(h, 1000003) ^ t.q[i];
        return h + ':' + t.q.length;
      })
    );
  let least = Infinity;
  for (let i = 0; i < D.length; i++)
    for (let j = 0; j < i; j++) {
      const d = H[i].filter((h, k) => h !== H[j][k]).length;
      if (d < 3) return D[i].id + ' and ' + D[j].id + ': ' + d;
      least = Math.min(least, d);
    }
  return least;
});
check('merge policies: Powersort and Timsort are told apart by their merges alone', () => {
  const P = {
    'cpython-3.13': 'powersort-force',
    v8: 'powersort-force',
    jsc: 'powersort',
    'numpy-2.6': 'powersort-force',
    'powersort-cpp': 'powersort',
    java: 'timsort4',
    'java-8': 'timsort3',
    'cpython-3.10': 'timsort4',
    'rust-1.80': 'timsort4',
    'rust-1.68': 'timsort4-rtl',
    'peeksort-cpp': 'peeksort'
  };
  for (const id in P) {
    const b = SD.structure.policy(B, traces.get(id)).list;
    const top = b.filter((x) => x.order === b[0].order).map((x) => x.id);
    if (!top.includes(P[id])) return id + ': ' + top + ' instead of ' + P[id];
  }
  return Object.keys(P).length;
});
check('any two merge policies, also from right to left, differ on at least 3 inputs', () => {
  const PO = SD.policies,
    orders = PO.list.concat(PO.list.map(PO.mirrored)).map((p) => [p.id, SD.PROFILES.map((L) => p.run(L).join())]);
  let least = Infinity;
  for (const [a, x] of orders)
    for (const [b, y] of orders) {
      const d = a === b ? Infinity : x.filter((o, i) => o !== y[i]).length;
      if (d < 3) return a + ' and ' + b + ': ' + d;
      least = Math.min(least, d);
    }
  return least;
});
check('the examples of the page get the right verdicts', () => {
  const want = {
    1: ['library', /glibc/],
    2: ['family', /bottom up/],
    3: ['family', /merges them like Powersort$/],
    4: ['none', /none of these/],
    5: ['family', /^Quicksort$/],
    6: ['none', /none of these/]
  };
  const out = [];
  global.self = globalThis;
  self.SD = SD;
  self.postMessage = (m) => {
    if (m.type !== 'progress') out.push(m);
  };
  require('../page/worker.js');
  for (const f of fs.readdirSync(path.join(__dirname, '../page/examples'))) {
    out.length = 0;
    self.onmessage({
      data: { source: 'code', code: fs.readFileSync(path.join(__dirname, '../page/examples', f), 'utf8'), seed: 1 }
    });
    const m = out[0],
      w = want[f[0]];
    if (m.type === 'failed') return f + ': ' + m.text;
    if (m.result.level !== w[0] || !new RegExp(w[1]).test(m.result.title))
      return f + ': ' + m.result.level + ', ' + m.result.title;
  }
  return 6;
});
check('broken input is refused', () => {
  const T = traces.get('glibc'),
    e = [
      ['too few', T.slice(1)],
      ['foreign element', T.map((t, i) => (i ? t : { q: Int32Array.from([0, 100000]), out: t.out }))],
      ['other battery', { name: 'B2', traces: T }],
      ['other version', { name: 'B1', checksum: '0', traces: T }],
      ['no questions', T.map((t) => ({ q: new Int32Array(0), out: t.out }))]
    ];
  for (const [n, x] of e) if (SD.detect(B, x).level !== 'broken') return n;
  return e.length;
});
check('questions the other way round, one in advance, and the input from right to left', () => {
  const e = SD.libraryById('cpython-3.13'),
    T = traces.get(e.id),
    name = (X) => {
      const R = SD.detect(B, X, { libraryOnly: true }),
        x = R.exact[0];
      return x
        ? x.entry.id + (x.loose ? ' loose' : '') + (x.early ? ' early' : '') + (x.turned ? ' turned' : '')
        : R.level;
    };
  const swapped = T.map((t, k) => ({ q: t.q.map((_, i) => t.q[(i >> 1) % 3 ? i : i ^ 1]), out: t.out })),
    early = T.map((t) => ({ q: t.q.length ? Int32Array.from([0, 1, ...t.q]) : t.q, out: t.out })),
    turned = B.probes.map((p) => {
      const n = p.keys.length,
        t = SD.record(e.sort, p.keys.slice().reverse());
      return { q: t.q.map((x) => n - 1 - x), out: t.out.map((x) => n - 1 - x) };
    });
  const got = [swapped, early, turned].map(name).join(', ');
  return got === 'cpython-3.13 loose, cpython-3.13 early, cpython-3.13 turned' ? 3 : got;
});
check('chance is only believed if it shows', () => {
  const Q = (first) =>
      SD.member(
        SD.families.quick,
        { 'at first': first, pivot: 'first', partition: 'sedgewick-self', order: 'left part first' },
        { cutoff: 1 }
      ),
    lua = SD.libraryById('lua-5.1').sort,
    rnd = SD.rng(3);
  for (const [sort, dice, library, want] of [
    [Q('nothing'), null, L, 'family Quicksort'],
    [Q('a random shuffle'), () => SD.rng(42), L, 'family Quicksort after a shuffle that is always the same'],
    [Q('a random shuffle'), () => rnd, L, 'library ' + SD.libraryById('algs4-Quick').name],
    [lua, null, L.filter((e) => e.id !== 'lua-5.1'), 'variant A variant of ' + SD.libraryById('lua').name]
  ]) {
    const R = SD.detect(
        B,
        B.probes.map((p) => SD.record(sort, p.keys, dice ? { rnd: dice() } : {})),
        { library: library }
      ),
      got = R.level + ' ' + SD.verdict(R).title;
    if (got !== want) return got + ' instead of ' + want;
  }
  return 4;
});
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'),
  N = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
  missing = (file, want) => want.filter((w) => !read(file).includes(w)).map((w) => file + ' does not say: ' + w);
/* the entries that are gone without src/copyleft/ */
const copyleft = () =>
  require('../tools/sources.js')
    .ports()
    .filter((p) => /GPL|MPL|Artistic/.test(p.license))
    .flatMap((p) => [...p.files.values(), ...p.shared.values()].flat());
check('the texts have the right numbers', () => {
  const res = (f) => JSON.parse(read('eval/results/' + f + '.json')),
    sum = (l, k) => l.reduce((x, y) => x + y[k], 0),
    closed = res('closed'),
    mutants = res('mutants'),
    longest = N(Math.max(...B.probes.map((p) => p.keys.length))),
    ties = B.probes.filter((p) => new Set(p.keys).size < p.keys.length).length,
    policies = SD.policies.list.length,
    runs = B.probes.filter((p) => p.runs).length,
    like = (e) => SD.bestPolicy({ policy: SD.structure.policy(B, traces.get(e.id)) }),
    power = L.filter((e) => ((b) => b && b.sure && /^powersort(-force)?$/.test(b.policy.id))(like(e))),
    peek = ['peeksort-cpp', 'peeksort-nix'].map((id) => like(SD.libraryById(id)));
  if (closed.some((x) => x.sorts !== L.length)) return 'the measurements were made with another library';
  if (
    like(SD.libraryById('powersort-4way')) ||
    peek.some((b) => b.sure || b.policy.id !== 'peeksort' || b.order !== 14)
  )
    return 'README.md and docs/method.md say something else about 4-way Powersort and Peeksort';
  if (!res('originals').every((x) => x.right)) return 'an original program was not named correctly';
  const wrong = missing('README.md', [
    `work on ${B.probes.length} inputs`,
    `${L.length} known sorts`,
    `has ${fs.readdirSync(path.join(__dirname, '../adapters')).length} small programs`,
    `There are ${runs} inputs for this, on which any two of ${policies} merge policies`,
    `The longest input has ${longest} elements`,
    `the ${ties} inputs that have any`,
    `all ${power.length} sorts of the library that do so`,
    `gives it ${B.probes.filter((p) => p.twin !== undefined).length} inputs twice`,
    `${N(sum(mutants, 'different'))} new sorts were made`,
    `${['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][sum(mutants, 'taken')]} of them were taken`,
    `knows ${L.length - copyleft().length} sorts instead of ${L.length}`
  ]).concat(
    missing('docs/method.md', [
      `${N(sum(closed, 'identifications'))} verdicts`,
      `${res('originals').length} runs of original programs`,
      `${N(sum(mutants, 'different'))} sorts that still sort`,
      `${sum(mutants, 'other')} others had turned into another known sort`,
      `${res('holdouts').sorts.length} sorts of other projects`,
      `${N(sum(res('families'), 'sorts'))} of them sort`,
      `${L.length} sorts from standard libraries`,
      `all ${power.length} known sorts with Powersort's merge policy`,
      `${N(CARD.INPUTS.reduce((n, i) => n + i.runs.reduce((a, b) => a + b), 0))} elements in all`
    ])
  );
  return wrong.length ? wrong.join('; ') : 20;
});
check('every known sort and every merge policy has a public source, and SOURCES.md names it', () => {
  const S = require('../tools/sources.js');
  return S.text() === fs.readFileSync(S.file, 'utf8') || 'SOURCES.md is out of date: npm run sources';
});
check('licenses: copyleft only in src/copyleft/, no GPL without a choice, and every text is there', () => {
  const S = require('../tools/sources.js'),
    folder = path.join(__dirname, '../src/copyleft'),
    own = new Map(
      fs.readdirSync(folder).map((f) => {
        const s = fs.readFileSync(path.join(folder, f), 'utf8');
        return [f, { license: /SPDX-License-Identifier: (.*)/.exec(s)[1], s: s }];
      })
    );
  for (const p of S.ports()) {
    if (/^GPL/.test(p.license)) return p.name + ' is under the GPL. Write the sort from a description of the method';
    const inFolder = [...own.values()].some((o) => o.license === p.license && o.s.includes(p.name)),
      copyleft = /GPL|MPL|Artistic/.test(p.license);
    if (copyleft && !inFolder) return p.name + ' has no file in src/copyleft/ with the license ' + p.license;
    if (!copyleft && !/^(MIT|BSD|Apache|PSF|BSL|Zlib|PostgreSQL|TCL|null)/.test(p.license))
      return p.name + ': is ' + p.license + ' permissive?';
  }
  if (S.ports().filter((p) => /GPL|MPL|Artistic/.test(p.license)).length !== own.size)
    return 'src/copyleft/ has files that no known sort needs';
  const have = fs.readdirSync(path.join(__dirname, '../LICENSES')).map((f) => f.replace(/\.txt$/, '')),
    want = S.texts();
  const wrong = want.filter((x) => !have.includes(x)).concat(have.filter((x) => !want.includes(x)));
  if (wrong.length) return 'LICENSES/ has too much or too little: ' + wrong.join(', ');
  const page = read('dist/licenses.txt');
  return S.ports().every((p) => p.notices.every((n) => page.includes(n))) || 'dist/licenses.txt is not complete';
});
check('everything works without src/copyleft/', () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'detector-')),
    at = path.join(__dirname, '..');
  try {
    for (const f of ['src', 'page', 'adapters', 'gadget', 'tools', 'eval/results', 'docs', 'LICENSES'])
      fs.cpSync(path.join(at, f), path.join(T, f), { recursive: true });
    for (const f of ['build.js', 'detect.js', 'package.json', 'LICENSE'])
      fs.copyFileSync(path.join(at, f), path.join(T, f));
    fs.rmSync(path.join(T, 'src/copyleft'), { recursive: true });
    const run = (...args) => spawnSync(process.execPath, args, { encoding: 'utf8', cwd: T }),
      b = run('build.js');
    if (b.status !== 0) return b.stderr;
    const gone = copyleft(),
      ids = ['cpython-3.13', 'linux', gone[0]],
      sorts = JSON.stringify(ids.map((id) => traces.get(id).map((x) => ({ ...x, q: [...x.q] }))));
    fs.writeFileSync(path.join(T, 'sorts.json'), sorts);
    const r = run(
      '-e',
      `const SD = require('./src/all.js'), B = SD.battery(1);
       const whole = (t) => t.map((x) => ({ ...x, q: Int32Array.from(x.q) }));
       const names = require('./sorts.json').map((t) => SD.detect(B, whole(t)).exact.map((s) => s.entry.id).join());
       console.log(SD.library.length, SD.checksum(B), ...names);`
    );
    const want = `${L.length - gone.length} ${SD.checksum(B)} cpython-3.13 linux \n`;
    return r.stdout === want ? gone.length : r.stderr || r.stdout + ' instead of ' + want;
  } finally {
    fs.rmSync(T, { recursive: true, force: true });
  }
});
check('the card: each input alone tells Powersort and Timsort from everything else', () => {
  const PO = SD.policies,
    all = PO.list.concat(PO.list.map(PO.mirrored));
  for (const input of CARD.INPUTS) {
    const keys = CARD.keysOf(input.runs),
      like = (want) =>
        all
          .filter((p) => p.run(input.runs).join(' ') === want)
          .map((p) => p.id)
          .join();
    if (new Set(keys).size !== keys.length || Math.min(...input.runs) <= 64) return 'a bad input: ' + input.runs;
    let at = 0;
    for (const l of input.runs) {
      if (at && keys[at - 1] < keys[at]) return 'a run does not end where it should: ' + input.runs;
      at += l;
    }
    if (like(input.powersort) !== 'powersort,powersort-force') return 'Powersort: ' + like(input.powersort);
    if (like(input.timsort) !== 'timsort4,timsort3') return 'Timsort: ' + like(input.timsort);
  }
  return CARD.INPUTS.length;
});
check('the card says the same as the detector about every known sort', () => {
  for (const e of L) {
    const x = SD.chance(SD.rng(7)),
      sort = (a, cmp) => e.sort(a, cmp, x) || a,
      merges = SD.structure.policy(B, traces.get(e.id)),
      /* the merge policy that the detector finds; NumPy's old Timsort treats ties in another way, on two inputs */
      best = Math.max(17, ...merges.list.map((p) => p.order)),
      same = merges.list.filter((p) => p.order === best).map((p) => p.id),
      want = same.some((id) => /^powersort(-force)?$/.test(id))
        ? 'powersort'
        : same.some((id) => /^timsort[34]$/.test(id))
          ? 'timsort'
          : 'other',
      got = CARD.check(sort).verdict;
    if (got !== want) return `${e.id}: ${got} instead of ${want}`;
    for (const input of CARD.INPUTS)
      for (const name of ['powersort', 'timsort'])
        if (name !== want && CARD.merges(sort, input.runs) === input[name]) return `${e.id} merges like ${name}`;
  }
  return L.length;
});
check('a sort that does not sort is noticed', () => {
  const e = SD.libraryById('cpython-3.13'),
    T = traces.get(e.id).map((t) => ({ q: t.q, out: t.out.slice() }));
  T[0].out.reverse();
  return SD.detect(B, T).problems.some((p) => /not in order/.test(p.text)) || 'no';
});
check('the command line program', () => {
  const r = spawnSync(
    process.execPath,
    [
      path.join(__dirname, '../detect.js'),
      '--json',
      '--',
      process.execPath,
      path.join(__dirname, '../adapters/javascript_sort.js'),
      'typed'
    ],
    { encoding: 'utf8' }
  );
  if (r.stderr) return r.stderr;
  const o = JSON.parse(r.stdout);
  return o.sorts[0] === 'glibc' || JSON.stringify(o.sorts);
});
check('what is published in dist/', () => {
  const about = JSON.parse(read('package.json')),
    page = read('dist/index.html'),
    card = read('dist/gadget.js');
  if (/\{\{[A-Z]+\}\}/.test(page)) return 'something was not filled in';
  for (const w of ['power-sort.goatcounter.com', `canonical" href="${about.homepage}"`, about.repository])
    if (!page.includes(w)) return 'the page does not have ' + w;
  new Function(card);
  if (/[^\0-\x7f]/.test(card)) return 'gadget.js is not in ASCII';
  const wrong = missing('README.md', [about.homepage + '>', about.homepage + 'gadget.js']).concat(
    missing('gadget/gadget.js', [about.homepage + 'gadget.js']),
    missing('.github/workflows/pages.yml', [about.homepage]),
    missing('.gitlab-ci.yml', [about.repository])
  );
  return wrong.length ? wrong.join('; ') : true;
});
console.log(bad ? '\n' + bad + ' wrong' : '\nall right');
process.exit(bad ? 1 : 0);
