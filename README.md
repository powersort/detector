# Powersort detector

Which sorting method does this program use? A comparison sort sees nothing of its input. It can only ask, again and again, which of two elements comes first. So its questions give it away.

The detector lets a sort work on 299 inputs, writes down every question that it asks its comparison function, and compares these questions with those of 150 known sorts: the sorts of standard libraries and engines (CPython, V8, JavaScriptCore, Java, Rust, C, C++, Go, …), of a textbook, and research code. If it is none of them, it tries seven families of textbook sorts with open choices, and says what can be read off the questions: what kind of sort it is, and which merge policy it follows.

**<https://powersort.github.io/detector/>** examines the browser that you are using, JavaScript code that you paste, or a program in any other language.

[![The page: on the left the verdict about this browser, on the right the order in which it merges the runs of an input](docs/page.png)](https://powersort.github.io/detector/)

## What it can tell, and what it cannot

It can tell reliably:

- **That a sort is not one of the known ones.** A single question that a known sort would not have asked rules it out.
- **That a sort does the same as a known one on these 299 inputs.** It gets a name if every question is the one that the known sort asks, in the same order. No other known sort does that: any two of them differ on at least 3 inputs. Four deviations are allowed: one question in advance (Vim tries the comparison function out first), exchanging the two elements of a question, reading the input from right to left, and, for V8 and JavaScriptCore, other ways to sort short arrays, because a JIT compiler replaces this part. (Five of the 150 use random numbers. For them it checks whether there are random numbers that explain all questions.)
- **In which order a merge sort merges the runs that it finds**, without knowing the sort, as long as it merges two runs at a time. There are 19 inputs for this, on which any two of 22 merge policies (and their mirror images) differ at least 3 times. So a sort that merges like Powersort shows itself, even if nobody has seen this implementation before: all 18 sorts of the library that do so were recognized when they were taken out of it. Relatives that merge in another order are not. In the same test, 4-way Powersort, which merges up to four runs at once, was “none of these”, and two Peeksorts were only described as merging “mostly like Peeksort”.
- **That a sort is not stable, or does not sort.** Then there is an input that shows it.

This assumes three things. The program decides by the comparison function alone. It always does the same with the same input; the detector gives it 54 inputs twice to check this. And our versions of the known sorts are right; each was compared with its original, question by question (the Wolfram Language by a hash of all questions).

It cannot tell:

- **Which product or version it is.** A name stands for a method, and many programs share one. `qsort` of glibc, typed arrays in Chrome and `predsort` of SWI-Prolog ask the same questions.
- **Whether a sort does the same on all inputs.** The longest input has 5,966 elements. A sort that changes its method for more elements, or for a pattern that these inputs do not have, gets the name of the sort that it looks like here. That happens: in a test, 1,683 new sorts were made by changing one sign or one number in the code of a known sort. Six of them were taken for a known sort.
- **Whether a sort is stable.** It can only say that equal elements kept their order on the 47 inputs that have any.
- **What a sort is called that is not in the library.** New and rare sorts, and new versions of known ones, are “none of these” or “nearly a known sort”. They get a description, as far as one fits, but no name.
- **How a library sorts without a comparison function.** Many libraries use another method for numbers or strings, for instance radix sort. The detector never sees it.
- **What happens if the order of the questions depends on something else than the answers**: in parallel sorts, in programs that shuffle or rearrange the input first, or when a JIT compiler replaces the sort in between (it knows this for V8 and JavaScriptCore).
- **Whether a program plays a role.** A program that recognizes these inputs can behave like any sort on them. `--seed` makes other inputs.
- **How fast a sort is, how much memory it needs, and where its code comes from.** Two programs with the same questions can move their elements in different ways. And the same questions are no evidence that code was copied.

There is no number for its accuracy. For the known sorts it could be measured, but there is no list of all sorts, so nobody can say how often a verdict is right for a sort that comes from somewhere. [docs/method.md](docs/method.md) explains the method, and describes the tests that were made and what came out.

## Who sorts with Powersort?

These programs merge runs in the order of Powersort. The last column says which versions were examined.

| program | sort | since | examined |
|---|---|---|---|
| CPython | `list.sort`, `sorted` | 3.11 | 3.11 to 3.15, 3.16 alpha |
| PyPy | `list.sort`, `sorted` | 7.3.11 | PyPy 3.8.16, 3.10.16, 3.11.15 |
| V8: Chrome, Node.js | `Array.prototype.sort` | V8 14.9: Chrome 149, Node.js 27 | Chrome 159 and 161, Node.js 27 alpha |
| JavaScriptCore: Safari, Bun | `Array.prototype.sort` and typed arrays | 2025 | WebKit 26.6 and 27.2, Bun 1.3 to 1.5 |
| NumPy | `np.sort(a, kind="stable")` of object arrays | 2.6 | 2.6.0 |
| Rust | `slice::sort` (driftsort) | 1.81 | 1.81, 1.100, 1.103 nightly |
| GNU Emacs | `sort` | 29 | 29.3 |
| AssemblyScript | `Array#sort`, more than 48 elements | | 0.28 |
| Hare | `sort::sort`, 256 elements and more | | December 2026 |
| Kuroko | `list.sort` | | 1.5.0rc2 |

Nix uses Peeksort, its sibling, for `builtins.sort`.

## Use on the command line

Node.js 18 or later is enough, there are no packages to install.

```
node detect.js -- python3 adapters/python_sort.py
node detect.js -- ./my_program with its arguments
```

The program gets the inputs on its standard input and writes the questions to its standard output. This also works in two steps, for instance on two computers:

```
node detect.js --probes > probes.txt
./my_program < probes.txt > traces.txt
node detect.js traces.txt
```

`--seed 7` uses another battery of inputs, `--json` writes a verdict for other programs, `--list powersort` searches the known sorts. The exit code is 0 for a known or a textbook sort, 1 for neither, 2 if something is wrong.

In your own JavaScript:

```js
const SD = require('./src/all.js');
const battery = SD.battery(1);
const traces = battery.probes.map((probe) => SD.record((a, cmp) => a.sort(cmp), probe.keys));
console.log(SD.verdict(SD.detect(battery, traces)));
```

### Verdicts

| verdict | meaning |
|---|---|
| a known sort | It asks the same questions in the same order as a sort of the library, on all inputs. One question in advance, an input that is read from right to left, and other ways to sort short arrays in V8 and JavaScriptCore are allowed. |
| a known sort, asked the other way round | It asks the same questions in the same order, but the two elements of some questions are exchanged. |
| a textbook sort | It asks the same questions as a combination of choices, such as “merge sort from the bottom up, begins with blocks of 32, sorted by insertion”. |
| nearly a known sort | It differs from a known sort only on short inputs, or on at most a tenth of the inputs, or in that it does not use chance. |
| none of these | At least one question rules out every known sort and every combination. |

### Adapters

`adapters/` has 39 small programs that sort the inputs with the sort of a language, a library or a tool. The first lines of each say how to run it. To examine another sort, change the line marked `<-- put the sort to be tested here`.

| for | file | for | file |
|---|---|---|---|
| Awk (gawk) | `awk_sort.awk` | Kuroko | `kuroko_sort.krk` |
| C | `c_sort.c` | Lua, LuaJIT | `lua_sort.lua` |
| C# | `csharp/` | Nim | `nim_sort.nim` |
| C++ | `cpp_sort.cpp` | NumPy | `numpy_sort.py` |
| Chez Scheme | `chez_sort.ss` | OCaml | `ocaml_sort.ml` |
| CHICKEN Scheme | `chicken_sort.scm` | Perl | `perl_sort.pl` |
| Common Lisp (SBCL) | `lisp_sort.lisp` | PHP | `php_sort.php` |
| Crystal | `crystal_sort.cr` | Prolog (SWI) | `prolog_sort.pl` |
| D | `d_sort.d` | Python, PyPy | `python_sort.py` |
| Emacs Lisp | `emacs_sort.el` | R | `r_sort.R` |
| Erlang | `erlang_sort.escript` | Racket | `racket_sort.rkt` |
| Free Pascal | `pascal_sort.pas` | Raku | `raku_sort.raku` |
| GLib | `glib_sort.c` | Ruby | `ruby_sort.rb` |
| Go | `go_sort.go` | Rust | `rust_sort.rs` |
| Guile | `guile_sort.scm` | SQLite | `sqlite_sort.py` |
| Hare | `hare_sort.ha` | Swift | `swift_sort.swift` |
| Haskell | `HaskellSort.hs` | Tcl | `tcl_sort.tcl` |
| Java | `JavaSort.java` | Vim | `vim_sort.vim` |
| JavaScript | `javascript_sort.js` | Wolfram Language | `wolfram_sort.wls` |
| Julia | `julia_sort.jl` |  |  |

### The format

Every line of `probes.txt` is one input: its keys, separated by blanks. For every input the program writes one line:

```
x₁ y₁ x₂ y₂ x₃ y₃ … | o₁ o₂ o₃ …
```

`xᵢ yᵢ` stands for the i-th call `cmp(x, y)`, or for the i-th comparison `x < y` or `x > y`. The numbers say where the two elements stood in the input, counted from 0. After the bar come the elements in sorted order, named in the same way.

- Lines that begin with `#` are copied. The first one names the battery.
- At most 50 n questions are written for an input of n elements, so that quadratic sorts do not fill the disk. The rest is left out.
- The comparison function must compare the keys only, and must answer truthfully. Equal keys are equal.
- Every element has to be compared through the function.

## The card for other pages

`gadget.js` shows a small card that tells every visitor whether the JavaScript of the browser sorts with Powersort. One line is enough:

```html
<script src="https://powersort.github.io/detector/gadget.js" defer></script>
```

It takes a few milliseconds: the browser sorts three inputs, and the card looks at the order in which it merges their runs. Each of the three alone tells Powersort and Timsort from each other, from the other merge policies and from all other known sorts. The card floats at the bottom right. How to place it elsewhere is said at the beginning of [gadget/gadget.js](gadget/gadget.js).

## Files

| | |
|---|---|
| `src/` | The detector: plain scripts for the browser and for Node.js. `all.js` lists them in their order. |
| `src/library.js` | The known sorts. Each one asks the same questions as an original. [SOURCES.md](SOURCES.md) lists where they come from. |
| `src/timsort.js` … `src/others.js` | Most of them: ports of the source code of the originals, and general sorts with a few settings |
| `src/described.js` | Sorts that are written from a description of the method, because the source code is under the GPL |
| `src/copyleft/` | Ports of source code under the LGPL, the MPL or Perl's Artistic License |
| `src/families.js`, `src/textbook.js`, `src/solve.js` | The families of sorts with open choices, and how the choices are found |
| `src/policies.js`, `src/structure.js` | The merge policies, and what can be read off the questions without knowing any sort |
| `src/probes.js` | The battery of inputs, made from a seed |
| `page/`, `gadget/`, `build.js` | The page and the card. `node build.js` puts them together in `dist/`. |
| `test/` | `npm test` needs only Node.js. `npm run test:real` runs the adapters of all languages that are installed, `npm run test:browsers` opens page and card in three browsers. |
| `eval/` | The programs behind the tests in [docs/method.md](docs/method.md), their results, and the list of all original programs that were examined |

New sorts and corrections are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

**[MIT](LICENSE)**, except for the ports: they follow source code by others, and stay under the license of their original. Nearly all of these licenses are permissive as well, like BSD, Apache 2.0 and Python's. [SOURCES.md](SOURCES.md) says for every sort which license and which copyright notices belong to it, and [LICENSES/](LICENSES/) has the texts. If you pass on a part of the detector, pass on the notices that belong to it.

**The folder `src/copyleft/`** has the only exceptions, eight sorts under the LGPL, the MPL or Perl's Artistic License. That concerns nothing outside the folder. If you change one of its files and pass it on, your version has to stay available under the same license. If you do not want that, delete the folder: everything else works without it, and knows 142 sorts instead of 150.

**No part follows source code that is only available under the GNU GPL.** The sorts of such programs (GCC, Linux, R, dietlibc) are written from a description of the method, not from the code.
