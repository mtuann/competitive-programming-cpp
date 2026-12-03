// Stress test: SkipList (insert / erase / contains / ceil / floor) vs std::set, with the structure checked
// after every operation (every level sorted, every level a sublist of the level below, size, top); plus the
// demo, the worked example of the topic page, and the expected search cost on 2*10^5 keys.
#define main template_demo_main
#include "skiplist-ordered-set.cpp"
#undef main

#include <cassert>
#include <set>

static void check(SkipList& s, const set<long long>& ref) {
    vector<long long> lvl0;
    for (int v = s.next(0, 0); v; v = s.next(v, 0)) lvl0.push_back(s.key[v]);
    assert(vector<long long>(ref.begin(), ref.end()) == lvl0);
    assert(s.size() == (int)ref.size());
    int maxh = 1;
    for (int v = s.next(0, 0); v; v = s.next(v, 0)) maxh = max(maxh, s.h[v]);
    assert(s.top == maxh);  // the top shrinks back after erases
    for (int l = 1; l < s.top; ++l) {  // level l: sorted, and every node on it has height > l
        int below = s.next(0, l - 1);
        for (int v = s.next(0, l); v; v = s.next(v, l)) {
            assert(s.h[v] > l);
            while (below && below != v) below = s.next(below, l - 1);  // v also appears on level l - 1
            assert(below == v);
        }
    }
    for (int l = s.top; l < SkipList::MAXH; ++l) assert(s.next(0, l) == 0);
}

int main() {
    template_demo_main();
    // The API on a few keys: duplicates, misses, exact hits, no ceil / floor at the ends.
    {
        SkipList s(7);
        for (long long x : {30, 10, 50, 20, 40}) assert(s.insert(x));
        assert(!s.insert(30));
        assert(s.erase(20) && !s.erase(20));
        assert(s.key[s.ceil(21)] == 30 && s.key[s.floor(21)] == 10);
        assert(s.key[s.ceil(30)] == 30 && s.key[s.floor(30)] == 30);
        assert(s.ceil(51) == 0 && s.floor(9) == 0);
        assert(s.size() == 4);
    }
    // Random operations vs std::set, small key ranges (many duplicates and misses) and large ones.
    mt19937_64 rng(20261203);
    for (int round = 0; round < 3000; ++round) {
        SkipList s(rng());
        set<long long> ref;
        long long hi = round % 3 == 0 ? 8 : round % 3 == 1 ? 60 : 1000000000000LL;
        int q = 1 + rng() % 60;
        for (int k = 0; k < q; ++k) {
            long long x = (long long)(rng() % (hi + 1)) - (round % 5 == 0 ? hi / 2 : 0);
            int t = rng() % 5;
            if (t == 0 || t == 1) assert(s.insert(x) == ref.insert(x).second);
            else if (t == 2) assert(s.erase(x) == (ref.erase(x) > 0));
            else if (t == 3) {
                auto it = ref.lower_bound(x);
                int v = s.ceil(x);
                assert((it == ref.end()) == (v == 0));
                if (v) assert(s.key[v] == *it);
                assert(s.contains(x) == (ref.count(x) > 0));
            } else {
                auto it = ref.upper_bound(x);
                int v = s.floor(x);
                assert((it == ref.begin()) == (v == 0));
                if (v) assert(s.key[v] == *prev(it));
            }
            check(s, ref);
        }
    }
    // Expected cost: 2*10^5 random keys; a search makes about 2 log2 n comparisons (Pugh's bound
    // log2(n)/p + 1/(1-p) = 2 log2 n + 2 for p = 1/2), the structure has about 2 links per key.
    {
        const int N = 200000;
        SkipList s(42);
        set<long long> ref;
        while ((int)ref.size() < N) {
            long long x = rng() % 1000000000;
            s.insert(x), ref.insert(x);
        }
        long long links = 0;
        for (int v = s.next(0, 0); v; v = s.next(v, 0)) links += s.h[v];
        assert(links < 2.1 * N && links > 1.9 * N);
        long long steps = 0;
        const int Q = 20000;
        for (int k = 0; k < Q; ++k) {
            long long x = rng() % 1000000000;
            int v = 0;
            for (int l = s.top - 1; l >= 0; --l) {
                while (s.next(v, l) && s.key[s.next(v, l)] < x) v = s.next(v, l), ++steps;
                ++steps;  // the comparison that stops on this level
            }
        }
        double avg = (double)steps / Q;
        assert(avg < 2 * 17.61 + 2 + 3 && s.top <= 30);
        cerr << "n = " << N << ": top = " << s.top << ", links per key = " << (double)links / N
             << ", comparisons per search = " << avg << '\n';
    }
    return 0;
}
