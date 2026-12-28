// Stress test: TreapOrderedSet (treap-key-ordered-set.cpp) against std::set: random insert_unique, erase_key, contains,
// order_of_key (number of keys < x) and kth_key (0-based) on small key ranges, plus 2 * 10^5 sorted insertions.
#define main template_demo_main
#include "treap-key-ordered-set.cpp"
#undef main

#include <cassert>
#include <set>

int main() {
    mt19937 g(20261203);
    for (int round = 0; round < 2000; ++round) {
        TreapOrderedSet<int> t;
        set<int> s;
        int range = 1 + (int)(g() % 30);
        for (int op = 0; op < 60; ++op) {
            int x = (int)(g() % range);
            int type = (int)(g() % 4);
            if (type == 0) assert(t.insert_unique(x) == s.insert(x).second);
            else if (type == 1) assert(t.erase_key(x) == (s.erase(x) > 0));
            else if (type == 2) assert(t.contains(x) == (s.count(x) > 0));
            else {
                assert(t.order_of_key(x) == (int)distance(s.begin(), s.lower_bound(x)));
                int k = (int)(g() % (s.size() + 2)) - 1, out = -1;
                bool ok = t.kth_key(k, out);
                assert(ok == (k >= 0 && k < (int)s.size()));
                if (ok) assert(out == *next(s.begin(), k));
            }
            assert(t.size() == (int)s.size());
            assert(t.empty() == s.empty());
        }
    }
    TreapOrderedSet<int> big;
    for (int i = 0; i < 200000; ++i) big.insert_unique(i);
    int out = -1;
    assert(big.kth_key(123456, out) && out == 123456 && big.order_of_key(1000) == 1000);
    cout << "ok\n";
    return 0;
}
