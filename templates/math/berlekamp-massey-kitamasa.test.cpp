// Stress test: berlekamp_massey against the minimal length found by Gaussian elimination,
// kitamasa_xk / kth_term against the plain O(d k) DP and against a companion-matrix power for huge k.
#define main template_demo_main
#include "berlekamp-massey-kitamasa.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(20261203);
static Mint rnd(int range) { return Mint(static_cast<long long>(rng() % range)); }

// Is there c[1..d] with a[i] = sum c[j] a[i-j] for d <= i < n? Gaussian elimination modulo MOD.
static bool has_recurrence(const vector<Mint>& a, int d) {
    int n = static_cast<int>(a.size());
    vector<vector<Mint>> rows;  // d unknowns + right-hand side
    for (int i = d; i < n; ++i) {
        vector<Mint> r(d + 1);
        for (int j = 1; j <= d; ++j) r[j - 1] = a[i - j];
        r[d] = a[i];
        rows.push_back(r);
    }
    int rank = 0;
    for (int col = 0; col < d && rank < static_cast<int>(rows.size()); ++col) {
        int piv = -1;
        for (int r = rank; r < static_cast<int>(rows.size()); ++r)
            if (rows[r][col].v != 0) { piv = r; break; }
        if (piv < 0) continue;
        swap(rows[rank], rows[piv]);
        Mint inv = rows[rank][col].inv();
        for (Mint& x : rows[rank]) x *= inv;
        for (int r = 0; r < static_cast<int>(rows.size()); ++r) {
            if (r == rank || rows[r][col].v == 0) continue;
            Mint f = rows[r][col];
            for (int k = 0; k <= d; ++k) rows[r][k] -= f * rows[rank][k];
        }
        ++rank;
    }
    for (int r = rank; r < static_cast<int>(rows.size()); ++r)
        if (rows[r][d].v != 0) return false;  // 0 = nonzero: inconsistent
    return true;
}

static int brute_min_length(const vector<Mint>& a) {
    for (int d = 0;; ++d)
        if (has_recurrence(a, d)) return d;
}

static bool generates(const vector<Mint>& a, const vector<Mint>& c) {
    int d = static_cast<int>(c.size()) - 1;
    if (c[0].v != 0) return false;
    for (int i = d; i < static_cast<int>(a.size()); ++i) {
        Mint s = 0;
        for (int j = 1; j <= d; ++j) s += c[j] * a[i - j];
        if (s.v != a[i].v) return false;
    }
    return true;
}

static vector<Mint> extend(vector<Mint> a, const vector<Mint>& c, int len) {
    int d = static_cast<int>(c.size()) - 1;
    while (static_cast<int>(a.size()) < len) {
        Mint s = 0;
        for (int j = 1; j <= d; ++j) s += c[j] * a[a.size() - j];
        a.push_back(s);
    }
    return a;
}

// a_k through the d x d companion matrix (independent of the polynomial code).
static Mint matrix_kth(const vector<Mint>& a, const vector<Mint>& c, long long k) {
    int d = static_cast<int>(c.size()) - 1;
    if (k < d) return a[k];
    using Mat = vector<vector<Mint>>;
    auto mul = [&](const Mat& X, const Mat& Y) {
        Mat Z(d, vector<Mint>(d));
        for (int i = 0; i < d; ++i)
            for (int t = 0; t < d; ++t)
                for (int j = 0; j < d; ++j) Z[i][j] += X[i][t] * Y[t][j];
        return Z;
    };
    Mat T(d, vector<Mint>(d)), R(d, vector<Mint>(d));
    for (int j = 0; j < d; ++j) T[0][j] = c[j + 1];
    for (int i = 1; i < d; ++i) T[i][i - 1] = 1;
    for (int i = 0; i < d; ++i) R[i][i] = 1;
    for (long long e = k - d + 1; e > 0; e >>= 1, T = mul(T, T))
        if (e & 1) R = mul(R, T);
    Mint s = 0;  // state (a_{d-1}, ..., a_0); a_k is row 0 of T^(k-d+1) times it
    for (int j = 0; j < d; ++j) s += R[0][j] * a[d - 1 - j];
    return s;
}

int main() {
    // The worked example of the page.
    {
        vector<Mint> a = {0, 1, 1, 1, 2, 3, 4, 6};
        vector<Mint> c = berlekamp_massey(a);
        assert(c.size() == 4 && c[1].v == 1 && c[2].v == 0 && c[3].v == 1);
        assert(kth_term(a, c, 12).v == 41);
        vector<Mint> p = kitamasa_xk(c, 12);  // x^12 = 19 + 13 x + 28 x^2
        assert(p[0].v == 19 && p[1].v == 13 && p[2].v == 28);
        assert(kth_term(a, c, 0).v == 0 && kth_term(a, c, 2).v == 1 && kth_term(a, c, 20).v == 872);
        // Fibonacci and Library Checker sample 0 (3 4 6 10 18 34: a_i = 3 a_{i-1} - 2 a_{i-2}).
        vector<Mint> f = {0, 1, 1, 2, 3, 5, 8, 13};
        vector<Mint> cf = berlekamp_massey(f);
        assert(cf.size() == 3 && cf[1].v == 1 && cf[2].v == 1 && kth_term(f, cf, 10).v == 55);
        vector<Mint> s = {3, 4, 6, 10, 18, 34};
        vector<Mint> cs = berlekamp_massey(s);
        assert(cs.size() == 3 && cs[1].v == 3 && cs[2].v == MOD - 2);
    }
    // Degenerate inputs.
    {
        assert(berlekamp_massey({}).size() == 1);                   // n = 0: d = 0
        assert(berlekamp_massey({0, 0, 0, 0}).size() == 1);         // all zero: d = 0
        assert(berlekamp_massey({5}).size() == 2);                  // one nonzero term: d = 1
        assert(berlekamp_massey({0, 0, 0, 1}).size() == 5);         // zeros then 1: d = n
        vector<Mint> c = berlekamp_massey({7, 0, 0, 0, 0});         // d = 1 with c[1] = 0
        assert(c.size() == 2 && c[1].v == 0);
        assert(kth_term({7}, c, 0).v == 7 && kth_term({7}, c, 5).v == 0);
        assert(kth_term({}, vector<Mint>(1), 1000000000000000000LL).v == 0);  // d = 0
        vector<Mint> big(6, Mint(MOD - 1));                         // constant -1: d = 1, c = 1
        vector<Mint> cb = berlekamp_massey(big);
        assert(cb.size() == 2 && cb[1].v == 1);
        assert(kth_term({Mint(MOD - 1)}, cb, 999999999999999999LL).v == MOD - 1);
        // d = 1, a_k = 2^k: k = 10^18 against Mint::pow.
        assert(kth_term({1}, {0, 2}, 1000000000000000000LL).v == Mint(2).pow(1000000000000000000LL).v);
    }
    // Berlekamp-Massey: minimal and valid on random short sequences (brute force by elimination).
    for (int round = 0; round < 3000; ++round) {
        int n = static_cast<int>(rng() % 10);
        int range = round % 3 == 0 ? 2 : round % 3 == 1 ? 4 : MOD;
        vector<Mint> a(n);
        for (Mint& x : a) x = rnd(range);
        vector<Mint> c = berlekamp_massey(a);
        assert(generates(a, c));
        assert(static_cast<int>(c.size()) - 1 == brute_min_length(a));
    }
    // Planted recurrence of order L with 2L terms: BM recovers a recurrence that predicts the rest.
    for (int round = 0; round < 2000; ++round) {
        int L = 1 + static_cast<int>(rng() % 12);
        vector<Mint> c(L + 1), init(L);
        int range = round % 2 ? 3 : MOD;
        for (int j = 1; j <= L; ++j) c[j] = rnd(range);
        for (Mint& x : init) x = rnd(range);
        vector<Mint> full = extend(init, c, 2 * L + 40);
        vector<Mint> got = berlekamp_massey(vector<Mint>(full.begin(), full.begin() + 2 * L));
        assert(static_cast<int>(got.size()) - 1 <= L);
        assert(generates(full, got));
    }
    // Kitamasa against the DP (k up to 300) and against the matrix power (huge k).
    for (int round = 0; round < 1500; ++round) {
        int d = 1 + static_cast<int>(rng() % 7);
        vector<Mint> c(d + 1), a(d);
        int range = round % 3 == 0 ? 3 : MOD;
        for (int j = 1; j <= d; ++j) c[j] = rnd(range);
        if (round % 5 == 0) c[d] = 0;  // c_d = 0 is allowed
        for (Mint& x : a) x = rnd(range);
        vector<Mint> full = extend(a, c, 301);
        for (int t = 0; t < 5; ++t) {
            long long k = static_cast<long long>(rng() % 301);
            assert(kth_term(a, c, k).v == full[k].v);
        }
        long long k = static_cast<long long>(rng() % 1000000000000000000ULL);
        assert(kth_term(a, c, k).v == matrix_kth(a, c, k).v);
    }
    // Bit patterns of k: 2^m - 1 (multiply at every bit), 2^m (one bit), the maximum.
    {
        vector<Mint> c = {0, 1, 1}, a = {0, 1};
        for (long long k : {1LL, 2LL, 3LL, 63LL, 64LL, 1023LL, 1024LL, (1LL << 62) - 1, 1LL << 62, 1000000000000000000LL})
            assert(kth_term(a, c, k).v == matrix_kth(a, c, k).v);
    }
    cout << "berlekamp-massey-kitamasa: all tests passed\n";
    return 0;
}
