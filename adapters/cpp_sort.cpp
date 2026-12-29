// Sorts every probe on stdin with a sort of the C++ standard library and prints which elements it compared. See README.md for the format.
// c++ -O1 -std=c++20 cpp_sort.cpp -o cpp_sort      ./cpp_sort [sort|stable_sort|heap]
#include <algorithm>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

static const long CAP = 50;      // write down at most 50 n questions for n elements
struct E { int key, id; };
static std::string out;
static long asked, most;

struct Less {
    bool operator()(const E &x, const E &y) const {
        if (asked++ < most) { out += std::to_string(x.id); out += ' '; out += std::to_string(y.id); out += ' '; }
        return x.key < y.key;
    }
};

template<class It> void sort(It begin, It end, const std::string &which) {      // <-- put the sort to be tested here
    if (which == "stable_sort") std::stable_sort(begin, end, Less());
    else if (which == "heap") { std::make_heap(begin, end, Less()); std::sort_heap(begin, end, Less()); }
    else std::sort(begin, end, Less());
}

int main(int argc, char **argv) {
    std::string which = argc > 1 ? argv[1] : "sort", line;
    while (std::getline(std::cin, line)) {
        if (!line.empty() && line[0] == '#') { std::cout << line << '\n'; continue; }
        std::istringstream in(line); std::vector<E> a;
        for (int k; in >> k;) a.push_back({k, (int) a.size()});
        out.clear(); asked = 0; most = CAP * (long) a.size(); sort(a.begin(), a.end(), which);
        out += '|'; for (const E &e : a) { out += ' '; out += std::to_string(e.id); }
        std::cout << out << '\n';
    }
}
