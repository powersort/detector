// Sorts every probe on stdin with a sort of Go's standard library and prints which elements it compared. See README.md for the format.
// go run go_sort.go [stable]
package main

import (
	"bufio"
	"os"
	"slices"
	"strconv"
	"strings"
)

const maxAsked = 50 // write down at most 50 n questions for n elements

type e struct{ key, id int }

func main() {
	stable := len(os.Args) > 1 && os.Args[1] == "stable"
	in, out := bufio.NewScanner(os.Stdin), bufio.NewWriter(os.Stdout)
	in.Buffer(make([]byte, 1<<22), 1<<26)
	for in.Scan() {
		line := in.Text()
		if strings.HasPrefix(line, "#") { out.WriteString(line + "\n"); continue }
		var a []e
		for i, s := range strings.Fields(line) { k, _ := strconv.Atoi(s); a = append(a, e{k, i}) }
		left := maxAsked * len(a)
		cmp := func(x, y e) int {
			if left--; left >= 0 { out.WriteString(strconv.Itoa(x.id) + " " + strconv.Itoa(y.id) + " ") }
			return x.key - y.key
		}
		if stable { slices.SortStableFunc(a, cmp) } else { slices.SortFunc(a, cmp) } // <-- put the sort to be tested here
		out.WriteString("|")
		for _, x := range a { out.WriteString(" " + strconv.Itoa(x.id)) }
		out.WriteString("\n")
	}
	out.Flush()
}
