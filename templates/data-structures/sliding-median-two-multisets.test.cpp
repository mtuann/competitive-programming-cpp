// Stress test: SlidingMedian / sliding_median vs sorting every window; also the invariants of lo and hi.
#define main template_demo_main
#include "sliding-median-two-multisets.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

static vector<long long> brute(const vector<long long> &a, int k) {
    vector<long long> out;
    for (int i = 0; i + k <= (int)a.size(); ++i) {
        vector<long long> w(a.begin() + i, a.begin() + i + k);
        sort(w.begin(), w.end());
        out.push_back(w[(k - 1) / 2]);   // lower median
    }
    return out;
}

int main() {
    // The template's demo and the worked example of the topic page.
    {
        vector<int> a = {1, 3, -1, -3, 5, 3, 6, 7};
        assert((sliding_median(a, 3) == vector<int>{1, -1, -1, 3, 5, 6}));
        assert((sliding_median(vector<int>{2, 4, 3, 5, 8, 1, 2, 1}, 3) == vector<int>{3, 4, 5, 5, 2, 1}));
        assert((sliding_median(a, 2) == vector<int>{1, -1, -3, -3, 3, 3, 6}));
        assert(sliding_median(a, 0).empty() && sliding_median(a, 9).empty());
        assert((sliding_median(vector<int>{4}, 1) == vector<int>{4}));
    }
    // Duplicates: erase removes exactly one copy.
    {
        SlidingMedian<int> s;
        s.add(5), s.add(5), s.add(5), s.add(1);
        assert(s.median() == 5);
        assert(s.erase(5) && s.median() == 5 && s.erase(5) && s.median() == 1);
        assert(!s.erase(42));
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 1500; ++round) {
        int n = 1 + rng() % 25, k = 1 + rng() % n;
        long long span = (round % 2) ? 3 : 1000000000LL;
        vector<long long> a(n);
        for (auto &x : a) x = (long long)(rng() % (2 * span + 1)) - span;
        assert(sliding_median(a, k) == brute(a, k));
        // invariants after arbitrary adds and erases
        SlidingMedian<long long> s;
        multiset<long long> ref;
        for (int op = 0; op < 40; ++op) {
            if (ref.empty() || rng() % 3) {
                long long x = a[rng() % n];
                s.add(x), ref.insert(x);
            } else {
                auto it = ref.begin();
                advance(it, rng() % ref.size());
                assert(s.erase(*it));
                ref.erase(it);
            }
            assert(s.lo.size() == s.hi.size() || s.lo.size() == s.hi.size() + 1);
            if (!s.hi.empty()) assert(*prev(s.lo.end()) <= *s.hi.begin());
            if (!ref.empty()) {
                auto mid = ref.begin();
                advance(mid, (ref.size() - 1) / 2);
                assert(s.median() == *mid);
            }
        }
    }
    return 0;
}
