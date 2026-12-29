// Sorts every probe on stdin with a sort of .NET and prints which elements it compared. See README.md for the format.
// dotnet run --project csharp -- [linq]
using System; using System.Collections.Generic; using System.IO; using System.Linq; using System.Text;

class Program {
    const int CAP = 50;      // write down at most 50 n questions for n elements
    record E(int Key, int Id);
    static void Main(string[] args) {
        bool linq = args.Length > 0 && args[0] == "linq";
        using var output = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false), 1 << 16);
        for (string line; (line = Console.In.ReadLine()) != null;) {
            if (line.StartsWith('#')) { output.Write(line + "\n"); continue; }
            E[] a = line.Split(' ', StringSplitOptions.RemoveEmptyEntries).Select((k, i) => new E(int.Parse(k), i)).ToArray();
            var log = new StringBuilder(); int left = CAP * a.Length;
            Comparison<E> cmp = (x, y) => { if (left-- > 0) log.Append(x.Id).Append(' ').Append(y.Id).Append(' '); return x.Key.CompareTo(y.Key); };
            if (linq) a = a.OrderBy(e => e, Comparer<E>.Create(cmp)).ToArray(); else Array.Sort(a, cmp);      // <-- put the sort to be tested here
            output.Write(log); output.Write("| "); output.Write(string.Join(' ', a.Select(e => e.Id))); output.Write('\n');
        }
    }
}
