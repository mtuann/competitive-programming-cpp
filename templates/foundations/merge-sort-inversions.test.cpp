// Stress test: sort_count_inversions vs the O(n^2) pair count and std::stable_sort on random arrays
// (many duplicates, sorted, reverse, all equal), plus stability on (key, id) records, the comparison
// count bound and a large reverse-sorted array whose answer does not fit in int.
#define main template_demo_main
#include "merge-sort-inversions.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

struct Rec {
    int key, id;
    bool operator<(const Rec &o) const { return key < o.key; }  // ids are NOT compared
};

struct Counted {                                   // counts the comparisons the sort makes
    int v;
    static long long cmp;
    bool operator<(const Counted &o) const { ++cmp; return v < o.v; }
};
long long Counted::cmp = 0;

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int round = 0; round < 20000; ++round) {
        int n = (int)rnd(0, 40);
        int shape = (int)rnd(0, 4);
        long long range = rnd(0, 1) ? 3 : 1000;
        vector<long long> a(n);
        for (auto &x : a) x = rnd(-range, range);
        if (shape == 1) sort(a.begin(), a.end());
        if (shape == 2) sort(a.rbegin(), a.rend());
        if (shape == 3 && n > 0) fill(a.begin(), a.end(), a[0]);
        long long brute = 0;
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j) brute += a[i] > a[j];
        vector<long long> s = a;
        sort(s.begin(), s.end());
        long long got = sort_count_inversions(a);
        assert(got == brute);
        assert(a == s);
    }
    // stability: equal keys keep their input order
    for (int round = 0; round < 2000; ++round) {
        int n = (int)rnd(1, 30);
        vector<Rec> r(n);
        for (int i = 0; i < n; ++i) r[i] = {(int)rnd(0, 3), i};
        vector<Rec> want = r;
        stable_sort(want.begin(), want.end());
        sort_count_inversions(r);
        for (int i = 0; i < n; ++i) assert(r[i].key == want[i].key && r[i].id == want[i].id);
    }
    // the page's example and the comparison bound n * ceil(log2 n)
    vector<int> ex = {5, 2, 8, 4, 7, 1, 3, 6};
    assert(sort_count_inversions(ex) == 15);
    for (int n : {1, 2, 5, 8, 100, 1000, 1023, 1025}) {
        vector<Counted> c(n);
        for (int i = 0; i < n; ++i) c[i].v = (int)rnd(0, 1000000);
        Counted::cmp = 0;
        sort_count_inversions(c);
        int lg = 0;
        while ((1 << lg) < n) ++lg;
        assert(Counted::cmp <= (long long)n * lg);
    }
    // n = 1e5 reverse sorted: n(n - 1) / 2 = 4 999 950 000 > INT_MAX
    vector<int> rev(100000);
    for (int i = 0; i < 100000; ++i) rev[i] = 100000 - i;
    assert(sort_count_inversions(rev) == 4999950000LL);
    for (int i = 0; i < 100000; ++i) assert(rev[i] == i + 1);
    cout << "merge-sort-inversions: all tests passed\n";
    return 0;
}
