/* Sorts every probe on stdin with the C library's qsort and prints which elements it compared. See README.md for the format.
 * cc -O1 c_sort.c -o c_sort */
#include <stdio.h>
#include <stdlib.h>

#define CAP 50                                          /* write down at most 50 n questions for n elements */
typedef struct { int key, id; } E;
static long asked, most;

static int cmp(const void *p, const void *q) {
    const E *x = p, *y = q;
    if (asked++ < most) printf("%d %d ", x->id, y->id);
    return (x->key > y->key) - (x->key < y->key);
}

#ifndef SORT
#define SORT(a, n) qsort(a, n, sizeof(E), cmp)      /* <-- put the sort to be tested here */
#endif

int main(void) {
    static char line[1 << 22];
    static E a[1 << 18];
    while (fgets(line, sizeof line, stdin)) {
        if (line[0] == '#') { fputs(line, stdout); continue; }
        size_t n = 0;
        for (char *p = line; ; n++) {
            while (*p == ' ') p++;
            if (*p < '0' || *p > '9') break;
            int k = 0; while (*p >= '0' && *p <= '9') k = 10 * k + (*p++ - '0');
            a[n].key = k; a[n].id = (int) n;
        }
        asked = 0; most = CAP * (long) n;
        SORT(a, n);
        putchar('|');
        for (size_t i = 0; i < n; i++) printf(" %d", a[i].id);
        putchar('\n');
    }
    return 0;
}
