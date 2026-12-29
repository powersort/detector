/* Sorts every probe on stdin with a sort of GLib and prints which elements it compared. See README.md for the format.
 * cc -O1 glib_sort.c -o glib_sort $(pkg-config --cflags --libs glib-2.0)      ./glib_sort [list|array] */
#include <glib.h>
#include <stdio.h>
#include <string.h>

#define CAP 50                                          /* write down at most 50 n questions for n elements */
typedef struct { int key, id; } E;
static long asked, most;

static gint cmp(gconstpointer p, gconstpointer q) {
    const E *x = p, *y = q;
    if (asked++ < most) printf("%d %d ", x->id, y->id);
    return (x->key > y->key) - (x->key < y->key);
}

int main(int argc, char **argv) {
    static char line[1 << 22];
    static E a[1 << 18];
    int array = argc > 1 && !strcmp(argv[1], "array");
    while (fgets(line, sizeof line, stdin)) {
        if (line[0] == '#') { fputs(line, stdout); continue; }
        guint n = 0;
        for (char *p = line; ; n++) {
            while (*p == ' ') p++;
            if (*p < '0' || *p > '9') break;
            int k = 0; while (*p >= '0' && *p <= '9') k = 10 * k + (*p++ - '0');
            a[n].key = k; a[n].id = (int) n;
        }
        asked = 0; most = CAP * (long) n;
        if (array) {
            GArray *g = g_array_new(FALSE, FALSE, sizeof(E)); g_array_append_vals(g, a, n);
            g_array_sort(g, cmp);                       /* <-- put the sort to be tested here */
            putchar('|'); for (guint i = 0; i < n; i++) printf(" %d", g_array_index(g, E, i).id); g_array_free(g, TRUE);
        } else {
            GList *l = NULL; for (guint i = n; i--;) l = g_list_prepend(l, a + i);
            l = g_list_sort(l, cmp);                    /* <-- put the sort to be tested here */
            putchar('|'); for (GList *q = l; q; q = q->next) printf(" %d", ((E *) q->data)->id); g_list_free(l);
        }
        putchar('\n');
    }
    return 0;
}
