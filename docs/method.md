# How the detector works, and how it was tested

What it can tell and what it cannot is listed in the [README](../README.md#what-it-can-tell-and-what-it-cannot). This is the longer explanation behind that list.

## Why the questions are enough

A deterministic comparison sort $A$ sees nothing of an input $x$ but the answers to its questions. If the comparison function answers truthfully, the answers follow from $x$. So the list of all questions, the *trace* $T_A(x)$, is a function of $A$ and $x$ alone. If $T_A(x) \neq T_{A'}(x)$ for a single $x$, then a trace that equals $T_A(x)$ rules out $A'$ for certain.

The detector uses a fixed battery of inputs $B = (x_1, \dots, x_m)$ and compares the observed traces with $T_A(x_1), \dots, T_A(x_m)$ for every known sort $A$. It stops at the first question that differs. This gives two kinds of statements:

- **“It is not $A$”** is certain. One other question is a proof, provided that the port of $A$ is faithful, and that the examined program is deterministic and asks for every comparison.
- **“It is $A$”** means: it asks the same questions as $A$ on all inputs of the battery. Whether another sort does the same is a question about the battery. Among the known sorts it can be answered by computing: any two of them differ on at least 3 of the 299 inputs (without the five that use chance, see below). For sorts that nobody has thought of, it cannot be answered.

Four deviations from $T_A$ are allowed. A program may ask one question in advance, as Vim does to try the comparison function out. The two elements of a question may be exchanged; then the verdict is “a known sort, asked the other way round”. The input may be read from right to left. And V8 and JavaScriptCore may sort short arrays in another way, because a JIT compiler replaces this part while the program runs. The first three are only considered if no known sort fits without them.

Five of the known sorts use chance (two quicksorts of algs4, Duktape, dietlibc, and Lua after uneven splits). Their ports read from the next question which random number must have come up, and the rest has to fit. But chance can imitate any rule: a quicksort without a shuffle is also one whose shuffle has changed nothing. So such a sort is only named if chance really shows, and not if all repeated inputs get the same questions although the dice were thrown in between.

## The battery

| inputs | number | what they are for |
|---|---|---|
| random order | 99 | all lengths from 2 to 72 and some up to 4,200: limits for small sorts, how halves and blocks are cut |
| many equal elements | 37 | stability, three-way partitioning, keys with 2 to 40 different values |
| in order, reversed, nearly in order | 37 | looks at the order beforehand, quicksorts that give up when little is out of place |
| planted runs | 27 | merge policy, minimum run length, descending runs; the longest has 5,966 elements in 80 runs |
| runs that interleave in blocks | 12 | galloping and its thresholds |
| killer inputs for quicksorts | 33 | what a quicksort does after many bad pivots |
| repetitions of earlier inputs | 54 | does the sort use chance, or has a JIT compiler replaced it? |
| **together** | **299** | **73,251 elements** |

Everything is made from a seed; the default battery is B1. The run lengths come from a search: any two of the 44 merge policies (22 and their mirror images) merge in a different order on at least three of the 19 inputs with planted runs, and a policy that only treats ties in another way, say with $<$ instead of $\le$ in one of Timsort's rules, does so on at least two. The killer inputs are made with McIlroy's adversary [1] against 31 of the known sorts, so that also their ways out (heapsort, other pivots) come to light.

## The library

150 sorts from standard libraries, language runtimes, JavaScript engines, C libraries, kernels, databases, research code and textbooks [2]. Each one is a function in JavaScript that asks the same questions in the same order as an original. Most of them are ports of its source code. Others are general sorts with the right settings, or were written from a description of the method, because the source code is under the GPL. [SOURCES.md](../SOURCES.md) says for each one which.

All of them were compared with an original: the real program where there is one, or its source file compiled with GCC (for instance `qsort` of macOS and Wine, `lib/sort.c` of Linux, Microsoft's STL). The comparison went question by question on 1,200 random inputs of up to a few hundred elements, and then on the battery. No question differed. The source code of the Wolfram Language is not public. Its port was written from the questions alone, and compared with the kernel on 1,200 inputs by a hash of all questions.

## When it is not in the library

**Families.** Seven families of textbook sorts have open choices: run-adaptive merge sorts (with 22 merge policies from the literature [3–6] and from libraries, 7 ways to find runs, 24 minimum run lengths, 16 ways to merge), top-down and bottom-up merge sorts, quicksorts, heapsorts, Shellsorts (20 gap sequences) and elementary sorts. A choice is made only when the replay reaches a point where it matters, and then every option is followed until a question refutes it. So all combinations are tried without listing them.

**Structure.** One criterion is exact: *a set of elements is known to be sorted if and only if every two neighbors in its sorted order have been compared directly.* So it can be told for every moment what a sort already knows. From this follow the kind of method and, for sorts that take runs from the input, the order of the merges. That works without knowing the sort: when they were taken out of the library, all 18 known sorts with Powersort's merge policy were still recognized as Powersort by their merges. It only works for sorts that merge two runs at a time and follow one of the 22 policies on all 19 inputs. Without its entry, 4-way Powersort, which merges up to four runs at once, is “none of these”. The two Peeksorts of the library merge like the pure policy on 14 of the 19 inputs, so they are only described as merging “mostly like Peeksort”.

## The card for other pages

`gadget.js` has to be small and quick, so it uses the last idea only. It lets the browser sort three inputs with 7, 7 and 9 planted runs, 2,711 elements in all, and looks at the order of the merges. The run lengths come from a search (`eval/card.js`) for inputs on which Powersort merges in an order of its own, Timsort in another one, and all other policies in still others, and this for all lengths that are off by at most one. So each of the three inputs alone would be enough. All runs have more than 64 elements, so minimum run lengths do not matter.

The card says “Powersort” only if all three inputs are merged like that, “Timsort” likewise, and otherwise that the browser does not sort like Powersort. `npm test` checks that this agrees with the detector for all 150 known sorts. What was said about other inputs holds here, too: the card has seen three inputs, not all.

## Tests

These tests look for mistakes of the detector. They are no estimate of how often a verdict is right, because there is no list of all sorts to draw from. All of them were made with the code in this repository on battery B1, unless other seeds are given. The results are in `eval/results/`.

**Known sorts.** `node eval/closed.js 5301 5512` examines every known sort on 212 batteries whose seeds were not used during the development. That makes 31,800 verdicts. Each time the right entry remained, and no other. `node eval/closed.js pairs 1 1` counts on how many inputs of the default battery two sorts differ. The closest pairs are CPython 3.10 and 3.4, and Java 8 and 11, with 3 inputs each.

**Original programs.** The test above lets the ports play the sorts, so it says nothing about the ports. [eval/originals.md](../eval/originals.md) lists 249 runs of original programs with their versions. All of them were named correctly, among them Chrome 159, Firefox 155 and WebKit 26.6 through the page. Every entry of the library but the Wolfram Language was recognized at least once in this way. `npm run test:real` repeats this with the languages that are installed.

**Real sorts that the library does not know.** 70 sorts of other projects: Boost, WikiSort, GrailSort, quadsort, glidesort, GNU Emacs, SBCL, GLib, SQLite, R, Racket, Chez Scheme, Julia, algs4, TheAlgorithms and others. The traces come from the original programs. For this test every entry that was made from one of them was taken out of the library, which left 118. A name or a description only counts as right if it predicts all questions of the original on a second battery as well. All verdicts are in `eval/results/holdouts.json`.

| verdict | number | right |
|---|--:|--:|
| a known sort | 12 | 12 |
| a textbook sort, described by its choices | 27 | 27 |
| nearly a known sort | 2 | WikiSort is close to Zig's block sort, Luau to Lua |
| none of these | 29 | |

The known sorts under other names are real finds: GNU Emacs asks the same questions as CPython 3.11, and `g_array_sort` of GLib, `asort` of gawk and `predsort` of SWI-Prolog the same as glibc's `qsort`.

**Leave one out.** `node eval/leaveout.js 6002` takes each of the 150 known sorts out of the library, one at a time, and examines it. None of them got the name of another sort. 90 times the verdict was “none of these”, 19 times “a variant of” a close relative (the versions of libc++, Rust and Linux among themselves, for instance), and four times “a known sort, asked the other way round”, which is true: Guile sorts lists like glibc, and Raku like the old JavaScriptCore. 37 were described as textbook sorts, and every description predicted all questions on another battery. All 18 sorts with Powersort's merge policy were still recognized as Powersort by their merges.

**Near misses.** `node eval/mutants.js 9101 800`, and so on up to 9110, takes a known sort and changes one token of its code that is really executed: `<` to `<=`, `+` to `-`, a constant to the next one. 8,000 changes gave 1,683 sorts that still sort but ask other questions, either on the battery or on 420 further inputs. Six of them were taken for the original or a relative of it. Four are versions of Linux's old `list_sort`, which asks some additional questions in its last merge. After the change they come in an earlier merge, where the battery never brings them out, and so the sort passed for the one of Tcl, which is the same without these questions. The other two are a Timsort whose fourth rule only begins with five runs, which passed for the one of Java 8, which has no fourth rule, and a driftsort in which one logarithm is too small by 1, which passed for the original. All six differ from the known sort only on inputs that are not in the battery. 48 others had turned into another known sort and were named as that one; each of these names was right on all inputs.

**Textbook sorts.** `node eval/families.js 7201 500`, and so on up to 7204, draws members of the seven families by chance. 1,937 of them sort. 78 happened to be a known sort. The others were recognized as members of their families. 1,640 descriptions predicted every question on a second battery; 219 left a choice open that did not matter on the first battery but does on the second; none was wrong.

## Found on the way

- **V8** changed from Timsort to Powersort in version 14.9, that is Chrome 149 and Node.js 27. Once the JIT compiler has replaced the sort, Chrome 159 sorts up to 16 elements by plain insertion sort. Typed arrays use a merge sort from the top down that asks the same questions as glibc's `qsort`.
- **JavaScriptCore** (Safari, Bun) changed to Powersort in 2025, first only on runs that go up.
- **GNU Emacs** took its `sort` from CPython in version 29, and asks the same questions as CPython 3.11.
- **NumPy** uses Powersort since 2.6 for `kind="stable"` on object arrays; until 2.5 this was Timsort. `kind="heapsort"` has been the same as the quicksort since 2.4.
- **Java 8** still has Timsort's three rules of 2002, whose invariant does not hold [7]. The fourth rule came with Java 11.
- **Rust** has changed its stable sort in 1.69 and 1.81 and its unstable sort in 1.69, 1.75 and 1.81, each time visible in the questions.
- **`g_list_sort` of GLib** sorts the right half first. The C code does not say so: GCC evaluates the arguments of a function from right to left.

## References

1. M. D. McIlroy, *A killer adversary for quicksort*, Software: Practice and Experience 29(4), 1999.
2. R. Sedgewick and K. Wayne, *Algorithms*, 4th edition, Addison-Wesley 2011; code at <https://algs4.cs.princeton.edu/code/>.
3. J. I. Munro and S. Wild, *Nearly-optimal mergesorts: fast, practical sorting methods that optimally adapt to existing runs*, ESA 2018.
4. S. Buss and A. Knop, *Strategies for stable merge sorting*, SODA 2019.
5. V. Jugé, *Adaptive Shivers sort: an alternative sorting algorithm*, SODA 2020.
6. N. Auger, C. Nicaud and C. Pivoteau, *Merge strategies: from merge sort to Timsort*, 2015, <https://hal.science/hal-01212839>.
7. S. de Gouw, J. Rot, F. S. de Boer, R. Bubel and R. Hähnle, *OpenJDK's Java.utils.Collection.sort() is broken: the good, the bad and the worst case*, CAV 2015.
