# The original programs

249 runs of original programs on battery B1. The detector named every one of them correctly. So each known sort was recognized at least once by the questions of an original, not of a port, with one exception: the kernel of the Wolfram Language ran in the cloud, and its questions on 1,200 other inputs were compared with those of the port by a hash.

The versions are those that were run. “The source file, compiled with GCC” means that a file of the library was compiled on its own and called from a small C program.

| original | run by | questions | named as |
|---|---|--:|---|
| CPython 3.4.2 | `adapters/python_sort.py` | 355,518 | CPython until 2015 |
| CPython 3.8 | `adapters/python_sort.py` | 356,401 | CPython until 3.10, V8 until 2026 |
| CPython 3.10 | `adapters/python_sort.py` | 356,401 | CPython until 3.10, V8 until 2026 |
| CPython 3.11 | `adapters/python_sort.py` | 354,283 | CPython 3.11 and 3.12, PyPy, Emacs |
| CPython 3.12 | `adapters/python_sort.py` | 354,283 | CPython 3.11 and 3.12, PyPy, Emacs |
| CPython 3.13 | `adapters/python_sort.py` | 352,669 | CPython 3.13 and 3.14 |
| CPython 3.14 | `adapters/python_sort.py` | 352,669 | CPython 3.13 and 3.14 |
| CPython 3.15 | `adapters/python_sort.py` | 352,083 | CPython 3.15 |
| PyPy 3.8.16 | `adapters/python_sort.py` | 354,283 | CPython 3.11 and 3.12, PyPy, Emacs |
| PyPy 3.10.16 | `adapters/python_sort.py` | 354,283 | CPython 3.11 and 3.12, PyPy, Emacs |
| PyPy 3.11.15 | `adapters/python_sort.py` | 354,283 | CPython 3.11 and 3.12, PyPy, Emacs |
| NumPy 2.3.5, stable | `adapters/numpy_sort.py` | 563,226 | NumPy until 2.5 |
| NumPy 2.3.5, quicksort | `adapters/numpy_sort.py` | 978,321 | NumPy until 2.5, quicksort |
| NumPy 2.3.5, heapsort | `adapters/numpy_sort.py` | 1,472,950 | NumPy until 2.3, heapsort |
| NumPy 2.4.0, stable | `adapters/numpy_sort.py` | 563,226 | NumPy until 2.5 |
| NumPy 2.4.0, quicksort | `adapters/numpy_sort.py` | 978,321 | NumPy until 2.5, quicksort |
| NumPy 2.4.0, heapsort | `adapters/numpy_sort.py` | 978,321 | NumPy until 2.5, quicksort |
| NumPy 2.5.0, stable | `adapters/numpy_sort.py` | 563,226 | NumPy until 2.5 |
| NumPy 2.5.0, quicksort | `adapters/numpy_sort.py` | 978,321 | NumPy until 2.5, quicksort |
| NumPy 2.5.0, heapsort | `adapters/numpy_sort.py` | 978,321 | NumPy until 2.5, quicksort |
| NumPy 2.6.0, stable | `adapters/numpy_sort.py` | 646,735 | NumPy 2.6 |
| NumPy 2.6.0, quicksort | `adapters/numpy_sort.py` | 732,091 | NumPy 2.6, quicksort |
| NumPy 2.6.0, heapsort | `adapters/numpy_sort.py` | 732,091 | NumPy 2.6, quicksort |
| Node.js 8.17.0 | `adapters/javascript_sort.js` | 716,035 | V8 until 6.9 |
| Node.js 8.17.0, typed arrays | `adapters/javascript_sort.js` | 716,035 | V8 until 6.9 |
| Node.js 10.24.1 | `adapters/javascript_sort.js` | 716,035 | V8 until 6.9 |
| Node.js 10.24.1, typed arrays | `adapters/javascript_sort.js` | 725,246 | V8 6 and 7, typed arrays |
| Node.js 11.15.0 | `adapters/javascript_sort.js` | 356,401 | CPython until 3.10, V8 until 2026 |
| Node.js 11.15.0, typed arrays | `adapters/javascript_sort.js` | 725,246 | V8 6 and 7, typed arrays |
| Node.js 12.22.12 | `adapters/javascript_sort.js` | 356,401 | CPython until 3.10, V8 until 2026 |
| Node.js 12.22.12, typed arrays | `adapters/javascript_sort.js` | 491,674 | glibc qsort, V8’s typed arrays |
| Node.js 16.20.2 | `adapters/javascript_sort.js` | 356,401 | CPython until 3.10, V8 until 2026 |
| Node.js 16.20.2, typed arrays | `adapters/javascript_sort.js` | 491,674 | glibc qsort, V8’s typed arrays |
| Node.js 20.20.2 | `adapters/javascript_sort.js` | 356,401 | CPython until 3.10, V8 until 2026 |
| Node.js 20.20.2, typed arrays | `adapters/javascript_sort.js` | 491,674 | glibc qsort, V8’s typed arrays |
| Node.js 26.15.1 | `adapters/javascript_sort.js` | 356,399 | CPython until 3.10, V8 until 2026 |
| Node.js 26.15.1, typed arrays | `adapters/javascript_sort.js` | 491,674 | glibc qsort, V8’s typed arrays |
| Node.js 22.24.0 | `adapters/javascript_sort.js` | 356,401 | CPython until 3.10, V8 until 2026 |
| Node.js 22.24.0, typed arrays | `adapters/javascript_sort.js` | 491,674 | glibc qsort, V8’s typed arrays |
| Bun 0.5.0 | `adapters/javascript_sort.js` | 521,058 | JavaScriptCore until 2023, SBCL |
| Bun 0.5.0, typed arrays | `adapters/javascript_sort.js` | 521,058 | JavaScriptCore until 2023, SBCL |
| Bun 1.0.0 | `adapters/javascript_sort.js` | 521,058 | JavaScriptCore until 2023, SBCL |
| Bun 1.0.0, typed arrays | `adapters/javascript_sort.js` | 521,058 | JavaScriptCore until 2023, SBCL |
| Bun 1.1.0 | `adapters/javascript_sort.js` | 521,058 | JavaScriptCore until 2023, SBCL |
| Bun 1.1.0, typed arrays | `adapters/javascript_sort.js` | 521,058 | JavaScriptCore until 2023, SBCL |
| Bun 1.2.0 | `adapters/javascript_sort.js` | 448,780 | JavaScriptCore 2024, Bun 1.2 |
| Bun 1.2.0, typed arrays | `adapters/javascript_sort.js` | 448,780 | JavaScriptCore 2024, Bun 1.2 |
| Bun 1.3.0 | `adapters/javascript_sort.js` | 398,572 | JavaScriptCore: 2025, Bun 1.3 |
| Bun 1.3.0, typed arrays | `adapters/javascript_sort.js` | 398,572 | JavaScriptCore: 2025, Bun 1.3 |
| Bun 1.4.0 | `adapters/javascript_sort.js` | 356,775 | JavaScriptCore 2026: Safari, Bun |
| Bun 1.4.0, typed arrays | `adapters/javascript_sort.js` | 385,248 | JavaScriptCore 2026, typed arrays |
| Bun 1.5.0 | `adapters/javascript_sort.js` | 356,623 | JavaScriptCore 2026: Safari, Bun |
| Bun 1.5.0, typed arrays | `adapters/javascript_sort.js` | 385,248 | JavaScriptCore 2026, typed arrays |
| SpiderMonkey 102 ESR | Sorting.js of Firefox 102 ESR, run in Node.js | 449,868 | SpiderMonkey until 2023 |
| SpiderMonkey 102 ESR, typed arrays | Sorting.js of Firefox 102 ESR, run in Node.js | 448,804 | SpiderMonkey until 2023, typed arrays |
| core-js | the npm package | 487,476 | core-js |
| npm: timsort | the npm package | 352,027 | Java since 11 |
| npm: array-timsort | the npm package | 352,027 | Java since 11 |
| Dart’s sort in sass | the npm package sass, which Dart compiled to JavaScript | 728,140 | Dart |
| OpenJDK 8 | `adapters/JavaSort.java` | 351,144 | Java 7 to 10 |
| OpenJDK 21 | `adapters/JavaSort.java` | 352,027 | Java since 11 |
| OpenJDK 21, legacy | `adapters/JavaSort.java` | 430,347 | Java’s legacy merge sort |
| glibc 2.39 qsort | `adapters/c_sort.c` | 491,674 | glibc qsort, V8’s typed arrays |
| musl qsort | `adapters/c_sort.c`, linked with this library | 1,285,298 | musl qsort: Smoothsort |
| macOS qsort.c | the source file, compiled with GCC | 627,486 | macOS qsort |
| FreeBSD qsort.c | the source file, compiled with GCC | 663,547 | FreeBSD qsort |
| NetBSD qsort.c | the source file, compiled with GCC | 663,547 | NetBSD qsort |
| OpenBSD qsort.c | the source file, compiled with GCC | 662,970 | OpenBSD qsort |
| OpenBSD heapsort.c | the source file, compiled with GCC | 744,155 | BSD heapsort |
| newlib qsort.c | the source file, compiled with GCC | 629,543 | newlib qsort |
| dietlibc qsort | `adapters/c_sort.c`, linked with this library | 960,861 | dietlibc qsort |
| klibc qsort | `adapters/c_sort.c`, linked with this library | 1,454,083 | klibc qsort: comb sort |
| uClibc stdlib.c | the source file, compiled with GCC | 821,185 | uClibc qsort: Shellsort |
| glibc 2.36 quicksort | the source file, compiled with GCC | 813,092 | glibc’s old quicksort |
| Ruby util.c qs6 | the source file, compiled with GCC | 601,843 | Ruby’s own quicksort |
| Wine misc.c | the source file, compiled with GCC | 819,795 | Wine: qsort |
| PostgreSQL sort_template.h | the source file, compiled with GCC | 686,880 | PostgreSQL |
| Linux 4.19 sort.c | the file from lib/, compiled with GCC | 1,150,216 | Heapsort, the usual way |
| Linux 4.19 list_sort.c | the file from lib/, compiled with GCC | 521,068 | Linux list_sort until 5.1 |
| Linux 5.4 sort.c | the file from lib/, compiled with GCC | 729,729 | Linux sort until 6.8 |
| Linux 5.4 list_sort.c | the file from lib/, compiled with GCC | 500,573 | Linux list_sort until 7.0 |
| Linux 6.1 sort.c | the file from lib/, compiled with GCC | 729,729 | Linux sort until 6.8 |
| Linux 6.1 list_sort.c | the file from lib/, compiled with GCC | 500,573 | Linux list_sort until 7.0 |
| Linux 6.9 sort.c | the file from lib/, compiled with GCC | 724,829 | Linux sort since 6.9 |
| Linux 6.9 list_sort.c | the file from lib/, compiled with GCC | 500,573 | Linux list_sort until 7.0 |
| Linux 6.12 sort.c | the file from lib/, compiled with GCC | 724,829 | Linux sort since 6.9 |
| Linux 6.12 list_sort.c | the file from lib/, compiled with GCC | 500,573 | Linux list_sort until 7.0 |
| Linux 7.1 list_sort.c | the file from lib/, compiled with GCC | 500,565 | Linux list_sort since 7.1 |
| libstdc++ 13 std::sort | `adapters/cpp_sort.cpp` | 842,776 | libstdc++ std::sort |
| libc++ 14 std::sort | `adapters/cpp_sort.cpp` | 785,724 | libc++ std::sort 14 |
| libc++ 15 std::sort | `adapters/cpp_sort.cpp` | 777,225 | libc++ std::sort 15 and 16 |
| libc++ 16 std::sort | `adapters/cpp_sort.cpp` | 777,225 | libc++ std::sort 15 and 16 |
| libc++ 17 std::sort | `adapters/cpp_sort.cpp` | 740,592 | libc++ std::sort since 17 |
| libc++ 19 std::sort | `adapters/cpp_sort.cpp` | 740,592 | libc++ std::sort since 17 |
| libc++ 20 std::sort | `adapters/cpp_sort.cpp` | 740,592 | libc++ std::sort since 17 |
| libc++ 18 std::sort | `adapters/cpp_sort.cpp` | 740,592 | libc++ std::sort since 17 |
| libstdc++ 13 std::stable_sort | `adapters/cpp_sort.cpp` | 544,404 | libstdc++ std::stable_sort |
| libc++ 14 std::stable_sort | `adapters/cpp_sort.cpp` | 1,121,021 | libc++ std::stable_sort |
| libc++ 15 std::stable_sort | `adapters/cpp_sort.cpp` | 1,121,021 | libc++ std::stable_sort |
| libc++ 16 std::stable_sort | `adapters/cpp_sort.cpp` | 1,121,021 | libc++ std::stable_sort |
| libc++ 17 std::stable_sort | `adapters/cpp_sort.cpp` | 1,121,021 | libc++ std::stable_sort |
| libc++ 19 std::stable_sort | `adapters/cpp_sort.cpp` | 1,121,021 | libc++ std::stable_sort |
| libc++ 20 std::stable_sort | `adapters/cpp_sort.cpp` | 1,121,021 | libc++ std::stable_sort |
| libc++ 18 std::stable_sort | `adapters/cpp_sort.cpp` | 1,121,021 | libc++ std::stable_sort |
| libstdc++ 13 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 719,368 | libstdc++ and Microsoft C++ std::sort_heap |
| libc++ 14 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 1,165,941 | libc++ std::sort_heap until 14, Zig |
| libc++ 15 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 736,155 | libc++ std::sort_heap since 15 |
| libc++ 16 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 736,155 | libc++ std::sort_heap since 15 |
| libc++ 17 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 736,155 | libc++ std::sort_heap since 15 |
| libc++ 19 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 736,155 | libc++ std::sort_heap since 15 |
| libc++ 20 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 736,155 | libc++ std::sort_heap since 15 |
| libc++ 18 make_heap, sort_heap | `adapters/cpp_sort.cpp` | 736,155 | libc++ std::sort_heap since 15 |
| libc++ 12 std::sort | `adapters/cpp_sort.cpp` | 789,965 | libc++ std::sort until 13 |
| libc++ 12 std::sort, strings | `adapters/cpp_sort.cpp` | 726,123 | libc++ std::sort until 13, other types |
| libc++ 14 std::sort, strings | `adapters/cpp_sort.cpp` | 720,285 | libc++ std::sort 14, other types |
| libc++ 16 std::sort, strings | `adapters/cpp_sort.cpp` | 711,601 | libc++ std::sort 15 and 16, other types |
| libc++ 18 std::sort, strings | `adapters/cpp_sort.cpp` | 740,592 | libc++ std::sort since 17 |
| libc++ 18 std::stable_sort, strings | `adapters/cpp_sort.cpp` | 491,922 | libc++ std::stable_sort, other types |
| Microsoft STL std::sort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 917,789 | Microsoft C++ std::sort |
| Microsoft STL std::stable_sort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 667,808 | Microsoft C++ std::stable_sort |
| Microsoft STL make_heap, sort_heap | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 719,368 | libstdc++ and Microsoft C++ std::sort_heap |
| pdqsort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 720,769 | pdqsort |
| pdqsort branchless | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 710,516 | pdqsort, branchless |
| cpp-TimSort 1.0.0 | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 351,307 | cpp-TimSort 1.0 and 2.0 |
| cpp-TimSort 1.3.0 | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 355,895 | cpp-TimSort |
| cpp-TimSort 2.0.0 | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 351,307 | cpp-TimSort 1.0 and 2.0 |
| cpp-TimSort 2.1.0 | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 355,895 | cpp-TimSort |
| cpp-TimSort 3.0.0 | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 355,895 | cpp-TimSort |
| cpp-TimSort 3.0.1 | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 355,895 | cpp-TimSort |
| Nix sort.hh | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 428,982 | Nix: Peeksort |
| Rust 1.55.0 | `adapters/rust_sort.rs` | 416,617 | Rust until 1.68 |
| Rust 1.55.0, sort_unstable | `adapters/rust_sort.rs` | 672,364 | Rust until 1.68, unstable |
| Rust 1.60.0 | `adapters/rust_sort.rs` | 416,617 | Rust until 1.68 |
| Rust 1.60.0, sort_unstable | `adapters/rust_sort.rs` | 672,364 | Rust until 1.68, unstable |
| Rust 1.67.1 | `adapters/rust_sort.rs` | 416,617 | Rust until 1.68 |
| Rust 1.67.1, sort_unstable | `adapters/rust_sort.rs` | 672,364 | Rust until 1.68, unstable |
| Rust 1.68.2 | `adapters/rust_sort.rs` | 416,617 | Rust until 1.68 |
| Rust 1.68.2, sort_unstable | `adapters/rust_sort.rs` | 672,364 | Rust until 1.68, unstable |
| Rust 1.69.0 | `adapters/rust_sort.rs` | 412,175 | Rust 1.69 to 1.80 |
| Rust 1.69.0, sort_unstable | `adapters/rust_sort.rs` | 664,781 | Rust 1.69 to 1.74, unstable |
| Rust 1.70.0 | `adapters/rust_sort.rs` | 412,175 | Rust 1.69 to 1.80 |
| Rust 1.70.0, sort_unstable | `adapters/rust_sort.rs` | 664,781 | Rust 1.69 to 1.74, unstable |
| Rust 1.71.1 | `adapters/rust_sort.rs` | 412,175 | Rust 1.69 to 1.80 |
| Rust 1.71.1, sort_unstable | `adapters/rust_sort.rs` | 664,781 | Rust 1.69 to 1.74, unstable |
| Rust 1.80.1 | `adapters/rust_sort.rs` | 412,175 | Rust 1.69 to 1.80 |
| Rust 1.80.1, sort_unstable | `adapters/rust_sort.rs` | 664,768 | Rust 1.75 to 1.80, unstable |
| Rust 1.81.0 | `adapters/rust_sort.rs` | 471,883 | Rust: driftsort |
| Rust 1.81.0, sort_unstable | `adapters/rust_sort.rs` | 651,974 | Rust: ipnsort for small numbers |
| Rust 1.100.1 | `adapters/rust_sort.rs` | 471,883 | Rust: driftsort |
| Rust 1.100.1, sort_unstable | `adapters/rust_sort.rs` | 651,974 | Rust: ipnsort for small numbers |
| Rust 1.100.1, large elements | `adapters/rust_sort.rs` | 472,659 | Rust: driftsort for large elements |
| Rust 1.100.1, sort_unstable, large elements | `adapters/rust_sort.rs` | 630,722 | Rust: ipnsort for large elements |
| Rust 1.100.1, elements with a Cell | `adapters/rust_sort.rs` | 484,654 | Rust: driftsort for types with interior mutability |
| Rust 1.100.1, sort_unstable, elements with a Cell | `adapters/rust_sort.rs` | 643,371 | Rust: ipnsort for types with interior mutability |
| Rust 1.100.1, elements that cannot be copied | `adapters/rust_sort.rs` | 471,883 | Rust: driftsort |
| Rust 1.100.1, sort_unstable, elements that cannot be copied | `adapters/rust_sort.rs` | 634,128 | Rust: ipnsort for elements of 16 bytes |
| Go 1.27 | `adapters/go_sort.go` | 638,736 | Go since 1.19 |
| Go 1.27, stable | `adapters/go_sort.go` | 521,878 | Go, stable |
| Go 1.18 | `adapters/go_sort.go` | 661,414 | Go until 1.18 |
| Go 1.18, stable | `adapters/go_sort.go` | 521,878 | Go, stable |
| .NET 8 | `adapters/csharp/` | 736,659 | .NET |
| .NET 8 LINQ | `adapters/csharp/` | 751,638 | .NET LINQ |
| PHP 8.3 | `adapters/php_sort.php` | 731,852 | PHP since 8.0 |
| PHP 7.4 zend_sort.c | the source file, compiled with GCC | 718,604 | PHP 7 |
| Perl 5.38 | `adapters/perl_sort.pl` | 353,793 | Perl |
| Ruby 3.3 | `adapters/ruby_sort.rb` | 491,674 | glibc qsort, V8’s typed arrays |
| Lua 5.1 | `adapters/lua_sort.lua` | 762,352 | Lua until 5.2, LuaJIT |
| Lua 5.4 | `adapters/lua_sort.lua` | 733,946 | Lua 5.3 and later |
| LuaJIT | `adapters/lua_sort.lua` | 762,352 | Lua until 5.2, LuaJIT |
| Tcl 8.6 | `adapters/tcl_sort.tcl` | 521,058 | Tcl |
| OCaml 4.14 List.sort | `adapters/ocaml_sort.ml` | 503,190 | OCaml List.sort |
| OCaml 4.14 Array.sort | `adapters/ocaml_sort.ml` | 881,567 | OCaml Array.sort |
| OCaml 4.14 Array.stable_sort | `adapters/ocaml_sort.ml` | 489,997 | OCaml Array.stable_sort |
| GHC 9.4.7 | `adapters/HaskellSort.hs` | 406,884 | Haskell until GHC 9.10 |
| GHC HEAD OldList.hs | the module Data.OldList of GHC HEAD, compiled with GHC 9.4.7 | 405,468 | Haskell since GHC 9.12 |
| Erlang/OTP 25 | `adapters/erlang_sort.escript` | 410,658 | Erlang and Elixir |
| Nim 1.6 | `adapters/nim_sort.nim` | 453,247 | Nim |
| D, 8 bytes | `adapters/d_sort.d` | 1,558,664 | D, elements of 8 bytes |
| D, stable | `adapters/d_sort.d` | 369,915 | D, stable |
| D, 4 bytes | `adapters/d_sort.d` | 2,710,262 | D, elements of 4 bytes |
| D, 16 bytes | `adapters/d_sort.d` | 1,067,762 | D, elements of 16 bytes |
| D, 32 bytes | `adapters/d_sort.d` | 874,654 | D, large elements |
| Crystal 1.11.2 | `adapters/crystal_sort.cr` | 421,136 | Crystal |
| Crystal 1.11.2, unstable | `adapters/crystal_sort.cr` | 802,403 | Crystal, unstable |
| Zig 0.17.1 pdq | a program in Zig | 692,725 | Zig std.sort.pdq |
| Zig 0.17.1 block | a program in Zig | 502,465 | Zig std.sort.block |
| Zig 0.17.1 heap | a program in Zig | 1,165,941 | libc++ std::sort_heap until 14, Zig |
| Kuroko 1.5.0rc2 | `adapters/kuroko_sort.krk` | 387,126 | Kuroko |
| AssemblyScript 0.28 | a WebAssembly module, run in Node.js | 474,525 | AssemblyScript |
| AssemblyScript 0.28 -Oz | a WebAssembly module, run in Node.js | 551,809 | AssemblyScript, compiled for size |
| sebawild/powersort: powersort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 482,673 | Powersort, C++ reference |
| sebawild/powersort: powersort-half | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 483,059 | Powersort, C++ reference, copying the smaller run |
| sebawild/powersort: powersort-bitonic | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 498,366 | Powersort, C++ reference, bitonic merging |
| sebawild/powersort: peeksort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 460,613 | Peeksort, C++ reference |
| sebawild/powersort: powersort4 | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 486,494 | 4-way Powersort, C++ reference |
| sebawild/powersort: timsort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 364,397 | cpp-TimSort before 1.0 |
| sebawild/powersort: trotsort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 473,111 | Trotsort |
| sebawild/powersort: trotsort-binary | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 385,806 | Trotsort with binary insertion |
| R 4.3.3 | `adapters/r_sort.R` | 919,074 | R: Shellsort |
| Hare, December 2026 | `adapters/hare_sort.ha` | 391,230 | Hare |
| Swift 6.0.3 | `adapters/swift_sort.swift` | 612,227 | Swift 5 and 6 |
| Julia 1.6.7 | `adapters/julia_sort.jl` | 535,207 | Julia until 1.8 |
| Julia 1.8.5 | `adapters/julia_sort.jl` | 535,207 | Julia until 1.8 |
| Julia 1.9.4 | `adapters/julia_sort.jl` | 736,465 | Julia 1.9 and 1.10 |
| Julia 1.10.4 | `adapters/julia_sort.jl` | 736,465 | Julia 1.9 and 1.10 |
| Julia 1.12.3 | `adapters/julia_sort.jl` | 732,332 | Julia 1.11 and 1.12 |
| Julia 1.13.0 | `adapters/julia_sort.jl` | 746,360 | Julia 1.13 |
| Julia 1.11.7 | `adapters/julia_sort.jl` | 732,332 | Julia 1.11 and 1.12 |
| SBCL 2.2.9 vector | `adapters/lisp_sort.lisp` | 1,150,216 | Heapsort as in CLRS |
| SBCL 2.2.9 stable-vector | `adapters/lisp_sort.lisp` | 521,058 | JavaScriptCore until 2023, SBCL |
| SBCL 2.2.9 list | `adapters/lisp_sort.lisp` | 435,579 | SBCL, lists |
| GNU Emacs 29.3 | `adapters/emacs_sort.el` | 354,283 | CPython 3.11 and 3.12, PyPy, Emacs |
| SQLite 3.55 | `adapters/sqlite_sort.py` | 508,232 | SQLite |
| SWI-Prolog 9.0.4 predsort | `adapters/prolog_sort.pl` | 491,674 | glibc qsort, V8’s typed arrays |
| Free Pascal 3.2.2 | `adapters/pascal_sort.pas` | 946,559 | Free Pascal |
| gawk 5.2 asort | `adapters/awk_sort.awk` | 491,674 | glibc qsort, V8’s typed arrays |
| Vim 9.1 | `adapters/vim_sort.vim` | 491,973 | glibc qsort, V8’s typed arrays |
| Raku 2022.12 | `adapters/raku_sort.raku` | 521,058 | Raku |
| Racket 8.10 | `adapters/racket_sort.rkt` | 496,096 | Racket |
| Chez Scheme 9.5.8 | `adapters/chez_sort.ss` | 414,943 | Chez Scheme |
| CHICKEN 5.3 | `adapters/chicken_sort.scm` | 491,674 | Guile and CHICKEN Scheme, lists |
| Guile 3.0 list | `adapters/guile_sort.scm` | 491,674 | Guile and CHICKEN Scheme, lists |
| GLib 2.80 g_list_sort | `adapters/glib_sort.c` | 491,674 | GLib lists |
| GLib 2.80 g_array_sort | `adapters/glib_sort.c` | 491,674 | glibc qsort, V8’s typed arrays |
| Boost pdqsort | `adapters/cpp_sort.cpp` with its header, compiled with GCC | 720,769 | pdqsort |
| Luau | the same program for Luau | 751,459 | Luau |
| QuickJS 2021-03-27 | `adapters/javascript_sort.js`, without files | 679,892 | QuickJS |
| Duktape 2.7 | `adapters/javascript_sort.js`, without files | 800,191 | Duktape |
| Hermes Sorting.cpp | Sorting.cpp, compiled with GCC | 729,839 | Hermes |
| algs4 Insertion | the class of algs4, called from Java | 2,890,717 | Insertion sort (algs4 Insertion) |
| algs4 InsertionX | the class of algs4, called from Java | 2,893,550 | Insertion sort with a sentinel (algs4 InsertionX) |
| algs4 BinaryInsertion | the class of algs4, called from Java | 583,306 | Binary insertion sort (algs4 BinaryInsertion) |
| algs4 Selection | the class of algs4, called from Java | 3,521,986 | Selection sort (algs4 Selection) |
| algs4 Shell | the class of algs4, called from Java | 821,170 | Shellsort (algs4 Shell) |
| algs4 Merge | the class of algs4, called from Java | 504,621 | Merge sort, top down (algs4 Merge) |
| algs4 MergeBU | the class of algs4, called from Java | 521,058 | JavaScriptCore until 2023, SBCL |
| algs4 MergeX | the class of algs4, called from Java | 437,114 | Merge sort with improvements (algs4 MergeX) |
| algs4 Quick | the class of algs4, called from Java | 805,693 | Quicksort (algs4 Quick) |
| algs4 Quick3way | the class of algs4, called from Java | 702,198 | 3-way quicksort (algs4 Quick3way) |
| algs4 QuickX | the class of algs4, called from Java | 1,022,977 | Quicksort with improvements (algs4 QuickX) |
| algs4 QuickBentleyMcIlroy | the class of algs4, called from Java | 862,684 | Quicksort by Bentley and McIlroy (algs4 QuickBentleyMcIlroy) |
| algs4 Heap | the class of algs4, called from Java | 1,150,216 | Heapsort, the usual way |
| Guile 3.0 vector | `adapters/guile_sort.scm` | 813,092 | glibc’s old quicksort |
| Chrome 159 | the page |  | V8 since 2026: Chrome, Node.js |
| Chrome 159, typed arrays | the page |  | glibc qsort, V8’s typed arrays |
| Firefox 155 | the page |  | SpiderMonkey |
| Firefox 155, typed arrays | the page |  | SpiderMonkey |
| WebKit 26.6 (Safari) | the page |  | JavaScriptCore 2026: Safari, Bun |
| WebKit 26.6 (Safari), typed arrays | the page |  | JavaScriptCore 2026, typed arrays |

## Since then

`npm run test:newest` and `npm run test:browsers` let newer versions sort, and compare only the verdicts. On 29 December 2026 they were named like the versions above:

- CPython 3.15.3 and 3.16.0a3, NumPy 2.6.0, Node.js 26.15.1 and 27.0.0 alpha (V8 15.6), Bun 1.5.1 canary, OpenJDK 28 early access, Go 1.27.5, Rust 1.103 nightly, .NET 11.0.1, Julia 1.15 dev
- Chromium 161, Firefox 162, WebKit 27.2: arrays, typed arrays, and the card
