// Sorts every probe on stdin with a sort of D's standard library and prints which elements it compared. See README.md for the format.
// ldc2 -O -release d_sort.d      ./d_sort [stable]      (without -release, assertions in the library ask questions of their own)
import std.algorithm, std.array, std.conv, std.stdio, std.string;
enum CAP = 50;      // write down at most 50 n questions for n elements
struct E { int key, id; }
void main(string[] args) {
    foreach (line; stdin.byLineCopy) {
        if (line.startsWith("#")) { writeln(line); continue; }
        E[] a; foreach (i, k; line.split) a ~= E(k.to!int, cast(int) i);
        auto log = appender!string; size_t left = CAP * a.length;
        bool less(E x, E y) { if (left > 0) { left--; log.put(x.id.to!string); log.put(' '); log.put(y.id.to!string); log.put(' '); } return x.key < y.key; }
        if (args.length > 1 && args[1] == "stable") sort!(less, SwapStrategy.stable)(a); else sort!less(a);      // <-- put the sort to be tested here
        write(log.data, "|"); foreach (e; a) write(" ", e.id); writeln();
    }
}
