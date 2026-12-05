// Stress test: MaxSplit ranges vs the definition (leftmost maximum owns each subarray exactly once), the call
// bound n * (floor(log2 n) + 2) on random, sorted, all-equal and "zigzag" arrays, and two applications against
// O(n^2) / O(n^3) brute forces: Codeforces 1156E (p_l + p_r = max) and Codeforces 1175F (subpermutations).
#define main template_demo_main
#include "max-split-smaller-side.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static mt19937_64 rng(20261204);

static int floor_log2(int n) {
    int k = 0;
    while ((2 << k) <= n) ++k;
    return k;
}

// Every subarray has exactly one owner, and it is the leftmost maximum.
static void check_ranges(const vector<int>& a) {
    int n = static_cast<int>(a.size()) - 1;
    MaxSplit ms(a);
    for (int l = 1; l <= n; ++l) {
        int m = l;
        for (int r = l; r <= n; ++r) {
            if (a[r] > a[m]) m = r;
            int owners = 0;
            for (int v = l; v <= r; ++v)
                if (ms.lo[v] <= l && r <= ms.hi[v]) ++owners, assert(v == m);
            assert(owners == 1);
        }
    }
}

static void check_calls(const vector<int>& a) {
    int n = static_cast<int>(a.size()) - 1;
    MaxSplit ms(a);
    long long seen = 0;
    long long calls = ms.for_each_smaller_side([&](int, int) { ++seen; }, [&](int, int) { ++seen; });
    assert(calls == seen);
    if (n > 0) assert(calls <= 1LL * n * (floor_log2(n) + 2));
}

static long long brute_special(const vector<int>& p) {
    int n = static_cast<int>(p.size()) - 1;
    long long ans = 0;
    for (int l = 1; l <= n; ++l) {
        int mx = 0;
        for (int r = l; r <= n; ++r) {
            mx = max(mx, p[r]);
            if (l < r && p[l] + p[r] == mx) ++ans;
        }
    }
    return ans;
}

// Codeforces 1175F with the template: [l, r] is a subpermutation iff its maximum equals its length and its values
// are distinct (values are >= 1). far[l] = the last r with a[l..r] distinct.
static long long count_subpermutations(const vector<int>& a) {
    int n = static_cast<int>(a.size()) - 1;
    vector<int> far(n + 2, n), last(n + 1, n + 1);
    for (int l = n; l >= 1; --l) {
        far[l] = min(l == n ? n : far[l + 1], last[a[l]] - 1);
        last[a[l]] = l;
    }
    MaxSplit ms(a);
    long long ans = 0;
    ms.for_each_smaller_side(
        [&](int m, int l) {
            int r = l + a[m] - 1;
            if (r >= m && r <= ms.hi[m] && far[l] >= r) ++ans;
        },
        [&](int m, int r) {
            int l = r - a[m] + 1;
            if (l <= m && l >= ms.lo[m] && far[l] >= r) ++ans;
        });
    return ans;
}

static long long brute_subpermutations(const vector<int>& a) {
    int n = static_cast<int>(a.size()) - 1;
    long long ans = 0;
    for (int l = 1; l <= n; ++l)
        for (int r = l; r <= n; ++r) {
            vector<int> seen(r - l + 2, 0);
            bool ok = true;
            for (int i = l; i <= r && ok; ++i) {
                if (a[i] > r - l + 1 || seen[a[i]]) ok = false;
                else seen[a[i]] = 1;
            }
            if (ok) ++ans;
        }
    return ans;
}

static vector<int> random_perm(int n) {
    vector<int> p(n + 1, 0);
    iota(p.begin() + 1, p.end(), 1);
    shuffle(p.begin() + 1, p.end(), rng);
    return p;
}

int main() {
    // Statement samples (Codeforces 1156E and 1175F).
    assert(count_special_segments({0, 3, 4, 1, 5, 2}) == 2);
    assert(count_special_segments({0, 1, 3, 2}) == 1);
    assert(count_subpermutations({0, 2, 4, 1, 3, 4, 2, 1, 2}) == 7);
    assert(count_subpermutations({0, 1, 1, 2, 1, 2}) == 6);

    for (int it = 0; it < 1500; ++it) {
        int n = 1 + static_cast<int>(rng() % 40);
        int vals = 1 + static_cast<int>(rng() % (it % 3 == 0 ? min(3, n) : n));  // 1 <= a_i <= n; many ties a third of the time
        vector<int> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = 1 + static_cast<int>(rng() % vals);
        check_ranges(a);
        check_calls(a);
        assert(count_subpermutations(a) == brute_subpermutations(a));
        vector<int> p = random_perm(n);
        check_ranges(p);
        assert(count_special_segments(p) == brute_special(p));
    }

    // Worst shapes for the walk: sorted (one side is everything), all equal, zigzag, random; n up to 2^17.
    for (int n : {1, 2, 3, 1000, 4096, 131071}) {
        vector<int> inc(n + 1, 0), dec(n + 1, 0), eq(n + 1, 0), zig(n + 1, 0);
        for (int i = 1; i <= n; ++i) inc[i] = i, dec[i] = n + 1 - i, eq[i] = 7, zig[i] = (i % 2 ? i : n + 1 - i);
        check_calls(inc);
        check_calls(dec);
        check_calls(eq);
        check_calls(zig);
        check_calls(random_perm(n));
    }
    // A perfectly balanced tree is the tight case: about (n / 2) log2 n calls.
    {
        int k = 16, n = (1 << k) - 1;
        vector<int> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = __builtin_ctz(i);  // ruler sequence: max in the middle of every range
        check_calls(a);
    }
    cout << "max-split-smaller-side: all tests passed\n";
    return 0;
}
