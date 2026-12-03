// Stress test: monotone_minima and smawk against a row-by-row scan on random Monge matrices
// (all of them can be built from a first row, a first column and non-positive 2 x 2 "densities"),
// on totally monotone matrices that are not Monge (each row passed through its own increasing map),
// with many ties; min_plus_convex_arbitrary against the O(nm) definition; the page's examples.
#define main template_demo_main
#include "smawk.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

vector<int> scan(const vector<vector<long long>>& A) {
    vector<int> pos;
    for (auto& row : A) {
        int best = 0;
        for (int j = 1; j < (int)row.size(); ++j)
            if (row[j] < row[best]) best = j;
        pos.push_back(best);
    }
    return pos;
}

vector<vector<long long>> random_monge(int H, int W, long long span) {
    vector<vector<long long>> A(H, vector<long long>(W));
    for (int j = 0; j < W; ++j) A[0][j] = rnd(-span, span);
    for (int i = 1; i < H; ++i) A[i][0] = rnd(-span, span);
    for (int i = 0; i + 1 < H; ++i)
        for (int j = 0; j + 1 < W; ++j) {
            long long d = rng() % 3 == 0 ? 0 : -rnd(0, span);   // 2 x 2 test: sum <= 0
            A[i + 1][j + 1] = A[i][j + 1] + A[i + 1][j] - A[i][j] + d;
        }
    return A;
}

bool is_monge(const vector<vector<long long>>& A) {
    for (size_t i = 0; i + 1 < A.size(); ++i)
        for (size_t j = 0; j + 1 < A[i].size(); ++j)
            if (A[i][j] + A[i + 1][j + 1] > A[i][j + 1] + A[i + 1][j]) return false;
    return true;
}

void check(const vector<vector<long long>>& A) {
    int H = A.size(), W = A[0].size();
    auto sel = by_value([&](int i, int j) { return A[i][j]; });
    vector<int> want = scan(A);
    for (size_t i = 1; i < want.size(); ++i) assert(want[i - 1] <= want[i]);   // minima move right
    assert(monotone_minima(H, W, sel) == want);
    assert(smawk(H, W, sel) == want);
}

int main() {
    // Page examples: the (i - j)^2 + j matrix and the Library Checker sample.
    {
        vector<vector<long long>> A(5, vector<long long>(5));
        for (int i = 0; i < 5; ++i)
            for (int j = 0; j < 5; ++j) A[i][j] = (long long)(i - j) * (i - j) + j;
        assert(is_monge(A) && scan(A) == (vector<int>{0, 0, 1, 2, 3}));
        check(A);
        vector<long long> c = min_plus_convex_arbitrary({3, 1, 0, 3}, {5, 1, 3, 3, 2});
        assert(c == (vector<long long>{8, 4, 2, 1, 3, 3, 2, 5}));
    }
    // Edge shapes: 1 x 1, one row, one column, all equal (every row's leftmost minimum is column 0).
    check({{7}});
    check({{3, 1, 1, 0, 0}});
    check({{3}, {1}, {4}});
    check(vector<vector<long long>>(6, vector<long long>(4, 5)));
    for (int round = 0; round < 4000; ++round) {
        int H = rnd(1, 14), W = rnd(1, 14);
        long long span = round % 3 == 0 ? 1 : round % 3 == 1 ? 5 : 1000000;
        auto A = random_monge(H, W, span);
        assert(is_monge(A));
        check(A);
        // Totally monotone, not necessarily Monge: an increasing map per row keeps every comparison.
        for (int i = 0; i < H; ++i) {
            long long s = rnd(1, 4), t = rnd(-50, 50);
            for (auto& x : A[i]) x = s * x * (x > 0 ? 3 : 1) + t;
        }
        check(A);
    }
    // Large sizes: smawk = monotone_minima = scan on (x_i - y_j)^2 with sorted x and y.
    for (int round = 0; round < 20; ++round) {
        int H = rnd(1, 300), W = rnd(1, 300);
        vector<long long> x(H), y(W);
        for (auto& v : x) v = rnd(0, 1000);
        for (auto& v : y) v = rnd(0, 1000);
        sort(x.begin(), x.end());
        sort(y.begin(), y.end());
        vector<vector<long long>> A(H, vector<long long>(W));
        for (int i = 0; i < H; ++i)
            for (int j = 0; j < W; ++j) A[i][j] = (x[i] - y[j]) * (x[i] - y[j]);
        assert(is_monge(A));
        check(A);
    }
    // Min-plus convolution, convex a (with equal slopes) and arbitrary b, against the definition.
    for (int round = 0; round < 3000; ++round) {
        int n = rnd(1, 12), m = rnd(1, 12);
        long long cap = round % 2 ? 3 : 1000000000;
        vector<long long> slope(n);
        for (auto& s : slope) s = rnd(-cap, cap);
        sort(slope.begin(), slope.end());
        vector<long long> a(n), b(m);
        a[0] = rnd(0, cap);
        for (int i = 1; i < n; ++i) a[i] = a[i - 1] + slope[i];
        for (auto& v : b) v = rnd(0, cap);
        vector<long long> want(n + m - 1, LLONG_MAX);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < m; ++j) want[i + j] = min(want[i + j], a[i] + b[j]);
        assert(min_plus_convex_arbitrary(a, b) == want);
    }
    // A long input: n = 1, then m = 1 (the band is a single diagonal).
    {
        vector<long long> b(1000);
        for (auto& v : b) v = rnd(0, 1000000000);
        assert(min_plus_convex_arbitrary({5}, b).size() == 1000);
        assert(min_plus_convex_arbitrary({4, 1, 0}, {7}) == (vector<long long>{11, 8, 7}));
    }
    cout << "smawk: all tests passed\n";
    return 0;
}
