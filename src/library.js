/* The library: the sorts that the detector knows by name. Every entry is a port that asks the same questions in the
 * same order as the original.
 *   id, group   group: powersort, timsort, merge, quick, heap, other, textbook
 *   name, of    what it is, and who uses it. Products whose sorts ask the same questions share an entry
 *   how         what kind of sort it is
 *   sort        the port
 *   small       a list of { most, sort, why }: for up to `most` elements the original may also ask like this
 *   real        what the port was compared with, question by question (eval/originals.md); null: written from the
 *               source code alone
 *   url         the source code of the program
 *   port        null: the port follows this source code, and is under its license. Otherwise where it comes from:
 *               'general'    one of the general sorts of the detector, with the right settings
 *               'method'     written from a description of the method (described.js)
 *               'questions'  written from the questions that it asks
 *               an id        the port of this other entry, with other settings */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    T = SD.tim,
    M = SD.merge,
    H = SD.heap,
    Q = SD.quick,
    U = SD.rust,
    W = SD.power,
    X = SD.lang,
    O = SD.others,
    D = SD.described,
    C = SD.copyleft || {},
    F = SD.families;
  const L = (SD.library = []);
  const add = (id, group, name, of, how, sort, o) => {
    if (!sort) return; // its file in copyleft/ is not there
    L.push(
      Object.assign(
        {
          id: id,
          group: group,
          name: name,
          of: of,
          how: how,
          sort: sort,
          small: null,
          real: null,
          url: null,
          port: null
        },
        o
      )
    );
  };
  /* the commits at which the sources were read (29 December 2026), for all files that are named as they are on the main
   * branch. Links to a branch would show another file one day */
  const READ = {
    'apple-oss-distributions/Libc': '71bbe350ab79eef58113991d817ccc6165061a64',
    'AssemblyScript/assemblyscript': '14096d0aff9f941a0fa3f88556afa6c28dd358c6',
    'bellard/quickjs': 'f0fd61a8dcbd85ab6cacd6fb48bef919c0bb6930',
    'cisco/ChezScheme': 'e708238e1f2f95f299c46d9ab4122e6532b3ac05',
    'crystal-lang/crystal': 'e984692295b56de0313c46caa526d7a051a7765d',
    'dart-lang/sdk': '490f562dca4c400db9ebcd1bec71244cd1bf1cc7',
    'dlang/phobos': 'b38290e0ddf350147933a3ff935e5b5ddc2927d4',
    'dotnet/runtime': '79a345a8c325c130b132337f05533679ca3f23c5',
    'erlang/otp': '1e6efc923178b325414e23094f1a87053c28c5a1',
    'facebook/hermes': '47cd5e23aeb8ced143960ab23da50102d8b61a45',
    'fpc/FPCSource': '91a1f86c9ae35f782f513f8b7978dc08e7a102aa',
    'freebsd/freebsd-src': '1061b973722647cfa0f9d243af2313760b9b9059',
    'gcc-mirror/gcc': 'd216007aea13db68c267e081030d5dd59e567065',
    'ghc/ghc': '6261c783d79e69bddc815dbdb1ed455d9849d551',
    'GNOME/glib': '3bf410cbd8575c6f6d166c21e06151f4712d45dd',
    'golang/go': 'ee21fd91dd7bcba7447da95211a5410139bcf537',
    'JuliaLang/julia': '8b19dab3b1384ad50b0646ca0cd56cf807cd11f1',
    'kevin-wayne/algs4': 'ad3d5c4ddde295e7a9ad5550b76fb5dceced264a',
    'kraj/uClibc': 'ca1c74d67dd115d059a875150e10b8560a9c35a8',
    'kuroko-lang/kuroko': '50e45b4ad9756c5ab96af0b9b8fdffde4e0e404c',
    'llvm/llvm-project': 'c430cd6cb40c73b06088b669129fa28bd045ff00',
    'lua/lua': 'febad3d2559631411aaa9916597617ed5a76a185',
    'luau-lang/luau': '658989e5a686c2983fc47bbf28c20a4733aef232',
    'microsoft/STL': '7581ffdf333eb8d85f5daf254687a0cc332f9336',
    'mozilla-firefox/firefox': '9975a48108caefa3dcf47a16051709f4f54144ce',
    'NetBSD/src': '75e7fd7ec56e8c81b41ef0b692a99817513b1c63',
    'nim-lang/Nim': 'd2dbaa9297a496fa7941c950f1a638b305565d5c',
    'NixOS/nix': 'f9d3391f588f2b77a7b57d692d082b464d60cf91',
    'numpy/numpy': 'efdf876af4f9f7d994d42682d94496118dcec0eb',
    'ocaml/ocaml': 'a90e4f531651f6e6c4b99003d410f522054f49a7',
    'openbsd/src': '198dd75a88ba3c6195ec9f158c7aa1c27668d99b',
    'openjdk/jdk': 'c52c4f88544f73fc7be1a87ea964603bcba28a73',
    'openjdk/jdk8u': '6600b275d35eca9bee9c8a2ddcbbc09046649e5b',
    'orlp/pdqsort': 'b1ef26a55cdb60d236a5cb199c4234c704f46726',
    'Perl/perl5': '8c080933ef0ec046560e2ba6aec13cf9cd4efc74',
    'php/php-src': 'ab070c93432b19b126d059ee44a4ffe7bc6a1e23',
    'postgres/postgres': 'bd97ae1a9c2a3ac788eeb2c432009e1501f29af4',
    'python/cpython': '6a4664fbaf1448e9e911a2fe5f977bbbc2735d32',
    'racket/racket': '8a086c84dd33ff45cd891168d87b6749433e9dfa',
    'rakudo/rakudo': 'fe20bcf1e4ab8a2802038c6f93c7e9970873a105',
    'ruby/ruby': '941f90bf958f3523db9332989d027415081d9801',
    'rust-lang/rust': '2240167be8803e820be954dd77ea5e21c407fc85',
    'sbcl/sbcl': '54512ad781211092bbecc92f36c2ac38d1f1645c',
    'sebawild/powersort': '1d078b6be9023e134c4f8f6de88e2406dc681e89',
    'sqlite/sqlite': '66878eef24b17f14a0cb61306ce3edf639a06e0c',
    'svaarala/duktape': '3afa016bbe6eb13418fba6eaca003c660bc4c241',
    'swiftlang/swift': '6228f6664b2322eb531f7f50b416650618600585',
    'tcltk/tcl': '9b23fd9d778ebdcea0487d9b5b63c5f62cd52347',
    'timsort/cpp-TimSort': '3f5ebd06264297b8a754ac14b2ba9bad85b8c651',
    'torvalds/linux': 'ec4bfec84a86f7dc056c3d44d7bf27e394e2c2d7',
    'v8/v8': '503741189f6b613c08f103ac60798274cfb2be07',
    'wch/r-source': '20570257b56d89606ae7c3ea1ef9eaf1680feac5',
    'WebKit/WebKit': '06bd6249108d17f748d2f0255d7322febbb2b74c',
    'wine-mirror/wine': '4b6832c74120862389b8a273a68a00efd1fbc288',
    'ziglang/zig': '18ce961fca33704095d3d09ddbc34703164812d0',
    'zloirock/core-js': '5bba7b3d14b73031fb71a58ad1abac3a0ccf2b08'
  };
  const gh = (repo, path) => 'https://github.com/' + repo + '/blob/' + path.replace(/^main\//, READ[repo] + '/');
  const linearRL = (a, cmp) => M.insertion(a, 0, a.length, M.right(cmp)),
    hot = 'once the JIT compiler has replaced the sorting of short arrays';
  const PY = 'python/cpython',
    RUN = 'binary insertion sort up to the minimum run length, merging with galloping';

  /* ================================================================ Powersort */
  add(
    'cpython-3.15',
    'powersort',
    'CPython 3.15',
    ['CPython 3.15: list.sort, sorted'],
    'Powersort. Minimum runs of 32 to 64 that change from run to run, descending runs may contain equal elements, ' +
      RUN,
    T.listsort({ minrun: 'next', count: T.countRunEq, policy: 'power' }),
    { real: 'CPython 3.15.0b4, 3.15.3, 3.16.0a3', url: gh(PY, '3.15/Objects/listobject.c') }
  );
  add(
    'cpython-3.13',
    'powersort',
    'CPython 3.13 and 3.14',
    ['CPython 3.13, 3.14: list.sort, sorted'],
    'Powersort. Descending runs may contain equal elements, ' + RUN,
    T.listsort({ minrun: 'cpython', count: T.countRunEq, policy: 'power' }),
    { real: 'CPython 3.13, 3.14', url: gh(PY, '3.14/Objects/listobject.c') }
  );
  add(
    'cpython-3.11',
    'powersort',
    'CPython 3.11 and 3.12, PyPy, Emacs',
    [
      'CPython 3.11, 3.12: list.sort, sorted',
      'PyPy 7.3.11 and later: list.sort, sorted',
      'GNU Emacs 29 and later: sort'
    ],
    'Powersort, ' + RUN,
    T.listsort({ minrun: 'cpython', policy: 'power' }),
    { real: 'CPython 3.11, 3.12, PyPy 3.8, 3.10, 3.11, GNU Emacs 29.3', url: gh(PY, '3.12/Objects/listobject.c') }
  );
  add(
    'v8',
    'powersort',
    'V8 since 2026: Chrome, Node.js',
    ['Array.prototype.sort in V8 14.9 and later: Chrome 149 and later, Node.js 27'],
    'Powersort. Minimum runs of 32 to 64 that change from run to run, up to 15 or 16 elements binary insertion sort, ' +
      RUN,
    T.listsort({ minrun: 'next', policy: 'power', tiny: 15 }),
    {
      small: [
        { most: 16, sort: linearRL, why: hot },
        { most: 16, sort: T.listsort({ minrun: 'next', policy: 'power', tiny: 16 }), why: null }
      ],
      real: 'Chrome 159, 161, Node.js 27.0.0 alpha',
      url: gh('v8/v8', 'main/third_party/v8/builtins/array-sort.tq')
    }
  );
  add(
    'jsc',
    'powersort',
    'JavaScriptCore 2026: Safari, Bun',
    ['Array.prototype.sort in WebKit 26.6, Bun 1.4 and 1.5'],
    'Powersort without lengthening every run: only runs of up to 8 elements are filled up to 64; merging with galloping, always from the left',
    T.webkit({ count: T.countRun, merge: T.mergeWebKit }),
    {
      small: [{ most: 16, sort: linearRL, why: hot }],
      real: 'WebKit 26.6, 27.2, Bun 1.4.0, 1.5.0',
      url: gh('WebKit/WebKit', 'main/Source/JavaScriptCore/runtime/StableSort.h')
    }
  );
  add(
    'jsc-typed',
    'powersort',
    'JavaScriptCore 2026, typed arrays',
    ['typed arrays in WebKit 26.6, Bun 1.4 and 1.5'],
    'Powersort; only runs of up to 8 elements are filled up to 64; merging element by element',
    T.webkit({ count: T.countRun, merge: T.mergeLinear }),
    {
      real: 'WebKit 26.6, 27.2, Bun 1.4.0, 1.5.0',
      url: gh('WebKit/WebKit', 'main/Source/JavaScriptCore/runtime/StableSort.h')
    }
  );
  add(
    'jsc-2025',
    'powersort',
    'JavaScriptCore: 2025, Bun 1.3',
    ['Array.prototype.sort in WebKitGTK 2.48 to 2.52 (Safari 18.4 to 26), Bun 1.3 (also typed arrays)'],
    'Powersort on runs that go up; only runs of up to 8 elements are filled up to 64; merging element by element',
    T.webkit({ count: T.countUp, merge: T.mergeLinear }),
    { real: 'Bun 1.3.0', url: gh('WebKit/WebKit', 'webkitgtk-2.48.0/Source/JavaScriptCore/runtime/StableSort.h') }
  );
  add(
    'numpy-2.6',
    'powersort',
    'NumPy 2.6',
    ['NumPy 2.6: np.sort(a, kind="stable") of an object array'],
    'Powersort. Minimum runs of 32 to 64, linear insertion sort, merging element by element after skipping what is in place at both ends',
    W.numpy({ limit: 64, policy: 'power' }),
    { real: 'NumPy 2.6.0', url: gh('numpy/numpy', 'main/numpy/_core/src/npysort/timsort.hpp') }
  );
  add(
    'driftsort',
    'powersort',
    'Rust: driftsort',
    ['Rust 1.81 and later: slice::sort of types that can be copied'],
    'Driftsort: Powersort’s merge policy on runs, where unsorted stretches are put off and sorted with a stable quicksort',
    U.stable('plain'),
    {
      real: 'Rust 1.81, 1.100, 1.103 nightly',
      url: gh('rust-lang/rust', 'main/library/core/src/slice/sort/stable/drift.rs')
    }
  );
  add(
    'driftsort-large',
    'powersort',
    'Rust: driftsort for large elements',
    ['Rust 1.81 and later: slice::sort of large types'],
    'Driftsort with binary-merge small sorts instead of sorting networks',
    U.stable('large'),
    { real: 'Rust 1.100', url: gh('rust-lang/rust', 'main/library/core/src/slice/sort/stable/drift.rs') }
  );
  add(
    'driftsort-cell',
    'powersort',
    'Rust: driftsort for types with interior mutability',
    ['Rust 1.81 and later: slice::sort of types that contain a Cell or that must be dropped'],
    'Driftsort with insertion sort as the small sort',
    U.stable('cell'),
    { real: 'Rust 1.100', url: gh('rust-lang/rust', 'main/library/core/src/slice/sort/stable/drift.rs') }
  );
  add(
    'kuroko',
    'powersort',
    'Kuroko',
    ['Kuroko: list.sort'],
    'Powersort without a minimum run length, merging element by element from the side of the shorter run',
    W.kuroko,
    { real: 'Kuroko 1.5.0rc2', url: gh('kuroko-lang/kuroko', 'main/src/obj_list.c') }
  );
  add(
    'hare',
    'powersort',
    'Hare',
    ['Hare: sort::sort'],
    'Powersort for 256 elements and more, binary insertion sort below; merging element by element',
    C.hare,
    { real: 'Hare, December 2026', url: 'https://git.sr.ht/~sircmpwn/hare/tree/master/item/sort/sort.ha' }
  );
  add(
    'assemblyscript',
    'powersort',
    'AssemblyScript',
    ['AssemblyScript: Array#sort'],
    'Powersort for more than 48 elements, insertion sort that inserts two elements at a time, bitonic merging',
    W.assemblyscript(false),
    { real: 'AssemblyScript 0.28.21', url: gh('AssemblyScript/assemblyscript', 'main/std/assembly/util/sort.ts') }
  );
  add(
    'assemblyscript-small',
    'powersort',
    'AssemblyScript, compiled for size',
    ['AssemblyScript with shrink level 1 or 2: Array#sort'],
    'Powersort for more than 48 elements, linear insertion sort, bitonic merging',
    W.assemblyscript(true),
    { real: 'AssemblyScript 0.28.21 -Oz', url: gh('AssemblyScript/assemblyscript', 'main/std/assembly/util/sort.ts') }
  );
  add(
    'powersort-cpp',
    'powersort',
    'Powersort, C++ reference',
    ['github.com/sebawild/powersort: powersort with COPY_BOTH'],
    'Powersort. Minimum runs of 24, linear insertion sort, merging element by element',
    W.wild('basic'),
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/powersort.h') }
  );
  add(
    'powersort-cpp-smaller',
    'powersort',
    'Powersort, C++ reference, copying the smaller run',
    ['github.com/sebawild/powersort: powersort with COPY_SMALLER'],
    'Powersort. Minimum runs of 24, linear insertion sort, merging element by element from the side of the shorter run',
    W.wild('half'),
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/powersort.h') }
  );
  add(
    'powersort-cpp-bitonic',
    'powersort',
    'Powersort, C++ reference, bitonic merging',
    ['github.com/sebawild/powersort: powersort with UNSTABLE_BITONIC_MERGE'],
    'Powersort. Minimum runs of 24, linear insertion sort, bitonic merging',
    W.wild('bitonic'),
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/powersort.h') }
  );
  add(
    'powersort-4way',
    'powersort',
    '4-way Powersort, C++ reference',
    ['github.com/sebawild/powersort: powersort_4way with GENERAL_BY_STAGES'],
    'Multiway Powersort: powers to the base of 4, merges up to four runs at once with a tournament tree',
    W.wild4,
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/powersort_4way.h') }
  );
  add(
    'peeksort-cpp',
    'powersort',
    'Peeksort, C++ reference',
    ['github.com/sebawild/powersort: peeksort'],
    'Peeksort: top down, cuts at the end of the run in the middle; insertion sort up to 24 elements',
    W.peek({ cut: 24 }),
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/peeksort.h') }
  );
  add(
    'peeksort-nix',
    'powersort',
    'Nix: Peeksort',
    ['Nix: builtins.sort'],
    'Peeksort: top down, cuts at the end of the run in the middle; insertion sort up to 16 elements',
    W.nix,
    { real: 'Nix sort.hh', url: gh('NixOS/nix', 'main/src/libutil/include/nix/util/sort.hh') }
  );

  /* ================================================================ Timsort */
  add(
    'cpython-3.10',
    'timsort',
    'CPython until 3.10, V8 until 2026',
    [
      'CPython 2.7.10 to 2.7.18 and 3.4.4 to 3.10: list.sort, sorted',
      'Array.prototype.sort in V8 7.0 to 14.8: Chrome 70 to 148, Node.js 11 to 26'
    ],
    'Timsort with four stack rules, ' + RUN,
    T.listsort({ minrun: 'cpython', policy: 'tim4' }),
    {
      small: [{ most: 7, sort: (a, cmp) => T.binaryInsertion(a, 0, a.length, 0, cmp), why: hot }],
      real: 'CPython 3.8, 3.10, Node.js 11 to 26',
      url: gh(PY, '3.10/Objects/listobject.c')
    }
  );
  add(
    'cpython-3.4',
    'timsort',
    'CPython until 2015',
    ['CPython 2.3 to 2.7.9 and 3.0 to 3.4.3: list.sort, sorted'],
    'Timsort with three stack rules, as before the mistake in its invariant was found in 2015, ' + RUN,
    T.listsort({ minrun: 'cpython', policy: 'tim3' }),
    { real: 'CPython 3.4.2', url: gh(PY, 'v3.4.2/Objects/listobject.c') }
  );
  add(
    'java',
    'timsort',
    'Java since 11',
    [
      'Java 11 and later: Arrays.sort(T[], Comparator), List.sort, Collections.sort',
      'Kotlin, Scala, Groovy and Clojure on the JVM',
      'npm: timsort, array-timsort'
    ],
    'Timsort with four stack rules, minimum runs of 16 to 32, ' + RUN,
    T.listsort({ minrun: 'java', policy: 'tim4', javaArgs: true }),
    {
      port: 'cpython-3.10',
      real: 'OpenJDK 21, npm timsort and array-timsort',
      url: gh('openjdk/jdk', 'main/src/java.base/share/classes/java/util/TimSort.java')
    }
  );
  add(
    'java-8',
    'timsort',
    'Java 7 to 10',
    ['Java 7 to 10: Arrays.sort(T[], Comparator), List.sort, Collections.sort'],
    'Timsort with three stack rules, minimum runs of 16 to 32, ' + RUN,
    T.listsort({ minrun: 'java', policy: 'tim3', javaArgs: true }),
    {
      port: 'cpython-3.4',
      real: 'OpenJDK 8',
      url: gh('openjdk/jdk8u', 'main/jdk/src/share/classes/java/util/TimSort.java')
    }
  );
  add(
    'numpy-2.5',
    'timsort',
    'NumPy until 2.5',
    ['NumPy 1.17 to 2.5: np.sort(a, kind="stable") of an object array'],
    'Timsort with four stack rules, minimum runs of 8 to 16, linear insertion sort, merging element by element after skipping what is in place at both ends. Asks x < y and, if that is false, also y < x',
    W.numpy({ cmp3: true, first: true, limit: 16, policy: 'tim4' }),
    { real: 'NumPy 2.3.5, 2.4.0, 2.5.0', url: gh('numpy/numpy', 'v2.4.0/numpy/_core/src/npysort/timsort.cpp') }
  );
  add(
    'rust-1.80',
    'timsort',
    'Rust 1.69 to 1.80',
    ['Rust 1.69 to 1.80: slice::sort'],
    'Timsort’s stack rules, up to 20 elements insertion sort, runs of at least 10, merging element by element',
    U.oldStable(false),
    { real: 'Rust 1.69, 1.70, 1.71, 1.80', url: gh('rust-lang/rust', '1.80.1/library/core/src/slice/sort.rs') }
  );
  add(
    'rust-1.68',
    'timsort',
    'Rust until 1.68',
    ['Rust until 1.68: slice::sort'],
    'Timsort’s stack rules from the right end to the left, up to 20 elements insertion sort, runs of at least 10, merging element by element',
    U.oldStable(true),
    { real: 'Rust 1.55, 1.60, 1.67, 1.68', url: gh('rust-lang/rust', '1.55.0/library/alloc/src/slice.rs') }
  );
  add(
    'crystal',
    'timsort',
    'Crystal',
    ['Crystal: Array#sort, Slice#sort'],
    'Timsort’s stack rules from the right end to the left, runs of at least 10; a run that goes up ends at equal elements',
    X.crystal,
    { real: 'Crystal 1.11.2', url: gh('crystal-lang/crystal', 'main/src/slice/sort.cr') }
  );
  add(
    'swift',
    'timsort',
    'Swift 5 and 6',
    ['Swift 5 and later: sort(by:), sorted(by:)'],
    'Timsort’s stack rules, linear insertion sort, merging element by element from the side of the shorter run',
    X.swift,
    { real: 'Swift 6.0.3', url: gh('swiftlang/swift', 'main/stdlib/public/core/Sort.swift') }
  );
  add(
    'd-stable',
    'timsort',
    'D, stable',
    ['D: sort!(less, SwapStrategy.stable)'],
    'Timsort with four stack rules; up to 128 elements binary insertion sort; minimum runs of 33 to 64',
    X.dStable,
    { real: 'LDC 1.36 (Phobos 2.106)', url: gh('dlang/phobos', 'main/std/algorithm/sorting.d') }
  );
  add(
    'cpp-timsort',
    'timsort',
    'cpp-TimSort',
    ['github.com/timsort/cpp-TimSort 1.3, 2.1, 3.0: gfx::timsort'],
    'Timsort with four stack rules, minimum runs of 32 to 64; its galloping threshold falls to 1 after the first merge',
    W.gfx({ minrun: 'cpython' }),
    { real: 'cpp-TimSort 1.3.0, 2.1.0, 3.0.1', url: gh('timsort/cpp-TimSort', 'main/include/gfx/timsort.hpp') }
  );
  add(
    'cpp-timsort-2.0',
    'timsort',
    'cpp-TimSort 1.0 and 2.0',
    ['github.com/timsort/cpp-TimSort 1.0, 2.0: gfx::timsort'],
    'Timsort with four stack rules, minimum runs of 16 to 32; its galloping threshold falls to 1 after the first merge',
    W.gfx({ minrun: 'java' }),
    { real: 'cpp-TimSort 1.0.0, 2.0.0', url: gh('timsort/cpp-TimSort', 'v2.0.0/include/gfx/timsort.hpp') }
  );
  add(
    'cpp-timsort-old',
    'timsort',
    'cpp-TimSort before 1.0',
    ['github.com/sebawild/powersort: timsort'],
    'Timsort with four stack rules, minimum runs of 16 to 32; asks some questions in both directions',
    W.gfx({ minrun: 'java', old: true }),
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/timsort.h') }
  );
  add(
    'trotsort',
    'timsort',
    'Trotsort',
    ['github.com/sebawild/powersort: trotsort'],
    'Timsort without galloping: four stack rules, minimum runs of 16 to 32, linear insertion sort',
    W.trot(false),
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/trotsort.h') }
  );
  add(
    'trotsort-binary',
    'timsort',
    'Trotsort with binary insertion',
    ['github.com/sebawild/powersort: trotsort with binary insertion sort'],
    'Timsort without galloping: four stack rules, minimum runs of 16 to 32, binary insertion sort',
    W.trot(true),
    { real: 'sebawild/powersort', url: gh('sebawild/powersort', 'main/src/sorts/trotsort.h') }
  );

  /* ================================================================ other merge sorts */
  add(
    'glibc',
    'merge',
    'glibc qsort, V8’s typed arrays',
    [
      'glibc: qsort, qsort_r',
      'Ruby on glibc: sort with a block, sort_by',
      'typed arrays in V8: Chrome, Node.js 12 and later',
      'gawk on glibc: asort',
      'GLib: g_array_sort',
      'SWI-Prolog: predsort',
      'Vim on glibc: sort() with a function, after one question in advance'
    ],
    'Merge sort from the top down, without a cutoff',
    M.glibc,
    {
      port: 'general',
      real: 'glibc 2.39, Ruby 3.3, Node.js 12 to 26, gawk 5.2, GLib 2.80, SWI-Prolog 9.0, Vim 9.1',
      url: 'https://sourceware.org/git/?p=glibc.git;a=blob;f=stdlib/qsort.c'
    }
  );
  add(
    'java-legacy',
    'merge',
    'Java’s legacy merge sort',
    ['Java until 6: Arrays.sort(Object[], Comparator)', 'later with -Djava.util.Arrays.useLegacyMergeSort=true'],
    'Merge sort from the top down, insertion sort below 7 elements, a look whether the halves are in order already',
    M.javaLegacy,
    {
      port: 'general',
      real: 'OpenJDK 21 with the option',
      url: gh('openjdk/jdk', 'main/src/java.base/share/classes/java/util/Arrays.java')
    }
  );
  add(
    'core-js',
    'merge',
    'core-js',
    ['core-js: the replacement for Array.prototype.sort'],
    'Merge sort from the top down, insertion sort below 8 elements',
    M.coreJs,
    {
      port: 'general',
      real: 'core-js-pure 3',
      url: gh('zloirock/core-js', 'main/packages/core-js/internals/array-sort.js')
    }
  );
  add(
    'jsc-2023',
    'merge',
    'JavaScriptCore until 2023, SBCL',
    [
      'Array.prototype.sort in Safari 10 to 17.3, Bun until 1.1 (also typed arrays)',
      'SBCL: stable-sort of a vector',
      'algs4: MergeBU'
    ],
    'Merge sort from the bottom up, without a cutoff',
    M.webkitOld,
    {
      port: 'general',
      real: 'Bun 0.5, 1.0, 1.1, SBCL 2.2, algs4',
      url: gh('WebKit/WebKit', 'webkitgtk-2.38.0/Source/JavaScriptCore/builtins/ArrayPrototype.js')
    }
  );
  add(
    'jsc-2024',
    'merge',
    'JavaScriptCore 2024, Bun 1.2',
    ['Array.prototype.sort in Safari 17.4 to 18.3, Bun 1.2 (also typed arrays)'],
    'Merge sort from the bottom up, starting with blocks of 4, with a look whether two blocks are in order already',
    M.webkit2024,
    {
      port: 'general',
      real: 'Bun 1.2.0',
      url: gh('WebKit/WebKit', 'webkitgtk-2.46.0/Source/JavaScriptCore/runtime/StableSort.h')
    }
  );
  add(
    'spidermonkey',
    'merge',
    'SpiderMonkey',
    ['Array.prototype.sort and typed arrays in Firefox since 2023'],
    'Merge sort from the bottom up, starting with blocks of 4, with a look whether two blocks are in order already; up to 8 elements insertion sort',
    M.spiderMonkey(8),
    { port: 'general', real: 'Firefox 155', url: gh('mozilla-firefox/firefox', 'main/js/src/builtin/Sorting-inl.h') }
  );
  add(
    'spidermonkey-102',
    'merge',
    'SpiderMonkey until 2023',
    ['Array.prototype.sort in Firefox until 102 ESR'],
    'Merge sort from the bottom up, starting with blocks of 4, with a look whether two blocks are in order already; up to 23 elements insertion sort',
    M.spiderMonkey(23),
    {
      port: 'general',
      real: 'Firefox 102 ESR, Sorting.js',
      url: gh('mozilla/gecko-dev', 'esr102/js/src/builtin/Sorting.js')
    }
  );
  add(
    'spidermonkey-102-typed',
    'merge',
    'SpiderMonkey until 2023, typed arrays',
    ['typed arrays in Firefox until 102 ESR'],
    'Merge sort from the bottom up, starting with blocks of 4; up to 7 elements insertion sort',
    M.spiderMonkey(7),
    {
      port: 'general',
      real: 'Firefox 102 ESR, Sorting.js',
      url: gh('mozilla/gecko-dev', 'esr102/js/src/builtin/Sorting.js')
    }
  );
  add(
    'libstdc++-stable',
    'merge',
    'libstdc++ std::stable_sort',
    ['GCC: std::stable_sort'],
    'Merge sort of both halves from the bottom up, starting with blocks of 7',
    D.gccStable,
    { port: 'method', real: 'GCC 13', url: gh('gcc-mirror/gcc', 'main/libstdc++-v3/include/bits/stl_algo.h') }
  );
  add(
    'libc++-stable',
    'merge',
    'libc++ std::stable_sort',
    ['Clang: std::stable_sort of types that can be copied trivially'],
    'Merge sort from the top down, insertion sort up to 128 elements',
    M.libcxxStable(128),
    { real: 'libc++ 14 to 20', url: gh('llvm/llvm-project', 'main/libcxx/include/__algorithm/stable_sort.h') }
  );
  add(
    'libc++-stable-0',
    'merge',
    'libc++ std::stable_sort, other types',
    ['Clang: std::stable_sort of types that cannot be copied trivially'],
    'Merge sort from the top down between two buffers, insertion sort up to 8 elements in the buffer',
    M.libcxxStable(0),
    { real: 'libc++ 18', url: gh('llvm/llvm-project', 'main/libcxx/include/__algorithm/stable_sort.h') }
  );
  add(
    'msvc-stable',
    'merge',
    'Microsoft C++ std::stable_sort',
    ['Microsoft STL: std::stable_sort (release build)'],
    'Merge sort of both halves from the bottom up, starting with blocks of 32',
    X.msvcStable,
    { real: 'Microsoft STL, compiled with GCC', url: gh('microsoft/STL', 'main/stl/inc/algorithm') }
  );
  add(
    'go-stable',
    'merge',
    'Go, stable',
    ['Go: sort.Stable, sort.SliceStable, slices.SortStableFunc'],
    'Merge sort in place with SymMerge (Kim and Kutzner 2004), starting with blocks of 20',
    M.go,
    { real: 'Go 1.18, 1.27', url: gh('golang/go', 'main/src/slices/zsortanyfunc.go') }
  );
  add(
    'zig',
    'merge',
    'Zig std.sort.block',
    ['Zig: std.mem.sort, std.sort.block'],
    'Block merge sort in place (WikiSort) with a cache of 512 elements',
    X.zigBlock,
    { real: 'Zig 0.17.1', url: gh('ziglang/zig', 'main/lib/std/sort/block.zig') }
  );
  add('nim', 'merge', 'Nim', ['Nim: algorithm.sort'], 'Merge sort from the bottom up, from the right end', M.nim, {
    real: 'Nim 1.6',
    url: gh('nim-lang/Nim', 'main/lib/pure/algorithm.nim')
  });
  add(
    'ocaml-list',
    'merge',
    'OCaml List.sort',
    ['OCaml: List.sort, List.stable_sort'],
    'Merge sort of lists from the top down that sorts up and down in turns',
    C.ocamlList,
    { real: 'OCaml 4.14', url: gh('ocaml/ocaml', 'main/stdlib/list.ml') }
  );
  add(
    'ocaml-stable',
    'merge',
    'OCaml Array.stable_sort',
    ['OCaml: Array.stable_sort'],
    'Merge sort from the top down, the right half first; insertion sort up to 5 elements',
    C.ocamlStable,
    { real: 'OCaml 4.14', url: gh('ocaml/ocaml', 'main/stdlib/array.ml') }
  );
  add(
    'haskell',
    'merge',
    'Haskell until GHC 9.10',
    ['Haskell: Data.List.sort, sortBy'],
    'Natural merge sort: finds runs, then merges neighbors pair by pair; the list is lazy, so a merge asks when its result is read',
    M.haskell('old'),
    { real: 'GHC 9.4.7', url: gh('ghc/ghc', 'ghc-9.4/libraries/base/Data/OldList.hs') }
  );
  add(
    'haskell-4way',
    'merge',
    'Haskell since GHC 9.12',
    ['Haskell: Data.List.sort, sortBy'],
    'Natural merge sort that merges four runs at a time; the list is lazy, so a merge asks when its result is read',
    M.haskell('new'),
    {
      real: 'the module of GHC HEAD, compiled with GHC 9.4.7',
      url: gh('ghc/ghc', 'main/libraries/ghc-internal/src/GHC/Internal/Data/OldList.hs')
    }
  );
  add(
    'erlang',
    'merge',
    'Erlang and Elixir',
    ['Erlang: lists:sort/2', 'Elixir: Enum.sort/2'],
    'Natural merge sort: grows runs at both ends, two at a time, then merges neighbors pair by pair, up and down in turns',
    X.erlang,
    { real: 'Erlang/OTP 25', url: gh('erlang/otp', 'main/lib/stdlib/src/lists.erl') }
  );
  add(
    'perl',
    'merge',
    'Perl',
    ['Perl 5.8 and later: sort'],
    'Natural merge sort by Peter McIlroy: runs that go up or down, merged from the top down by their number, with galloping',
    C.perl,
    { real: 'Perl 5.38', url: gh('Perl/perl5', 'main/pp_sort.c') }
  );
  add(
    'tcl',
    'merge',
    'Tcl',
    ['Tcl: lsort -command'],
    'Merge sort of lists that come one by one and are merged like carries of a binary counter',
    M.tcl(),
    { real: 'Tcl 8.6', url: gh('tcltk/tcl', 'main/generic/tclCmdIL.c') }
  );
  add(
    'linux-list',
    'merge',
    'Linux list_sort until 7.0',
    ['Linux 5.2 to 7.0: list_sort'],
    'Merge sort of lists like a binary counter, but a merge waits until as many elements again have come',
    D.linuxList(true),
    {
      port: 'method',
      real: 'Linux 5.4, 6.1, 6.9, 6.12, lib/list_sort.c',
      url: gh('torvalds/linux', 'v6.12/lib/list_sort.c')
    }
  );
  add(
    'linux-list-7.1',
    'merge',
    'Linux list_sort since 7.1',
    ['Linux 7.1 and later: list_sort'],
    'Merge sort of lists like a binary counter, but a merge waits until as many elements again have come',
    D.linuxList(false),
    { port: 'method', real: 'Linux 7.1, lib/list_sort.c', url: gh('torvalds/linux', 'main/lib/list_sort.c') }
  );
  add(
    'linux-list-5.1',
    'merge',
    'Linux list_sort until 5.1',
    ['Linux until 5.1: list_sort'],
    'Merge sort of lists that come one by one and are merged like carries of a binary counter',
    M.tcl(M.every256),
    { port: 'tcl', real: 'Linux 4.19, lib/list_sort.c', url: gh('torvalds/linux', 'v4.19/lib/list_sort.c') }
  );

  add(
    'raku',
    'merge',
    'Raku',
    ['Raku (Rakudo): sort with a block of two parameters'],
    'Merge sort from the bottom up, without a cutoff',
    M.bottomUp(1, M.left),
    { port: 'general', real: 'Rakudo 2022.12', url: gh('rakudo/rakudo', 'main/src/core.c/Rakudo/Sorting.rakumod') }
  );
  add(
    'guile-list',
    'merge',
    'Guile and CHICKEN Scheme, lists',
    ['Guile: sort of a list', 'CHICKEN Scheme: sort'],
    'Merge sort of lists from the top down',
    M.topDown(1, M.right),
    {
      port: 'general',
      real: 'Guile 3.0, CHICKEN 5.3',
      url: 'https://git.savannah.gnu.org/cgit/guile.git/tree/libguile/sort.c'
    }
  );
  add(
    'chez',
    'merge',
    'Chez Scheme',
    ['Chez Scheme: sort, list-sort'],
    'Olin Shivers’s natural merge sort of vectors: merges a run with as many elements again; lists of less than 25 elements from the top down',
    O.chez(true),
    { real: 'Chez Scheme 9.5.8', url: gh('cisco/ChezScheme', 'main/s/5_6.ss') }
  );
  add(
    'racket',
    'merge',
    'Racket',
    ['Racket: sort'],
    'A look whether all is in order, then merge sort from the top down, the right half first; insertion sort below 16 elements',
    O.racket,
    { real: 'Racket 8.10', url: gh('racket/racket', 'main/racket/collects/racket/private/sort.rkt') }
  );
  add(
    'wolfram',
    'merge',
    'Wolfram Language (Mathematica)',
    ['Wolfram Language: Sort with an ordering function'],
    'Merge sort from the top down, the left half is the smaller one; looks first whether the halves are in order already',
    O.wolfram,
    {
      port: 'questions',
      real: 'Wolfram Language 15.0.1 (by a hash of all questions)',
      url: 'https://reference.wolfram.com/language/ref/Sort.html'
    }
  );
  add(
    'sbcl-list',
    'merge',
    'SBCL, lists',
    ['SBCL (Common Lisp): sort and stable-sort of a list'],
    'Merge sort of lists from the top down; from 8 elements on it looks first whether one half comes before the other',
    O.sbclList,
    { real: 'SBCL 2.2.9', url: gh('sbcl/sbcl', 'main/src/code/sort.lisp') }
  );
  add(
    'julia-1.8',
    'merge',
    'Julia until 1.8',
    ['Julia until 1.8: sort with lt or by'],
    'Merge sort from the top down, the left half is the larger one; insertion sort up to 21 elements',
    SD.member(
      F.topDown,
      { split: 'larger half left', order: 'left half first', insert: 'linear', before: 'nothing', merge: 'forward' },
      { cutoff: 21 }
    ),
    { port: 'general', real: 'Julia 1.6.7, 1.8.5', url: gh('JuliaLang/julia', 'v1.8.5/base/sort.jl') }
  );
  add(
    'glib-list',
    'merge',
    'GLib lists',
    ['GLib: g_list_sort, g_slist_sort (compiled with GCC)'],
    'Merge sort of lists from the top down, the right half first',
    SD.member(
      F.topDown,
      { split: 'smaller half left', order: 'right half first', before: 'nothing', merge: 'forward-lr' },
      { cutoff: 1 }
    ),
    { port: 'general', real: 'GLib 2.80', url: gh('GNOME/glib', 'main/glib/glist.c') }
  );
  add(
    'sqlite',
    'merge',
    'SQLite',
    ['SQLite: ORDER BY with a collation of one’s own, as long as the rows fit into the memory'],
    'Merge sort of lists that come one by one, the last row first, and are merged like carries of a binary counter',
    O.sqlite,
    { real: 'SQLite 3.55', url: gh('sqlite/sqlite', 'main/src/vdbesort.c') }
  );

  /* ================================================================ quicksorts */
  add(
    'libstdc++',
    'quick',
    'libstdc++ std::sort',
    ['GCC: std::sort'],
    'Introsort: median of three, partitioning with Hoare’s crossing pointers, one insertion sort at the end',
    D.gccSort,
    { port: 'method', real: 'GCC 13', url: gh('gcc-mirror/gcc', 'main/libstdc++-v3/include/bits/stl_algo.h') }
  );
  add(
    'libc++',
    'quick',
    'libc++ std::sort since 17',
    ['Clang 17 and later: std::sort'],
    'Introsort with ideas of pdqsort: Tukey’s ninther above 128 elements, insertion sort below 24',
    Q.llvm,
    { real: 'libc++ 17 to 20', url: gh('llvm/llvm-project', 'main/libcxx/include/__algorithm/sort.h') }
  );
  add(
    'libc++-16',
    'quick',
    'libc++ std::sort 15 and 16',
    ['Clang 15, 16: std::sort of types that can be copied trivially'],
    'Introsort: median of 3, or of 5 from 1000 elements on, insertion sort up to 30',
    Q.llvmOld({ small: 30, limit: H.llvm }),
    { real: 'libc++ 15, 16', url: gh('llvm/llvm-project', 'llvmorg-16.0.6/libcxx/include/__algorithm/sort.h') }
  );
  add(
    'libc++-16-big',
    'quick',
    'libc++ std::sort 15 and 16, other types',
    ['Clang 15, 16: std::sort of types that cannot be copied trivially'],
    'Introsort: median of 3, or of 5 from 1000 elements on, insertion sort up to 6',
    Q.llvmOld({ small: 6, limit: H.llvm }),
    { real: 'libc++ 16', url: gh('llvm/llvm-project', 'llvmorg-16.0.6/libcxx/include/__algorithm/sort.h') }
  );
  add(
    'libc++-14',
    'quick',
    'libc++ std::sort 14',
    ['Clang 14: std::sort of types that can be copied trivially'],
    'Introsort: median of 3, or of 5 from 1000 elements on, insertion sort up to 30',
    Q.llvmOld({ small: 30, limit: H.llvm14 }),
    { real: 'libc++ 14', url: gh('llvm/llvm-project', 'llvmorg-14.0.6/libcxx/include/__algorithm/sort.h') }
  );
  add(
    'libc++-14-big',
    'quick',
    'libc++ std::sort 14, other types',
    ['Clang 14: std::sort of types that cannot be copied trivially'],
    'Introsort: median of 3, or of 5 from 1000 elements on, insertion sort up to 6',
    Q.llvmOld({ small: 6, limit: H.llvm14 }),
    { real: 'libc++ 14', url: gh('llvm/llvm-project', 'llvmorg-14.0.6/libcxx/include/__algorithm/sort.h') }
  );
  add(
    'libc++-13',
    'quick',
    'libc++ std::sort until 13',
    ['Clang until 13: std::sort of types that can be copied trivially'],
    'Quicksort without a safety net: median of 3, or of 5 from 1000 elements on, insertion sort up to 30',
    Q.llvmOld({ small: 30 }),
    { real: 'libc++ 12, compiled with GCC', url: gh('llvm/llvm-project', 'llvmorg-12.0.1/libcxx/include/algorithm') }
  );
  add(
    'libc++-13-big',
    'quick',
    'libc++ std::sort until 13, other types',
    ['Clang until 13: std::sort of types that cannot be copied trivially'],
    'Quicksort without a safety net: median of 3, or of 5 from 1000 elements on, insertion sort up to 6',
    Q.llvmOld({ small: 6 }),
    { real: 'libc++ 12, compiled with GCC', url: gh('llvm/llvm-project', 'llvmorg-12.0.1/libcxx/include/algorithm') }
  );
  add(
    'msvc',
    'quick',
    'Microsoft C++ std::sort',
    ['Microsoft STL: std::sort (release build)'],
    'Introsort: median of three or Tukey’s ninther, three parts, insertion sort up to 32 elements',
    X.msvc,
    { real: 'Microsoft STL, compiled with GCC', url: gh('microsoft/STL', 'main/stl/inc/algorithm') }
  );
  add(
    'msvcrt',
    'quick',
    'Wine: qsort',
    ['Wine: msvcrt and ucrtbase qsort, qsort_s'],
    'Quicksort: median of three, selection sort up to 8 elements',
    C.msvcrt,
    { real: 'Wine misc.c, compiled with GCC', url: gh('wine-mirror/wine', 'main/dlls/msvcrt/misc.c') }
  );
  add(
    'pdqsort',
    'quick',
    'pdqsort',
    ['github.com/orlp/pdqsort: pdqsort', 'Boost: boost::sort::pdqsort'],
    'Pattern-defeating quicksort by Orson Peters',
    Q.pdq(false),
    { real: 'orlp/pdqsort', url: gh('orlp/pdqsort', 'main/pdqsort.h') }
  );
  add(
    'pdqsort-branchless',
    'quick',
    'pdqsort, branchless',
    ['github.com/orlp/pdqsort: pdqsort_branchless', 'Boost: boost::sort::pdqsort_branchless'],
    'Pattern-defeating quicksort by Orson Peters with block partitioning',
    Q.pdq(true),
    { real: 'orlp/pdqsort', url: gh('orlp/pdqsort', 'main/pdqsort.h') }
  );
  add(
    'go',
    'quick',
    'Go since 1.19',
    ['Go 1.19 and later: sort.Sort, sort.Slice, slices.SortFunc'],
    'Pattern-defeating quicksort, insertion sort up to 12 elements',
    Q.go,
    { real: 'Go 1.27', url: gh('golang/go', 'main/src/slices/zsortanyfunc.go') }
  );
  add(
    'go-1.18',
    'quick',
    'Go until 1.18',
    ['Go until 1.18: sort.Sort, sort.Slice'],
    'Introsort: Tukey’s ninther, three parts, Shellsort with gap 6 and insertion sort up to 12 elements',
    Q.go118,
    { real: 'Go 1.18, package sort', url: gh('golang/go', 'go1.18/src/sort/sort.go') }
  );
  add(
    'zig-pdq',
    'quick',
    'Zig std.sort.pdq',
    ['Zig: std.mem.sortUnstable, std.sort.pdq'],
    'Pattern-defeating quicksort with block partitioning, insertion sort up to 24 elements',
    X.zig,
    { real: 'Zig 0.17.1', url: gh('ziglang/zig', 'main/lib/std/sort/pdq.zig') }
  );
  [
    ['word', 'rust-unstable', 'small numbers', 'types that fit into a register'],
    ['plain', 'rust-unstable-16', 'elements of 16 bytes', 'types of middle size that can be copied'],
    ['large', 'rust-unstable-large', 'large elements', 'large types'],
    [
      'cell',
      'rust-unstable-cell',
      'types with interior mutability',
      'types that contain a Cell or that must be dropped'
    ]
  ].forEach(([k, id, n, w]) =>
    add(
      id,
      'quick',
      'Rust: ipnsort for ' + n,
      ['Rust 1.81 and later: slice::sort_unstable of ' + w],
      'Ipnsort: quicksort with pseudo-medians and branchless partitioning, with a fallback to heapsort',
      U.unstable(k),
      { real: 'Rust 1.81, 1.100', url: gh('rust-lang/rust', 'main/library/core/src/slice/sort/unstable/mod.rs') }
    )
  );
  add(
    'rust-unstable-1.80',
    'quick',
    'Rust 1.75 to 1.80, unstable',
    ['Rust 1.75 to 1.80: slice::sort_unstable'],
    'Pattern-defeating quicksort, insertion sort up to 20 elements',
    U.oldUnstable({}),
    { real: 'Rust 1.80', url: gh('rust-lang/rust', '1.80.1/library/core/src/slice/sort.rs') }
  );
  add(
    'rust-unstable-1.74',
    'quick',
    'Rust 1.69 to 1.74, unstable',
    ['Rust 1.69 to 1.74: slice::sort_unstable'],
    'Pattern-defeating quicksort, insertion sort up to 20 elements',
    U.oldUnstable({ equal: 'old' }),
    { real: 'Rust 1.69, 1.70, 1.71', url: gh('rust-lang/rust', '1.70.0/library/core/src/slice/sort.rs') }
  );
  add(
    'rust-unstable-1.68',
    'quick',
    'Rust until 1.68, unstable',
    ['Rust until 1.68: slice::sort_unstable'],
    'Pattern-defeating quicksort, insertion sort up to 20 elements',
    U.oldUnstable({ shift: 'old', equal: 'old', rng32: true }),
    { real: 'Rust 1.55, 1.60, 1.67, 1.68', url: gh('rust-lang/rust', '1.55.0/library/core/src/slice/sort.rs') }
  );
  add(
    'dotnet',
    'quick',
    '.NET',
    ['.NET: Array.Sort, List<T>.Sort, Span<T>.Sort'],
    'Introsort: median of three, insertion sort up to 16 elements',
    Q.dotnet,
    {
      real: '.NET 8',
      url: gh(
        'dotnet/runtime',
        'main/src/libraries/System.Private.CoreLib/src/System/Collections/Generic/ArraySortHelper.cs'
      )
    }
  );
  add(
    'dotnet-linq',
    'quick',
    '.NET LINQ',
    ['.NET: Enumerable.OrderBy, Order'],
    '.NET’s introsort on indices, where equal elements are told apart by where they stood',
    X.linq,
    { real: '.NET 8', url: gh('dotnet/runtime', 'main/src/libraries/System.Linq/src/System/Linq/OrderedEnumerable.cs') }
  );
  add(
    'php',
    'quick',
    'PHP since 8.0',
    ['PHP 8: usort, uasort, uksort'],
    'Hybrid insertion sort and quicksort, where equal elements are told apart by where they stood',
    Q.php(true),
    { real: 'PHP 8.3', url: gh('php/php-src', 'main/Zend/zend_sort.c') }
  );
  add(
    'php-7',
    'quick',
    'PHP 7',
    ['PHP 7: usort, uasort, uksort'],
    'Hybrid insertion sort (up to 16 elements) and quicksort',
    Q.php(false),
    {
      port: 'php',
      real: 'PHP 7.4’s zend_sort.c, compiled with GCC',
      url: gh('php/php-src', 'PHP-7.4/Zend/zend_sort.c')
    }
  );
  add(
    'lua',
    'quick',
    'Lua 5.3 and later',
    ['Lua 5.3, 5.4: table.sort'],
    'Quicksort without insertion sort: median of three; after very uneven splits the pivot is chosen by chance',
    Q.lua(true),
    { chance: true, real: 'Lua 5.4', url: gh('lua/lua', 'main/ltablib.c') }
  );
  add(
    'lua-5.1',
    'quick',
    'Lua until 5.2, LuaJIT',
    ['Lua until 5.2, LuaJIT: table.sort'],
    'Quicksort without insertion sort: median of three',
    Q.lua(false),
    { real: 'Lua 5.1, LuaJIT 2.1', url: gh('lua/lua', 'v5.1/ltablib.c') }
  );
  add(
    'dart',
    'quick',
    'Dart',
    ['Dart: List.sort'],
    'Quicksort with two pivots (Yaroslavskiy), insertion sort up to 33 elements',
    Q.dart,
    { real: 'Dart’s sort as compiled in sass', url: gh('dart-lang/sdk', 'main/sdk/lib/internal/sort.dart') }
  );
  add(
    'v8-6-typed',
    'quick',
    'V8 6 and 7, typed arrays',
    ['typed arrays in Node.js 10 and 11'],
    'Quicksort: median of three, insertion sort up to 10 elements',
    Q.v8old(false),
    { real: 'Node.js 10, 11', url: gh('v8/v8', '7.0.276.38/src/builtins/typed-array.tq') }
  );
  add(
    'v8-6',
    'quick',
    'V8 until 6.9',
    ['Array.prototype.sort in Chrome until 69, Node.js until 10', 'typed arrays in Node.js 8'],
    'Quicksort in JavaScript: insertion sort up to 10 elements, the pivot of more than 1000 elements from a sorted sample',
    Q.v8old(true),
    { real: 'Node.js 8, 10', url: gh('v8/v8', '6.8.275.32/src/js/array.js') }
  );
  add(
    'd',
    'quick',
    'D, elements of 8 bytes',
    ['D: sort of elements of 5 to 8 bytes'],
    'Quicksort with a fallback to heapsort: median of 3, or of 5 from 512 elements on, insertion sort up to 128',
    X.d(128),
    { real: 'LDC 1.36 (Phobos 2.106)', url: gh('dlang/phobos', 'main/std/algorithm/sorting.d') }
  );
  add(
    'd-16',
    'quick',
    'D, elements of 16 bytes',
    ['D: sort of elements of 16 bytes'],
    'Quicksort with a fallback to heapsort: median of 3, or of 5 from 512 elements on, insertion sort up to 64',
    X.d(64),
    { real: 'LDC 1.36 (Phobos 2.106)', url: gh('dlang/phobos', 'main/std/algorithm/sorting.d') }
  );
  add(
    'd-32',
    'quick',
    'D, large elements',
    ['D: sort of elements of 32 bytes and more'],
    'Quicksort with a fallback to heapsort: median of 3, or of 5 from 512 elements on, insertion sort up to 32',
    X.d(32),
    { real: 'LDC 1.36 (Phobos 2.106)', url: gh('dlang/phobos', 'main/std/algorithm/sorting.d') }
  );
  add(
    'd-4',
    'quick',
    'D, elements of 4 bytes',
    ['D: sort of elements of 4 bytes'],
    'Quicksort with a fallback to heapsort: median of 3, or of 5 from 512 elements on, insertion sort up to 256',
    X.d(256),
    { real: 'LDC 1.36 (Phobos 2.106)', url: gh('dlang/phobos', 'main/std/algorithm/sorting.d') }
  );
  add(
    'crystal-unstable',
    'quick',
    'Crystal, unstable',
    ['Crystal: Array#unstable_sort'],
    'Introsort: median of three, one insertion sort at the end',
    X.crystalUnstable,
    { real: 'Crystal 1.11.2', url: gh('crystal-lang/crystal', 'main/src/slice/sort.cr') }
  );
  add(
    'numpy-quick',
    'quick',
    'NumPy 2.6, quicksort',
    ['NumPy 2.6: np.sort of an object array (default, and kind="heapsort")'],
    'Introsort: median of three, insertion sort up to 16 elements',
    Q.numpy(false),
    { real: 'NumPy 2.6.0', url: gh('numpy/numpy', 'main/numpy/_core/src/npysort/quicksort.hpp') }
  );
  add(
    'numpy-2.5-quick',
    'quick',
    'NumPy until 2.5, quicksort',
    ['NumPy until 2.5: np.sort of an object array (default; since 2.4 also kind="heapsort")'],
    'Introsort: median of three, insertion sort up to 16 elements. Asks x < y and, if that is false, also y < x',
    Q.numpy(true),
    { real: 'NumPy 2.3.5, 2.4.0, 2.5.0', url: gh('numpy/numpy', 'v2.4.0/numpy/_core/src/npysort/quicksort.cpp') }
  );
  const BM = 'Quicksort after Bentley and McIlroy 1993: Tukey’s ninther, three parts, insertion sort below ';
  add('freebsd', 'quick', 'FreeBSD qsort', ['FreeBSD: qsort'], BM + '7 elements', Q.freebsd, {
    real: 'FreeBSD’s qsort.c, compiled with GCC',
    url: gh('freebsd/freebsd-src', 'main/lib/libc/stdlib/qsort.c')
  });
  add('netbsd', 'quick', 'NetBSD qsort', ['NetBSD: qsort'], BM + '7 elements', Q.netbsd, {
    real: 'NetBSD’s qsort.c, compiled with GCC',
    url: gh('NetBSD/src', 'main/lib/libc/stdlib/qsort.c')
  });
  add(
    'openbsd',
    'quick',
    'OpenBSD qsort',
    ['OpenBSD: qsort'],
    BM + '7 elements, with a fallback to heapsort',
    Q.openbsd,
    { real: 'OpenBSD’s qsort.c, compiled with GCC', url: gh('openbsd/src', 'main/lib/libc/stdlib/qsort.c') }
  );
  add('macos', 'quick', 'macOS qsort', ['macOS, iOS: qsort'], BM + '8 elements, with a fallback to heapsort', Q.apple, {
    real: 'Apple’s qsort.c, compiled with GCC',
    url: gh('apple-oss-distributions/Libc', 'main/stdlib/FreeBSD/qsort.c')
  });
  add(
    'newlib',
    'quick',
    'newlib qsort',
    ['newlib (embedded systems, Cygwin): qsort'],
    BM + '7 elements, and whenever nothing was exchanged',
    Q.newlib,
    {
      real: 'newlib’s qsort.c, compiled with GCC',
      url: 'https://sourceware.org/git/?p=newlib-cygwin.git;a=blob;f=newlib/libc/search/qsort.c'
    }
  );
  add(
    'postgresql',
    'quick',
    'PostgreSQL',
    ['PostgreSQL: pg_qsort and the sorts of sort_template.h'],
    BM + '7 elements, after a look whether all is in order already',
    Q.postgres,
    {
      real: 'PostgreSQL’s sort_template.h, compiled with GCC',
      url: gh('postgres/postgres', 'main/src/include/lib/sort_template.h')
    }
  );
  add(
    'glibc-quick',
    'quick',
    'glibc’s old quicksort',
    ['glibc until 2.38: qsort of very large arrays', 'Guile: sort of vectors', 'many programs with a copy of qsort.c'],
    'Quicksort: median of three, one insertion sort at the end for parts of up to 5 elements',
    C.glibcQuick,
    {
      real: 'glibc 2.36, qsort.c; Guile 3.0',
      url: 'https://sourceware.org/git/?p=glibc.git;a=blob;f=stdlib/qsort.c;hb=refs/tags/glibc-2.36'
    }
  );
  add(
    'ruby',
    'quick',
    'Ruby’s own quicksort',
    ['Ruby where the C library has no suitable qsort_r'],
    'Quicksort (qs6) by Tomoyuki Kawamura: median of 3, 5 or 7',
    X.ruby,
    { real: 'Ruby’s util.c, compiled with GCC', url: gh('ruby/ruby', 'main/util.c') }
  );
  add(
    'dietlibc',
    'quick',
    'dietlibc qsort',
    ['dietlibc: qsort'],
    'Quicksort with three parts (Bentley and McIlroy 1993); the pivot is chosen with rand()',
    D.dietlibc,
    { port: 'method', chance: true, real: 'dietlibc 0.34', url: 'https://www.fefe.de/dietlibc/' }
  );

  add(
    'numpy-2.3-heap',
    'heap',
    'NumPy until 2.3, heapsort',
    ['NumPy until 2.3: np.sort(a, kind="heapsort") of an object array'],
    'Heapsort: finds the larger child, and stops if the element is not smaller. Asks x < y and, if that is false, also y < x',
    (a, c) => H.usual(a, 0, a.length, (x, y) => (c(x, y) < 0 ? -1 : c(y, x) < 0 ? 1 : 0)),
    { port: 'general', real: 'NumPy 2.3.5', url: gh('numpy/numpy', 'v2.3.0/numpy/_core/src/npysort/heapsort.cpp') }
  );

  add(
    'quickjs',
    'quick',
    'QuickJS',
    ['QuickJS: Array.prototype.sort, typed arrays'],
    'Quicksort: median of three taken from the quarters, insertion sort up to 6 elements; equal elements are told apart by where they stood',
    O.quickjs,
    { real: 'QuickJS 2021-03-27', url: gh('bellard/quickjs', 'main/cutils.c') }
  );
  add(
    'hermes',
    'quick',
    'Hermes',
    ['Hermes (React Native): Array.prototype.sort'],
    'Introsort: median of three, insertion sort up to 6 elements; equal elements are told apart by where they stood',
    O.hermes,
    { real: 'Hermes’s Sorting.cpp, compiled with GCC', url: gh('facebook/hermes', 'main/lib/VM/JSLib/Sorting.cpp') }
  );
  add(
    'duktape',
    'quick',
    'Duktape',
    ['Duktape: Array.prototype.sort'],
    'Quicksort without insertion sort; the pivot is chosen by chance',
    O.duktape,
    { chance: true, real: 'Duktape 2.7', url: gh('svaarala/duktape', 'main/src-input/duk_bi_array.c') }
  );
  add(
    'luau',
    'quick',
    'Luau',
    ['Luau (Roblox): table.sort'],
    'Introsort without insertion sort: median of three',
    O.luau,
    { real: 'Luau, December 2026', url: gh('luau-lang/luau', 'main/VM/src/ltablib.cpp') }
  );
  const JL =
    'a look whether the input goes up or strictly down, then a stable quicksort between two buffers, insertion sort up to 21 elements';
  add(
    'julia',
    'quick',
    'Julia 1.13',
    ['Julia 1.13: sort with lt or by'],
    'Up to 10 elements insertion sort; ' + JL + '. The pivot stands where the hash value of the left end says',
    O.julia('1.13'),
    { real: 'Julia 1.13.0', url: gh('JuliaLang/julia', 'main/base/sort.jl') }
  );
  add(
    'julia-1.12',
    'quick',
    'Julia 1.11 and 1.12',
    ['Julia 1.11, 1.12: sort with lt or by'],
    'Up to 10 elements insertion sort; ' + JL + '. The pivot stands where the hash value of the left end says',
    O.julia('1.12'),
    { real: 'Julia 1.11.7, 1.12.3', url: gh('JuliaLang/julia', 'v1.12.3/base/sort.jl') }
  );
  add(
    'julia-1.10',
    'quick',
    'Julia 1.9 and 1.10',
    ['Julia 1.9, 1.10: sort with lt or by'],
    'Up to 10 elements insertion sort; ' + JL + '. The pivot stands where the hash value of the left end says',
    O.julia('1.10'),
    { real: 'Julia 1.9.4, 1.10.4', url: gh('JuliaLang/julia', 'v1.10.4/base/sort.jl') }
  );
  add(
    'freepascal',
    'quick',
    'Free Pascal',
    ['Free Pascal: TList.Sort, TStringList.CustomSort'],
    'Quicksort without insertion sort: the pivot is the middle element, the smaller part first',
    C.freepascal,
    { real: 'Free Pascal 3.2.2', url: gh('fpc/FPCSource', 'main/rtl/inc/sortbase.pp') }
  );

  /* ================================================================ heapsorts */
  add(
    'libstdc++-heap',
    'heap',
    'libstdc++ and Microsoft C++ std::sort_heap',
    ['GCC, Microsoft STL: std::make_heap and std::sort_heap'],
    'Heapsort: the hole sinks to the bottom, and the element climbs up from there',
    H.all.msvc,
    {
      port: 'msvc',
      real: 'GCC 13, Microsoft STL',
      url: gh('gcc-mirror/gcc', 'main/libstdc++-v3/include/bits/stl_heap.h')
    }
  );
  add(
    'libc++-heap',
    'heap',
    'libc++ std::sort_heap since 15',
    ['Clang 15 and later: std::make_heap and std::sort_heap'],
    'Heapsort, taken down with Floyd’s trick',
    H.all.llvm,
    { real: 'libc++ 15 to 20', url: gh('llvm/llvm-project', 'main/libcxx/include/__algorithm/sort_heap.h') }
  );
  add(
    'zig-heap',
    'heap',
    'libc++ std::sort_heap until 14, Zig',
    ['Clang until 14: std::make_heap and std::sort_heap', 'Zig: std.sort.heap'],
    'Heapsort: an element also sinks past an equal one',
    H.all.llvm14,
    { real: 'libc++ 14, Zig 0.17.1', url: gh('ziglang/zig', 'main/lib/std/sort.zig') }
  );
  add(
    'linux',
    'heap',
    'Linux sort since 6.9',
    ['Linux 6.9 and later: sort'],
    'Heapsort from the bottom up that takes the two largest elements at a time',
    D.linuxHeap(true),
    { port: 'method', real: 'Linux 6.9, 6.12, lib/sort.c', url: gh('torvalds/linux', 'main/lib/sort.c') }
  );
  add(
    'linux-6.8',
    'heap',
    'Linux sort until 6.8',
    ['Linux 5.2 to 6.8: sort'],
    'Heapsort from the bottom up',
    D.linuxHeap(false),
    { port: 'method', real: 'Linux 5.4, 6.1, lib/sort.c', url: gh('torvalds/linux', 'v6.1/lib/sort.c') }
  );
  add(
    'heapsort',
    'heap',
    'Heapsort, the usual way',
    ['Linux until 5.1: sort', 'the fallback of Go’s and .NET’s introsorts', 'algs4: Heap'],
    'Heapsort: finds the larger child, and stops if the element is not smaller',
    H.all.usual,
    { port: 'general', real: 'Linux 4.19, lib/sort.c; algs4', url: gh('torvalds/linux', 'v4.19/lib/sort.c') }
  );
  add(
    'bsd-heap',
    'heap',
    'BSD heapsort',
    ['FreeBSD, NetBSD, OpenBSD, macOS: heapsort'],
    'Heapsort: the hole sinks to the bottom, and the element climbs up from there',
    H.all.bsd,
    { real: 'OpenBSD’s heapsort.c, compiled with GCC', url: gh('openbsd/src', 'main/lib/libc/stdlib/heapsort.c') }
  );
  add(
    'ocaml-array',
    'heap',
    'OCaml Array.sort',
    ['OCaml: Array.sort'],
    'Heapsort with three children per node',
    C.ocamlArray,
    { real: 'OCaml 4.14', url: gh('ocaml/ocaml', 'main/stdlib/array.ml') }
  );
  add(
    'musl',
    'heap',
    'musl qsort: Smoothsort',
    ['musl (Alpine Linux, static binaries): qsort'],
    'Smoothsort (Dijkstra 1981) by Lynn Ochs: a forest of Leonardo heaps',
    H.all.musl,
    { real: 'musl 1.2.4', url: 'https://git.musl-libc.org/cgit/musl/tree/src/stdlib/qsort.c' }
  );

  /* ================================================================ other sorts, members of the families of
   * textbook.js */

  add(
    'r',
    'other',
    'R: Shellsort',
    ['R: sort, order and rank of objects that have a class'],
    'Shellsort with the gaps 1, 8, 23, 77, 281, … (Sedgewick 1982); equal elements are ordered by their places. At the end it asks once more about all neighbors',
    D.r,
    { port: 'method', real: 'R 4.3.3', url: gh('wch/r-source', 'main/src/main/sort.c') }
  );
  add(
    'uclibc',
    'other',
    'uClibc qsort: Shellsort',
    ['uClibc, uClibc-ng (embedded Linux): qsort'],
    'Shellsort with the gaps 1, 4, 13, 40, … (Knuth)',
    SD.member(F.shell, { gaps: 'knuth-uclibc', ask: 'q > p' }),
    {
      port: 'general',
      real: 'uClibc’s stdlib.c, compiled with GCC',
      url: gh('kraj/uClibc', 'main/libc/stdlib/stdlib.c')
    }
  );
  add(
    'klibc',
    'other',
    'klibc qsort: comb sort',
    ['klibc (early user space of Linux): qsort'],
    'Comb sort with the factor 1.3, and gaps of 11 instead of 9 and 10',
    SD.member(F.simple, { kind: 'comb 11', ask: 'q > p' }),
    {
      port: 'general',
      real: 'klibc 2.0.13',
      url: 'https://git.kernel.org/pub/scm/libs/klibc/klibc.git/tree/usr/klibc/qsort.c'
    }
  );

  /* ================================================================ the sorts of a textbook */
  const algs = (id, name, how, sort, o) =>
    add(
      'algs4-' + id,
      'textbook',
      name + ' (algs4 ' + id + ')',
      ['Sedgewick and Wayne, Algorithms, 4th edition: ' + id],
      how,
      sort,
      Object.assign(
        {
          port: 'general',
          real: 'algs4',
          url: gh('kevin-wayne/algs4', 'main/src/main/java/edu/princeton/cs/algs4/' + id + '.java')
        },
        o
      )
    );
  algs(
    'Insertion',
    'Insertion sort',
    'Insertion sort from the right',
    SD.member(F.simple, { kind: 'insertion', ask: 'p < q' })
  );
  algs(
    'InsertionX',
    'Insertion sort with a sentinel',
    'Insertion sort after one pass that brings the minimum to the front',
    SD.member(F.simple, { kind: 'insertion with sentinel', ask: 'p < q' })
  );
  algs(
    'BinaryInsertion',
    'Binary insertion sort',
    'Insertion sort that searches for the place by bisection',
    SD.member(F.simple, { kind: 'binary insertion', ask: 'p < q' })
  );
  algs(
    'Selection',
    'Selection sort',
    'Selection of the minimum',
    SD.member(F.simple, { kind: 'selection', ask: 'p < q' })
  );
  algs(
    'Shell',
    'Shellsort',
    'Shellsort with the gaps 1, 4, 13, 40, … below n/3 (Knuth)',
    SD.member(F.shell, { gaps: 'knuth-floor', ask: 'p < q' })
  );
  algs(
    'Merge',
    'Merge sort, top down',
    'Merge sort from the top down without a cutoff, the left half is the larger one',
    SD.member(
      F.topDown,
      { split: 'larger half left', order: 'left half first', before: 'nothing', merge: 'forward' },
      { cutoff: 1 }
    )
  );
  algs(
    'MergeX',
    'Merge sort with improvements',
    'Merge sort from the top down, insertion sort up to 8 elements, a look whether the halves are in order already',
    SD.member(
      F.topDown,
      { split: 'larger half left', order: 'left half first', insert: 'linear', before: 'sorted?', merge: 'forward' },
      { cutoff: 8 }
    )
  );
  algs(
    'Quick',
    'Quicksort',
    'Quicksort after a random shuffle: the pivot is the first element, Hoare’s crossing pointers',
    SD.member(
      F.quick,
      { 'at first': 'a random shuffle', pivot: 'first', partition: 'sedgewick-self', order: 'left part first' },
      { cutoff: 1 }
    ),
    { chance: true }
  );
  algs(
    'Quick3way',
    '3-way quicksort',
    'Quicksort after a random shuffle: the pivot is the first element, three parts (Dijkstra)',
    SD.member(
      F.quick,
      { 'at first': 'a random shuffle', pivot: 'first', partition: 'dijkstra', order: 'left part first' },
      { cutoff: 1 }
    ),
    { chance: true }
  );
  algs(
    'QuickX',
    'Quicksort with improvements',
    'Quicksort: median of three, insertion sort up to 8 elements',
    D.quickX,
    { port: 'method' }
  );
  algs(
    'QuickBentleyMcIlroy',
    'Quicksort by Bentley and McIlroy',
    'Quicksort with three parts: median of three or Tukey’s ninther, insertion sort up to 8 elements',
    D.bentleyMcIlroy,
    { port: 'method' }
  );
  add(
    'heapsort-clrs',
    'textbook',
    'Heapsort as in CLRS',
    ['Cormen, Leiserson, Rivest and Stein, Introduction to Algorithms: Heapsort', 'SBCL: sort of a vector'],
    'Heapsort: compares an element with its left child and the larger one with the right child',
    SD.member(F.heap, {
      sink: 'largest of the family',
      children: '2',
      build: 'from the bottom (Floyd)',
      'parent question': 'q < p'
    }),
    { port: 'general', real: 'SBCL 2.2.9', url: gh('sbcl/sbcl', 'main/src/code/sort.lisp') }
  );

  SD.libraryById = (id) => L.find((e) => e.id === id);
  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
