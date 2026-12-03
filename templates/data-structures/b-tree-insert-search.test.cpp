// Stress test: BTree (b-tree-insert-search.cpp, the insert-only starter) against std::set for minimum
// degrees 2, 3 and 4: random inserts and membership queries on small key ranges, then 2 * 10^5 sorted inserts.
#define main template_demo_main
#include "b-tree-insert-search.cpp"
#undef main

#include <random>
#include <set>

template <int TM>
void rounds(mt19937& g, int count) {
    for (int round = 0; round < count; ++round) {
        BTree<int, TM> t;
        set<int> s;
        int range = 1 + (int)(g() % 80);
        for (int op = 0; op < 150; ++op) {
            int x = (int)(g() % range);
            if (g() % 2) t.insert(x), s.insert(x);
            assert(t.contains(x) == (s.count(x) > 0));
            int y = (int)(g() % range);
            assert(t.contains(y) == (s.count(y) > 0));
        }
    }
}

int main() {
    mt19937 g(20261203);
    rounds<2>(g, 800);
    rounds<3>(g, 500);
    rounds<4>(g, 300);
    BTree<int, 16> big;
    for (int i = 0; i < 200000; ++i) big.insert(i);
    for (int i = 0; i < 200000; i += 997) assert(big.contains(i) && !big.contains(-i - 1));
    cout << "ok\n";
    return 0;
}
