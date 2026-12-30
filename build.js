#!/usr/bin/env node
/* Puts together what is published, in dist/:
 *   index.html   the detector as a single page, made of src/, page/ and adapters/
 *   gadget.js    the small card for other pages, made of gadget/
 *   licenses.txt the copyright notices and licenses of the ports
 *   page.png     the picture of the page that others show with a link to it */
const fs = require('fs'),
  path = require('path'),
  SD = require('./src/all.js');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const IO = ' < probes.txt > traces.txt';
const ADAPTERS = [
  ['python_sort.py', 'Python: list.sort', 'python3 python_sort.py' + IO],
  ['numpy_sort.py', 'NumPy: sort', 'python3 numpy_sort.py stable' + IO],
  ['javascript_sort.js', 'JavaScript: Node.js, Bun', 'node javascript_sort.js' + IO],
  ['JavaSort.java', 'Java: Arrays.sort', 'java JavaSort.java' + IO],
  ['c_sort.c', 'C: qsort', 'cc -O1 c_sort.c -o c_sort && ./c_sort' + IO],
  [
    'cpp_sort.cpp',
    'C++: std::sort, std::stable_sort',
    'c++ -O1 -std=c++20 cpp_sort.cpp -o cpp_sort && ./cpp_sort sort' + IO
  ],
  ['rust_sort.rs', 'Rust: sort_by, sort_unstable_by', 'rustc -O rust_sort.rs && ./rust_sort' + IO],
  ['go_sort.go', 'Go: slices.SortFunc', 'go run go_sort.go' + IO],
  ['csharp/Program.cs', 'C#: List.Sort, LINQ', 'dotnet run' + IO],
  ['swift_sort.swift', 'Swift: sort(by:)', 'swiftc -O swift_sort.swift && ./swift_sort' + IO],
  ['hare_sort.ha', 'Hare: sort::sort', 'hare run hare_sort.ha' + IO],
  ['ruby_sort.rb', 'Ruby: sort', 'ruby ruby_sort.rb' + IO],
  ['php_sort.php', 'PHP: usort', 'php php_sort.php' + IO],
  ['perl_sort.pl', 'Perl: sort', 'perl perl_sort.pl' + IO],
  ['lua_sort.lua', 'Lua: table.sort', 'lua lua_sort.lua' + IO],
  ['tcl_sort.tcl', 'Tcl: lsort', 'tclsh tcl_sort.tcl' + IO],
  ['HaskellSort.hs', 'Haskell: sortBy', 'ghc HaskellSort.hs && ./HaskellSort' + IO],
  ['ocaml_sort.ml', 'OCaml: List.sort, Array.sort', 'ocaml ocaml_sort.ml list' + IO],
  ['erlang_sort.escript', 'Erlang: lists:sort', 'escript erlang_sort.escript' + IO],
  ['r_sort.R', 'R: sort of objects with a class', 'Rscript r_sort.R' + IO],
  ['julia_sort.jl', 'Julia: sort', 'julia julia_sort.jl' + IO],
  ['wolfram_sort.wls', 'Wolfram Language: Sort', 'wolframscript -file wolfram_sort.wls probes.txt > traces.txt'],
  ['nim_sort.nim', 'Nim: sort', 'nim r -d:release nim_sort.nim' + IO],
  ['d_sort.d', 'D: sort', 'ldc2 -O -release d_sort.d && ./d_sort' + IO],
  ['crystal_sort.cr', 'Crystal: sort', 'crystal run --release crystal_sort.cr' + IO],
  ['guile_sort.scm', 'Guile: sort', 'guile guile_sort.scm list' + IO],
  ['racket_sort.rkt', 'Racket: sort', 'racket racket_sort.rkt' + IO],
  ['chez_sort.ss', 'Chez Scheme: sort', 'chez --script chez_sort.ss' + IO],
  ['chicken_sort.scm', 'CHICKEN Scheme: sort', 'csi -s chicken_sort.scm' + IO],
  ['lisp_sort.lisp', 'Common Lisp (SBCL): sort', 'sbcl --script lisp_sort.lisp vector' + IO],
  ['emacs_sort.el', 'Emacs Lisp: sort', 'emacs --batch -l emacs_sort.el probes.txt > traces.txt'],
  ['prolog_sort.pl', 'Prolog (SWI): predsort', 'swipl prolog_sort.pl' + IO],
  ['pascal_sort.pas', 'Free Pascal: TList.Sort', 'fpc -O1 pascal_sort.pas && ./pascal_sort' + IO],
  ['raku_sort.raku', 'Raku: sort', 'raku raku_sort.raku' + IO],
  ['awk_sort.awk', 'awk (gawk): asort', 'gawk -f awk_sort.awk' + IO],
  ['vim_sort.vim', 'Vim: sort()', 'PROBES=probes.txt TRACES=traces.txt vim -u NONE -N -es -S vim_sort.vim'],
  ['sqlite_sort.py', 'SQLite: ORDER BY', 'python3 sqlite_sort.py' + IO],
  [
    'glib_sort.c',
    'GLib: g_list_sort, g_array_sort',
    'cc -O1 glib_sort.c -o glib_sort $(pkg-config --cflags --libs glib-2.0) && ./glib_sort list' + IO
  ],
  ['kuroko_sort.krk', 'Kuroko: list.sort', 'kuroko kuroko_sort.krk probes.txt > traces.txt']
].map(([file, name, run]) => ({ file: file, name: name, run: run, code: read('adapters/' + file) }));
const EXAMPLES = fs
  .readdirSync(path.join(__dirname, 'page/examples'))
  .sort()
  .map((f) => {
    const s = read('page/examples/' + f),
      i = s.indexOf('\n');
    return { name: /^\/\/ name: (.*)/.exec(s)[1], code: s.slice(i + 1) };
  });
const json = (x) => JSON.stringify(x).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--'),
  core = SD.modules.map((m) => read('src/' + m + '.js')).join('\n');
if (/<\/script|<!--/i.test(core + read('page/page.js') + read('page/worker.js')))
  throw new Error('a script must not contain </script');
const B = SD.battery(1),
  WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six'],
  N = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
  open = SD.library.filter((e) => !e.real).length,
  about = JSON.parse(read('package.json'));
const fill = {
  CSS: read('page/page.css'),
  LOGO: read('page/logo.svg').trim(),
  MEMORIAL: read('page/memorial.html'),
  LIMITS: read('page/limits.html').trimEnd(),
  CORE: core,
  WORKER: read('page/worker.js'),
  DATA: 'const DATA = ' + json({ adapters: ADAPTERS, examples: EXAMPLES }) + ';',
  PAGE: read('page/page.js'),
  HOME: about.homepage,
  REPO: about.repository,
  VERSION: about.version,
  COUNT: SD.library.length,
  POLICIES: SD.policies.list.length,
  PROBES: B.probes.length,
  LONGEST: N(Math.max(...B.probes.map((p) => p.keys.length))),
  TIES: B.probes.filter((p) => new Set(p.keys).size < p.keys.length).length,
  LEAST: JSON.parse(read('eval/results/pairs.json'))[0].fewestDifferingProbes,
  CHECKED: open
    ? 'All but ' + (WORDS[open] || open) + ' were compared with the original, question by question.'
    : 'Every one was compared with its original, question by question' +
      SD.library
        .filter((e) => /by a hash/.test(e.real))
        .map((e) => '; ' + e.name + ' by a hash of all questions')
        .join('') +
      '.'
};
let html = read('page/page.html');
for (const pass of [1, 2]) html = html.replace(/\{\{([A-Z]+)\}\}/g, (m, k) => (k in fill ? String(fill[k]) : m));
const left = /\{\{[A-Z]+\}\}/.exec(html);
if (left) throw new Error('nothing to put in for ' + left[0]);
const DIST = path.join(__dirname, 'dist');
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), html);
/* in ASCII, so that it also works in pages that do not say how they are encoded */
const ascii = (s) => s.replace(/[^\0-\x7f]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
fs.writeFileSync(path.join(DIST, 'gadget.js'), ascii(read('gadget/check.js') + read('gadget/gadget.js')));
fs.writeFileSync(path.join(DIST, 'licenses.txt'), require('./tools/sources.js').notices());
fs.copyFileSync(path.join(__dirname, 'docs/page.png'), path.join(DIST, 'page.png'));
console.log(
  `dist/index.html: ${Math.round(html.length / 1024)} kB, ${fill.COUNT} known sorts, ` +
    `${ADAPTERS.length} languages, ${EXAMPLES.length} examples\ndist/gadget.js`
);
