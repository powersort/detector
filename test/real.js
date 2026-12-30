#!/usr/bin/env node
/* Runs the adapters with whatever languages are installed here, and checks that the detector names the right sort.
 *   node test/real.js [pattern] [--seed 1] [--keep directory] */
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  { spawnSync } = require('child_process');
const SD = require('../src/all.js');
const A = path.join(__dirname, '..', 'adapters') + path.sep;
const args = process.argv.slice(2),
  opt = (n, d) => {
    const i = args.indexOf(n);
    return i < 0 ? d : args.splice(i, 2)[1];
  },
  seed = +opt('--seed', 1),
  keep = opt('--keep', null),
  pat = new RegExp(args[0] || '.', 'i');
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'sorts-')) + path.sep;
/* [name, what the detector should say (several if it depends on the version), how to build, how to run]; $A: adapters,
 * $D: a temporary directory */
const LIST = [
  ['CPython', ['cpython-3.15', 'cpython-3.13', 'cpython-3.11', 'cpython-3.10'], '', 'python3 $Apython_sort.py'],
  ['CPython, next version', ['cpython-3.15'], '', 'python3-next $Apython_sort.py'],
  ['PyPy', ['cpython-3.11'], '', 'pypy3 $Apython_sort.py'],
  ['NumPy, stable', ['numpy-2.6', 'numpy-2.5'], '', 'python3 $Anumpy_sort.py stable'],
  ['NumPy, quicksort', ['numpy-quick', 'numpy-2.5-quick'], '', 'python3 $Anumpy_sort.py quicksort'],
  ['Node.js', ['v8', 'cpython-3.10', 'v8-6'], '', 'node $Ajavascript_sort.js'],
  ['Node.js, typed array', ['glibc'], '', 'node $Ajavascript_sort.js typed'],
  ['Node.js, next version', ['v8'], '', 'node-next $Ajavascript_sort.js'],
  ['Bun', ['jsc', 'jsc-2025', 'jsc-2024', 'jsc-2023'], '', 'bun $Ajavascript_sort.js'],
  ['Java', ['java', 'java-8'], 'javac -d $D $AJavaSort.java', 'java -cp $D JavaSort'],
  [
    'Java, legacy',
    ['java-legacy'],
    'javac -d $D $AJavaSort.java',
    'java -Djava.util.Arrays.useLegacyMergeSort=true -cp $D JavaSort'
  ],
  ['C, qsort', ['glibc', 'macos', 'freebsd', 'musl'], 'cc -O1 $Ac_sort.c -o $Dc_sort', '$Dc_sort'],
  ['musl, qsort', ['musl'], 'musl-gcc -static -O1 $Ac_sort.c -o $Dmusl_sort', '$Dmusl_sort'],
  ['dietlibc, qsort', ['dietlibc'], 'diet gcc -w -O1 $Ac_sort.c -o $Ddiet_sort', '$Ddiet_sort'],
  ['klibc, qsort', ['klibc'], 'klcc -O1 $Ac_sort.c -o $Dklibc_sort', '$Dklibc_sort'],
  ...['g++', 'clang++ -stdlib=libc++'].flatMap((c, k) =>
    [
      ['sort', ['libstdc++', 'libc++']],
      ['stable_sort', ['libstdc++-stable', 'libc++-stable']],
      ['heap', ['libstdc++-heap', 'libc++-heap']]
    ].map(([w, e]) => [
      c.split(' ')[0] + ', ' + w,
      [e[k]],
      c + ' -O1 -std=c++20 -w $Acpp_sort.cpp -o $Dcpp' + k,
      '$Dcpp' + k + ' ' + w
    ])
  ),
  ['Rust', ['driftsort', 'rust-1.80', 'rust-1.68'], 'rustc -O $Arust_sort.rs -o $Drust', '$Drust'],
  [
    'Rust, unstable',
    ['rust-unstable', 'rust-unstable-1.80', 'rust-unstable-1.74', 'rust-unstable-1.68'],
    'rustc -O $Arust_sort.rs -o $Drust',
    '$Drust unstable'
  ],
  ['Go', ['go'], 'go build -o $Dgo_sort $Ago_sort.go', '$Dgo_sort'],
  ['Go, stable', ['go-stable'], 'go build -o $Dgo_sort $Ago_sort.go', '$Dgo_sort stable'],
  ['.NET', ['dotnet'], 'dotnet build -v q --nologo -o $Dnet $Acsharp', 'dotnet $Dnet/csharp.dll'],
  ['.NET, LINQ', ['dotnet-linq'], 'dotnet build -v q --nologo -o $Dnet $Acsharp', 'dotnet $Dnet/csharp.dll linq'],
  ['Ruby', ['glibc', 'ruby'], '', 'ruby $Aruby_sort.rb'],
  ['PHP', ['php', 'php-7'], '', 'php $Aphp_sort.php'],
  ['Perl', ['perl'], '', 'perl $Aperl_sort.pl'],
  ['Lua', ['lua', 'lua-5.1'], '', 'lua $Alua_sort.lua'],
  ['LuaJIT', ['lua-5.1'], '', 'luajit $Alua_sort.lua'],
  ['Tcl', ['tcl'], '', 'tclsh $Atcl_sort.tcl'],
  ['OCaml, List', ['ocaml-list'], '', 'ocaml $Aocaml_sort.ml list'],
  ['OCaml, Array', ['ocaml-array'], '', 'ocaml $Aocaml_sort.ml array'],
  ['OCaml, Array, stable', ['ocaml-stable'], '', 'ocaml $Aocaml_sort.ml array_stable'],
  [
    'Haskell',
    ['haskell', 'haskell-4way'],
    'ghc -O0 -outputdir $Dhs $AHaskellSort.hs -o $Dhaskell_sort',
    '$Dhaskell_sort'
  ],
  ['Erlang', ['erlang'], '', 'escript $Aerlang_sort.escript'],
  ['R', ['r'], '', 'Rscript $Ar_sort.R'],
  ['Julia', ['julia', 'julia-1.12', 'julia-1.10', 'julia-1.8'], '', 'julia $Ajulia_sort.jl'],
  ['Nim', ['nim'], 'nim c -d:release --hints:off --nimcache:$Dnim -o:$Dnim_sort $Anim_sort.nim', '$Dnim_sort'],
  ['D', ['d'], 'ldc2 -O -release -od=$Ddo -of=$Dd_sort $Ad_sort.d', '$Dd_sort'],
  ['D, stable', ['d-stable'], 'ldc2 -O -release -od=$Ddo -of=$Dd_sort $Ad_sort.d', '$Dd_sort stable'],
  ['Crystal', ['crystal'], 'crystal build --release $Acrystal_sort.cr -o $Dcrystal_sort', '$Dcrystal_sort'],
  [
    'Crystal, unstable',
    ['crystal-unstable'],
    'crystal build --release $Acrystal_sort.cr -o $Dcrystal_sort',
    '$Dcrystal_sort unstable'
  ],
  ['Hare', ['hare'], 'hare build -o $Dhare_sort $Ahare_sort.ha', '$Dhare_sort'],
  ['Guile, vector', ['glibc-quick'], '', 'guile --no-auto-compile $Aguile_sort.scm vector'],
  ['Guile, list', ['guile-list'], '', 'guile --no-auto-compile $Aguile_sort.scm list'],
  ['Racket', ['racket'], '', 'racket $Aracket_sort.rkt'],
  ['Chez Scheme', ['chez'], '', 'chezscheme --script $Achez_sort.ss'],
  ['CHICKEN Scheme', ['guile-list'], '', 'csi -s $Achicken_sort.scm'],
  ['SBCL, vector', ['heapsort-clrs'], '', 'sbcl --script $Alisp_sort.lisp vector'],
  ['SBCL, vector, stable', ['jsc-2023'], '', 'sbcl --script $Alisp_sort.lisp stable-vector'],
  ['SBCL, list', ['sbcl-list'], '', 'sbcl --script $Alisp_sort.lisp list'],
  ['Emacs', ['cpython-3.11'], '', 'emacs --batch -l $Aemacs_sort.el $Dprobes.txt 2> /dev/null'],
  ['SQLite', ['sqlite'], '', 'python3 $Asqlite_sort.py'],
  ['SWI-Prolog', ['glibc'], '', 'swipl $Aprolog_sort.pl'],
  ['Free Pascal', ['freepascal'], 'fpc -O1 -o$Dpascal_sort -FU$D $Apascal_sort.pas', '$Dpascal_sort'],
  ['gawk', ['glibc'], '', 'gawk -f $Aawk_sort.awk'],
  [
    'Vim',
    ['glibc'],
    '',
    'vim --version > /dev/null; PROBES=$Dprobes.txt TRACES=$Dvim.txt vim -u NONE -N -es -S $Avim_sort.vim; cat $Dvim.txt'
  ],
  ['Raku', ['raku'], '', 'raku $Araku_sort.raku'],
  [
    'GLib, list',
    ['glib-list'],
    'cc -O1 -w $Aglib_sort.c -o $Dglib_sort $(pkg-config --cflags --libs glib-2.0)',
    '$Dglib_sort list'
  ],
  [
    'GLib, array',
    ['glibc'],
    'cc -O1 -w $Aglib_sort.c -o $Dglib_sort $(pkg-config --cflags --libs glib-2.0)',
    '$Dglib_sort array'
  ],
  ['Swift', ['swift'], 'swiftc -O $Aswift_sort.swift -o $Dswift_sort', '$Dswift_sort']
];
const B = SD.battery(seed);
fs.writeFileSync(D + 'probes.txt', SD.probesText(B));
const fill = (c) => c.replace(/\$A/g, A).replace(/\$D/g, D),
  run = (c) => spawnSync('sh', ['-c', c], { maxBuffer: 1 << 30, encoding: 'utf8' });
const built = new Map();
let good = 0,
  bad = 0,
  no = 0;
if (keep) fs.mkdirSync(keep, { recursive: true });
for (const [name, want, build, cmd] of LIST) {
  if (!pat.test(name)) continue;
  const tool = (build || cmd).split(' ')[0];
  if (run('command -v ' + tool).status) {
    no++;
    console.log('-     ' + name.padEnd(24) + tool + ' is not installed');
    continue;
  }
  if (build) {
    if (!built.has(build)) built.set(build, run(fill(build)));
    const b = built.get(build);
    if (b.status) {
      no++;
      console.log(
        '-     ' + name.padEnd(24) + 'does not build: ' + (b.stderr || b.stdout).trim().split('\n')[0].slice(0, 90)
      );
      continue;
    }
  }
  const t = run(fill(cmd) + ' < ' + D + 'probes.txt');
  if (t.status) {
    no++;
    console.log('-     ' + name.padEnd(24) + 'does not run: ' + (t.stderr || '').trim().split('\n')[0].slice(0, 90));
    continue;
  }
  if (keep) fs.writeFileSync(path.join(keep, name.replace(/[^A-Za-z0-9+.]+/g, '-') + '.txt'), t.stdout);
  let R;
  try {
    const T = SD.parseTraces(t.stdout);
    if (T.name !== B.name) throw new Error('battery ' + T.name);
    R = SD.detect(B, T.traces);
  } catch (e) {
    bad++;
    console.log('WRONG ' + name.padEnd(24) + e.message);
    continue;
  }
  const got = R.exact.map((s) => s.entry.id),
    ok = got.length === 1 && want.includes(got[0]);
  if (ok) good++;
  else bad++;
  console.log(
    (ok ? 'ok    ' : 'WRONG ') +
      name.padEnd(24) +
      SD.verdict(R).title +
      (ok ? '' : '   [' + R.level + '] expected ' + want.join(' or '))
  );
}
console.log('\n' + good + ' right, ' + bad + ' wrong, ' + no + ' not tested here (battery ' + B.name + ')');
fs.rmSync(D, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
