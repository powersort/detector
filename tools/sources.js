#!/usr/bin/env node
/* Writes SOURCES.md: where the code of every known sort comes from, and which license it is under.
 *   node tools/sources.js
 *   node tools/sources.js --links    asks for every link whether it still works */
const fs = require('fs'),
  path = require('path'),
  SD = require('../src/all.js');

/* The projects whose source code a port follows: the beginning of a link (* for a version), the name, the license of the
 * file (SPDX), and its copyright notices. For a choice between licenses, all are named that have a text in LICENSES/ */
const GH = 'https://github.com/',
  BSD = 'BSD-3-Clause',
  LLVM = 'Apache-2.0 WITH LLVM-exception',
  UC = 'Copyright (c) 1992, 1993 The Regents of the University of California. All rights reserved.',
  PSF = 'Copyright (c) 2001-2026 Python Software Foundation; All Rights Reserved',
  V8 = 'the V8 project authors. All rights reserved.';
const PROJECTS = [
  ['https://git.musl-libc.org', 'musl', 'MIT', 'Copyright (C) 2011 by Lynn Ochs'],
  ['https://git.sr.ht/~sircmpwn/hare', 'Hare', 'MPL-2.0', '(c) Hare authors <https://harelang.org>'],
  [
    'https://sourceware.org/git/?p=glibc.git',
    'glibc',
    'LGPL-2.1-or-later',
    'Copyright (C) 1991-2022 Free Software Foundation, Inc.'
  ],
  ['https://sourceware.org/git/?p=newlib-cygwin.git', 'newlib', BSD, UC],
  [
    GH + 'AssemblyScript/assemblyscript',
    'AssemblyScript',
    'Apache-2.0',
    'The AssemblyScript Authors (listed in the file NOTICE of AssemblyScript)'
  ],
  [
    GH + 'JuliaLang/julia',
    'Julia',
    'MIT',
    'Copyright (c) 2009-2025: Jeff Bezanson, Stefan Karpinski, Viral B. Shah, and other contributors: https://github.com/JuliaLang/julia/contributors'
  ],
  [GH + 'NetBSD/src', 'NetBSD', BSD, UC],
  [GH + 'NixOS/nix', 'Nix', 'MIT', 'Copyright (c) 2022 Sebastian Wild'],
  [
    GH + 'Perl/perl5',
    'Perl',
    'Artistic-1.0-Perl OR GPL-1.0-or-later',
    'Copyright (C) 1991-2008 by Larry Wall and others. The merge sort is by Peter M. McIlroy, its integration into Perl by John P. Linderman'
  ],
  [
    GH + 'WebKit/WebKit',
    'WebKit (JavaScriptCore)',
    'BSD-2-Clause AND PSF-2.0',
    'Copyright (C) 2024-2026 Apple Inc. All rights reserved.',
    'Copyright (C) 2018-2026 ' + V8,
    PSF
  ],
  [GH + 'apple-oss-distributions/Libc', 'macOS Libc', BSD, UC],
  [GH + 'bellard/quickjs', 'QuickJS', 'MIT', 'Copyright (c) 2017 Fabrice Bellard', 'Copyright (c) 2018 Charlie Gordon'],
  [
    GH + 'cisco/ChezScheme',
    'Chez Scheme',
    'Apache-2.0',
    'Copyright 1984-2017 Cisco Systems, Inc.',
    'Copyright (c) 1998 by Olin Shivers. The terms are: You may do as you please with this code, as long as you do not delete this notice or hold me responsible for any outcome related to its use.'
  ],
  [GH + 'crystal-lang/crystal', 'Crystal', 'Apache-2.0', 'Copyright 2012-2026 Manas Technology Solutions.'],
  [GH + 'dart-lang/sdk', 'Dart', BSD, 'Copyright 2012, the Dart project authors.'],
  [GH + 'dlang/phobos', 'Phobos (D)', 'BSL-1.0', 'Copyright: Andrei Alexandrescu 2008-.'],
  [GH + 'dotnet/runtime', '.NET', 'MIT', 'Copyright (c) .NET Foundation and Contributors'],
  [GH + 'erlang/otp', 'Erlang/OTP', 'Apache-2.0', 'Copyright Ericsson AB 1996-2026. All Rights Reserved.'],
  [GH + 'facebook/hermes', 'Hermes', 'MIT', 'Copyright (c) Meta Platforms, Inc. and affiliates.'],
  [
    GH + 'fpc/FPCSource',
    'Free Pascal',
    'LGPL-2.0-or-later WITH Independent-modules-exception',
    'Copyright (c) 1999-2019 by the Free Pascal development team'
  ],
  [GH + 'freebsd/freebsd-src', 'FreeBSD', BSD, UC],
  [GH + 'ghc/ghc', 'GHC (Haskell)', BSD, '(c) The University of Glasgow 2001'],
  [GH + 'golang/go', 'Go', BSD, 'Copyright 2009, 2022 The Go Authors. All rights reserved.'],
  [GH + 'kuroko-lang/kuroko', 'Kuroko', 'MIT', 'Copyright (c) 2020-2024 K. Lange <klange@toaruos.org>'],
  [GH + 'llvm/llvm-project', 'libc++ (LLVM)', LLVM, 'Part of the LLVM Project'],
  [GH + 'lua/lua', 'Lua', 'MIT', 'Copyright (C) 1994-2026 Lua.org, PUC-Rio.'],
  [
    GH + 'luau-lang/luau',
    'Luau',
    'MIT',
    'Copyright (c) 2019-2026 Roblox Corporation',
    'Copyright (c) 1994-2019 Lua.org, PUC-Rio.'
  ],
  [GH + 'microsoft/STL', 'Microsoft STL', LLVM, 'Copyright (c) Microsoft Corporation.'],
  [GH + 'nim-lang/Nim', 'Nim', 'MIT', '(c) Copyright 2015 Andreas Rumpf'],
  [GH + 'numpy/numpy', 'NumPy', BSD, 'Copyright (c) 2005-2026, NumPy Developers.'],
  [
    GH + 'ocaml/ocaml',
    'OCaml',
    'LGPL-2.1-only WITH OCaml-LGPL-linking-exception',
    'Copyright 1996 Institut National de Recherche en Informatique et en Automatique.'
  ],
  [
    GH + 'openbsd/src',
    'OpenBSD',
    BSD,
    'Copyright (c) 1991, 1992, 1993 The Regents of the University of California. All rights reserved. The heapsort is derived from software contributed to Berkeley by Ronnie Kon at Mindcraft Inc., Kevin Lew and Elmer Yglesias.'
  ],
  [GH + 'orlp/pdqsort', 'pdqsort', 'Zlib', 'Copyright (c) 2021 Orson Peters'],
  [
    GH + 'php/php-src',
    'PHP',
    BSD,
    'Copyright © Zend Technologies Ltd., a subsidiary company of Perforce Software, Inc. Author: Xinchen Hui',
    'Copyright (c) 2009-2012 by the contributors listed at https://github.com/llvm-mirror/libcxx/blob/master/CREDITS.TXT (MIT)'
  ],
  [
    GH + 'postgres/postgres',
    'PostgreSQL',
    'PostgreSQL AND BSD-3-Clause',
    'Copyright (c) 2021-2026, PostgreSQL Global Development Group',
    'Portions Copyright (c) 1992-1994, Regents of the University of California',
    UC
  ],
  [GH + 'python/cpython', 'CPython', 'PSF-2.0', PSF + '. Author: Tim Peters'],
  [GH + 'racket/racket', 'Racket', 'MIT OR Apache-2.0', 'The Racket authors'],
  [
    GH + 'ruby/ruby',
    'Ruby',
    'BSD-2-Clause',
    'Copyright (C) 1993-2008 Yukihiro Matsumoto. All rights reserved. Author of the quicksort: Tomoyuki Kawamura'
  ],
  [GH + 'rust-lang/rust', 'Rust', 'MIT OR Apache-2.0', 'Copyright (c) The Rust Project Contributors'],
  [GH + 'sbcl/sbcl', 'SBCL', null, 'public domain'],
  [
    GH + 'sebawild/powersort/blob/*/src/sorts/timsort.h',
    'cpp-TimSort, old',
    'MIT',
    'Copyright (c) 2011 Fuji, Goro (gfx) <gfuji@cpan.org>. C++03/move-compliance modifications by Matt Bentley 2017 (mattreecebentley@gmail.com)'
  ],
  [GH + 'sebawild/powersort', 'Powersort in C++', 'MIT', 'Copyright (c) 2022 Sebastian Wild'],
  [GH + 'sqlite/sqlite', 'SQLite', null, 'The author disclaims copyright to this source code.'],
  [
    GH + 'svaarala/duktape',
    'Duktape',
    'MIT',
    'Copyright (c) 2013-present, Duktape authors (see AUTHORS.rst of Duktape)'
  ],
  [
    GH + 'swiftlang/swift',
    'Swift',
    'Apache-2.0 WITH Swift-exception',
    'Copyright (c) 2014 - 2017 Apple Inc. and the Swift project authors'
  ],
  [
    GH + 'tcltk/tcl',
    'Tcl',
    'TCL',
    'Copyright © 1987-1993 The Regents of the University of California.',
    'Copyright © 1993-1997 Lucent Technologies.',
    'Copyright © 1994-1997 Sun Microsystems, Inc.',
    'Copyright © 1998-1999 Scriptics Corporation.',
    'Copyright © 2001 Kevin B. Kenny. All rights reserved.',
    'Copyright © 2005 Donal K. Fellows.'
  ],
  [
    GH + 'timsort/cpp-TimSort',
    'cpp-TimSort',
    'MIT',
    'Copyright (c) 2011 Fuji, Goro (gfx) <gfuji@cpan.org>.',
    'Copyright (c) 2019-2024 Morwenn.',
    'Copyright (c) 2021 Igor Kushnir <igorkuo@gmail.com>.'
  ],
  [GH + 'v8/v8/blob/*/third_party/v8', 'V8, Array.prototype.sort', 'PSF-2.0', PSF],
  [GH + 'v8/v8', 'V8', BSD, 'Copyright 2012, 2018 ' + V8],
  [GH + 'wine-mirror/wine', 'Wine', 'LGPL-2.1-or-later', 'Copyright 2000 Jon Griffiths, and the Wine project authors'],
  [GH + 'ziglang/zig', 'Zig', 'MIT', 'Copyright (c) Zig contributors']
];
const COPYLEFT = /GPL|MPL|Artistic/;
const begins = (url, start) => {
  const parts = start.split('*').map((part) => part.replace(/[.?+()|[\]{}^$\\]/g, '\\$&'));
  return new RegExp('^' + parts.join('[^/]+')).test(url);
};

/* everything that has to be said about the ports, sorted by project: [{ name, license, notices, files, shared }].
 * files: { url: the entries that follow it }, shared: the same for entries that use such a port with other settings */
function ports() {
  const by = new Map(PROJECTS.map((p) => [p, { files: new Map(), shared: new Map() }]));
  const put = (map, e) => map.set(e.url, (map.get(e.url) || []).concat(e.id));
  for (const e of SD.library) {
    if (!e.url) throw new Error(e.id + ' in src/library.js has no source');
    if (['general', 'method', 'questions'].includes(e.port)) continue;
    const from = e.port ? SD.libraryById(e.port) : e,
      p = from && !from.port && PROJECTS.find((x) => begins(from.url, x[0]));
    if (!p) throw new Error('tools/sources.js does not know whose source code the port of ' + e.id + ' follows');
    put(e.port ? by.get(p).shared : by.get(p).files, e);
  }
  return [...by]
    .filter(([, x]) => x.files.size)
    .map(([p, x]) => ({ name: p[1], license: p[2], notices: p.slice(3), files: x.files, shared: x.shared }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
/* the names of the texts in LICENSES/ that belong to them */
const texts = (list) =>
  [...new Set(list.flatMap((p) => (p.license ? p.license.split(/ (?:AND|OR|WITH) /) : [])))].sort((a, b) =>
    a.localeCompare(b, 'en')
  );
const count = (list) => list.reduce((n, p) => n + [...p.files.values(), ...p.shared.values()].flat().length, 0);

function text() {
  for (const p of SD.policies.list)
    if (!p.ref || !p.ref[0]) throw new Error('The merge policy ' + p.id + ' has no public reference');
  const list = ports(),
    links = (files) => [...files].map(([url, ids]) => `[${ids.join(', ')}](${url.replace(/\)/g, '%29')})`).join('; '),
    cell = (s) => s.replace(/\|/g, '\\|').replace(/</g, '&lt;'),
    table = (rows) =>
      '| project | entries, with the source file | license | copyright |\n|---|---|---|---|\n' +
      rows
        .map(
          (p) =>
            `| ${p.name} | ${links(p.files)}${p.shared.size ? '. With other settings: ' + links(p.shared) : ''} | ` +
            `${p.license || 'none needed'} | ${p.notices.map(cell).join('<br>')} |`
        )
        .join('\n'),
    free = list.filter((p) => !COPYLEFT.test(p.license)),
    left = list.filter((p) => COPYLEFT.test(p.license)),
    other = (kind) => SD.library.filter((e) => e.port === kind),
    named = (kind) => other(kind).map((e) => `[${e.id}](${e.url.replace(/\)/g, '%29')})`);
  return `# Sources of the known sorts

Each of the ${SD.library.length} known sorts in \`src/library.js\` asks the same questions as an original. This file says where our code for it comes from, and which license it is under. Other sorts that ask the same questions are named in the entry as well. The sources of the ${SD.policies.list.length} merge policies are named in \`src/policies.js\`.

It is made by \`node tools/sources.js\`.

## Ports

These ${count(free)} sorts follow the source code of the original, translated to JavaScript in December 2026. They stay under its license; all of them are permissive. The texts are in [LICENSES/](LICENSES/).

${table(free)}

## Ports with copyleft

These ${count(left)} follow sources under the LGPL, the MPL or Perl's Artistic License, and stay under these licenses. They are in a folder of their own, \`src/copyleft/\`, and everything else works without it.

${table(left)}

## Not from the source code

These ${['general', 'method', 'questions'].reduce((n, k) => n + other(k).length, 0)} are written for the detector, and are under its [MIT license](LICENSE). The links show the programs that ask the same questions.

- **General sorts with the right settings**, for instance a merge sort from the top down with a choice for the length of the blocks at the bottom: ${named('general').join(', ')}
- **Written from a description of the method**, which stands above each of them in \`src/described.js\`: ${named('method').join(', ')}
- **Written from the questions**, because the source code is not public: ${named('questions').join(', ')}
`;
}

/* the same for the page: one text file with all notices and licenses */
function notices() {
  const list = ports(),
    line = '='.repeat(100),
    file = (name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8').trim(),
    seen = new Map();
  for (const id of texts(list)) {
    const s = file('LICENSES/' + id + '.txt');
    seen.set(s, (seen.get(s) || []).concat(id));
  }
  return (
    `Powersort detector\n${JSON.parse(file('package.json')).repository}\n\n${file('LICENSE')}\n\n${line}\n\n` +
    'Some of the known sorts are ports of source code by others. They are changed (translated to JavaScript), and stay\n' +
    'under the license of their original. The texts of these licenses follow below.\n\n' +
    list
      .map((p) => {
        const ids = [...p.files.values(), ...p.shared.values()].flat();
        return `${p.name}: ${ids.join(', ')}\n${p.notices.map((s) => '  ' + s + '\n').join('')}  License: ${p.license || 'none needed'}\n`;
      })
      .join('\n') +
    [...seen].map(([s, ids]) => `\n${line}\n${ids.join(', ')}\n${line}\n\n${s}\n`).join('')
  );
}

async function links() {
  const urls = [...new Set(SD.library.map((e) => e.url).concat(SD.policies.list.map((p) => p.ref[1])))].filter(Boolean);
  let dead = 0,
    unknown = 0;
  for (const url of urls) {
    const raw = url.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\//, 'https://raw.githubusercontent.com/$1/');
    let status;
    try {
      status = (await fetch(raw, { headers: { 'user-agent': 'powersort-detector' } })).status;
    } catch (e) {
      status = e.message;
    }
    if (status === 200) continue;
    if (status === 404 || status === 410) dead++;
    else unknown++; // some sites do not answer programs
    console.log(status + '  ' + url);
  }
  console.log(`${urls.length} links, ${dead} dead, ${unknown} without an answer`);
  process.exitCode = dead ? 1 : 0;
}

const file = path.join(__dirname, '../SOURCES.md');
if (require.main !== module)
  module.exports = { text: text, file: file, notices: notices, texts: () => texts(ports()), ports: ports };
else if (process.argv.includes('--links')) links();
else fs.writeFileSync(file, text());
