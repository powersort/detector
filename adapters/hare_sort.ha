// Sorts every probe on stdin with the sort of Hare's standard library and prints which elements it compared. See README.md for the format.
// hare run hare_sort.ha < probes.txt > traces.txt
use bufio;
use fmt;
use io;
use os;
use sort;
use strconv;
use strings;

def CAP: size = 50; // write down at most 50 n questions for n elements
type elem = struct { key: int, id: size };
let asked: size = 0;
let most: size = 0;

fn cmp(a: const *opaque, b: const *opaque) int = {
	const x = a: *elem, y = b: *elem;
	if (asked < most) fmt::print(x.id, y.id, "")!;
	asked += 1;
	return if (x.key < y.key) -1 else if (x.key > y.key) 1 else 0;
};

export fn main() void = {
	const scan = bufio::newscanner(os::stdin, 1 << 22);
	defer bufio::finish(&scan);
	for (const line => bufio::scan_line(&scan)!) {
		if (strings::hasprefix(line, "#")) {
			fmt::println(line)!;
			continue;
		};
		let a: []elem = [];
		defer free(a);
		const words = strings::tokenize(line, " ");
		for (const w => strings::next_token(&words)) {
			if (w != "") append(a, elem { key = strconv::stoi(w)!, id = len(a) })!;
		};
		asked = 0;
		most = CAP * len(a);
		sort::sort(a, size(elem), &cmp)!; // <-- put the sort to be tested here
		fmt::print("|")!;
		for (const e &.. a) fmt::print("", e.id)!;
		fmt::println()!;
	};
};
