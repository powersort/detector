# Sorts every probe on stdin with gawk's asort and prints which elements it compared. See README.md for the format.
# gawk -f awk_sort.awk
BEGIN { CAP = 50 }      # write down at most 50 n questions for n elements
function ask(i1, v1, i2, v2,   p, q) { split(v1, p, " "); split(v2, q, " "); if (left-- > 0) trace = trace p[2] " " q[2] " "; return p[1] - q[1] }
/^#/ { print; next }
{
    delete a; delete b; for (i = 1; i <= NF; i++) a[i] = $i " " (i - 1); trace = ""; left = CAP * NF
    n = asort(a, b, "ask")      # <-- put the sort to be tested here
    r = "|"; for (i = 1; i <= n; i++) { split(b[i], q, " "); r = r " " q[2] } print trace r
}
