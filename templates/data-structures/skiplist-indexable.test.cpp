// Stress test: IndexableSkipList (insert_at / erase_at / at) vs std::vector, with every width checked after
// every operation (the width of a link = position of its target - position of its source, the end = n + 1),
// plus the demo (CSES List Removals sample), a Josephus run, and a long list built by appending.
#define main template_demo_main
#include "skiplist-indexable.cpp"
#undef main

#include <cassert>

static void check(IndexableSkipList& s, const vector<long long>& ref) {
    assert(s.size() == (int)ref.size());
    vector<int> pos(s.val.size(), -1);
    pos[0] = 0;
    int p = 0;
    for (int v = s.next(0, 0); v; v = s.next(v, 0)) pos[v] = ++p, assert(s.val[v] == ref[p - 1]);
    assert(p == (int)ref.size());
    for (int l = 0; l < s.top; ++l)
        for (int v = 0;; v = s.next(v, l)) {
            int w = s.next(v, l);
            assert(s.width(v, l) == (w ? pos[w] : s.size() + 1) - pos[v]);
            if (!w) break;
            assert(s.h[w] > l);
        }
}

int main() {
    template_demo_main();
    {   // the demo: CSES List Removals sample
        IndexableSkipList s(3);
        vector<long long> a = {2, 6, 1, 4, 2}, got;
        for (long long x : a) s.insert_at(s.size() + 1, x);
        for (int p : {3, 1, 3, 1, 1}) got.push_back(s.erase_at(p));
        assert((got == vector<long long>{1, 2, 2, 6, 4}) && s.size() == 0);
    }
    {   // Josephus with step 2 (CSES Josephus Problem II, k = 1, n = 7): 2 4 6 1 5 3 7
        IndexableSkipList s(5);
        for (int i = 1; i <= 7; ++i) s.insert_at(i, i);
        vector<long long> got;
        int cur = 0;  // 0-based index of the next start
        while (s.size()) {
            cur = (cur + 1) % s.size();
            got.push_back(s.erase_at(cur + 1));
        }
        assert((got == vector<long long>{2, 4, 6, 1, 5, 3, 7}));
    }
    mt19937_64 rng(20261203);
    for (int round = 0; round < 3000; ++round) {
        IndexableSkipList s(rng());
        vector<long long> ref;
        int q = 1 + rng() % 60;
        for (int k = 0; k < q; ++k) {
            int t = rng() % 3;
            if (t == 0 || ref.empty()) {
                int p = 1 + rng() % (ref.size() + 1);
                long long x = rng() % 100;
                s.insert_at(p, x), ref.insert(ref.begin() + (p - 1), x);
            } else if (t == 1) {
                int p = 1 + rng() % ref.size();
                assert(s.erase_at(p) == ref[p - 1]);
                ref.erase(ref.begin() + (p - 1));
            } else {
                int p = 1 + rng() % ref.size();
                assert(s.at(p) == ref[p - 1]);
            }
            check(s, ref);
        }
    }
    {   // 2*10^5 elements appended, then removed from the front: the order comes back.
        const int N = 200000;
        IndexableSkipList s(9);
        for (int i = 1; i <= N; ++i) s.insert_at(i, i);
        for (int k = 1; k <= N; k += 997) assert(s.at(k) == k);
        for (int i = 1; i <= N; ++i) assert(s.erase_at(1) == i);
        assert(s.size() == 0 && s.top == 1);
    }
    return 0;
}
