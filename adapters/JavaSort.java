import java.io.*;
import java.util.*;

/** Sorts every probe on stdin with Java's own sort for objects and prints which elements it compared. See README.md for the format.
 *  java JavaSort.java   (with -Djava.util.Arrays.useLegacyMergeSort=true: the merge sort that Java had before version 7) */
public class JavaSort {
    static final int CAP = 50;      // write down at most 50 n questions for n elements
    static final class E { final int key, id; E(int key, int id) { this.key = key; this.id = id; } }

    static void sort(E[] a, Comparator<E> cmp) { Arrays.sort(a, cmp); }      // <-- put the sort to be tested here

    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        PrintStream out = new PrintStream(new BufferedOutputStream(new FileOutputStream(FileDescriptor.out), 1 << 16));
        for (String line; (line = in.readLine()) != null; ) {
            if (line.startsWith("#")) { out.println(line); continue; }
            StringTokenizer t = new StringTokenizer(line);
            E[] a = new E[t.countTokens()];
            for (int i = 0; i < a.length; i++) a[i] = new E(Integer.parseInt(t.nextToken()), i);
            StringBuilder log = new StringBuilder(); int[] left = { CAP * a.length };
            sort(a, (x, y) -> { if (left[0]-- > 0) log.append(x.id).append(' ').append(y.id).append(' '); return Integer.compare(x.key, y.key); });
            log.append('|');
            for (E e : a) log.append(' ').append(e.id);
            out.println(log);
        }
        out.flush();
    }
}
