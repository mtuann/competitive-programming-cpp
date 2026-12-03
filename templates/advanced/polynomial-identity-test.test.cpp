// Tests for polynomial-identity-test.cpp:
//  1. mul / add / sub agree with __int128 arithmetic modulo 2^61 - 1 (random and extreme values);
//  2. equal multisets (random permutations) always get equal fingerprints; random different multisets
//     never collide in 20000 tries (each collides with probability <= n / P < 2^-50), also when they have the
//     same size and the same sum;
//  3. the Schwartz-Zippel bound itself, checked exhaustively over the small field F_101: a nonzero
//     polynomial of total degree d in 1 or 2 variables has at most d roots in F_101, at most d * 101 in F_101^2;
//  4. probably_equal accepts identities, rejects random non-identities of degree <= 6, and draws a new
//     random point on every call.
#define main template_demo_main
#include "polynomial-identity-test.cpp"
#undef main

#include <algorithm>
#include <cassert>

static mt19937_64 trng(20261203);

u64 slow_mul(u64 a, u64 b) { return (u64)((unsigned __int128)a * b % P); }

int main() {
    // 1. arithmetic.
    vector<u64> special = {0, 1, 2, P - 1, P - 2, P / 2, (1ULL << 60), (1ULL << 32) + 7};
    for (u64 a : special)
        for (u64 b : special) {
            assert(mul(a, b) == slow_mul(a, b));
            assert(add(a, b) == (u64)(((unsigned __int128)a + b) % P));
            assert(sub(a, b) == (u64)(((unsigned __int128)a + P - b) % P));
        }
    for (int t = 0; t < 200000; ++t) {
        u64 a = trng() % P, b = trng() % P;
        assert(mul(a, b) == slow_mul(a, b));
    }
    // 2. multiset fingerprints.
    for (int t = 0; t < 20000; ++t) {
        int n = 1 + (int)(trng() % 12);
        vector<u64> a(n);
        for (auto &v : a) v = trng() % 6;   // small values: many repeats
        vector<u64> b = a;
        shuffle(b.begin(), b.end(), trng);
        u64 x = random_point();
        assert(multiset_fingerprint(a, x) == multiset_fingerprint(b, x));
        vector<u64> c = a;
        c[trng() % n] += 1 + trng() % 5;    // a different multiset of the same size
        vector<u64> sa = a, sc = c;
        sort(sa.begin(), sa.end());
        sort(sc.begin(), sc.end());
        if (sa != sc) assert(multiset_fingerprint(a, x) != multiset_fingerprint(c, x));
        if (n >= 2) {                       // same size and same sum, different multiset: a sum check fails here
            vector<u64> d = a;
            int i = (int)(trng() % n), j = (int)((i + 1 + trng() % (n - 1)) % n);
            if (d[j] >= 1) {
                d[i] += 1, d[j] -= 1;
                vector<u64> sd = d;
                sort(sd.begin(), sd.end());
                if (sa != sd) assert(multiset_fingerprint(a, x) != multiset_fingerprint(d, x));
            }
        }
    }
    {
        vector<u64> a = {3, 1, 4, 1, 5}, c = {3, 1, 4, 2, 4};   // the demo's pair: same size and sum
        u64 x = random_point();
        assert(multiset_fingerprint(a, x) != multiset_fingerprint(c, x));
    }
    // 3. Schwartz-Zippel over F_101, exhaustively.
    const int q = 101;
    auto pw = [&](long long b, int e) { long long r = 1; while (e--) r = r * b % q; return r; };
    for (int t = 0; t < 300; ++t) {
        int d = 1 + (int)(trng() % 6);
        // One variable: random coefficients, leading one nonzero.
        vector<long long> co(d + 1);
        for (auto &c : co) c = (long long)(trng() % q);
        co[d] = 1 + (long long)(trng() % (q - 1));
        int roots = 0;
        for (int x = 0; x < q; ++x) {
            long long v = 0;
            for (int i = 0; i <= d; ++i) v = (v + co[i] * pw(x, i)) % q;
            roots += v == 0;
        }
        assert(roots <= d);
        // Two variables: sum of c_ij x^i y^j with i + j <= d, at least one top-degree term nonzero.
        vector<vector<long long>> c2(d + 1, vector<long long>(d + 1, 0));
        for (int i = 0; i <= d; ++i)
            for (int j = 0; i + j <= d; ++j) c2[i][j] = (long long)(trng() % q);
        c2[d - t % (d + 1)][t % (d + 1)] = 1 + (long long)(trng() % (q - 1));
        long long zeros = 0;
        for (int x = 0; x < q; ++x)
            for (int y = 0; y < q; ++y) {
                long long v = 0;
                for (int i = 0; i <= d; ++i)
                    for (int j = 0; i + j <= d; ++j) v = (v + c2[i][j] * pw(x, i) % q * pw(y, j)) % q;
                zeros += v == 0;
            }
        assert(zeros <= (long long)d * q);
    }
    // Tightness: x(x - 1)...(x - d + 1) has exactly d roots, so the bound d / q cannot be improved.
    for (int d = 1; d <= 6; ++d) {
        int roots = 0;
        for (int x = 0; x < q; ++x) {
            long long v = 1;
            for (int i = 0; i < d; ++i) v = v * ((x - i + q) % q) % q;
            roots += v == 0;
        }
        assert(roots == d);
    }
    // 4. probably_equal.
    Poly lhs = [](const vector<u64> &v) { return mul(sub(v[0], v[1]), add(v[0], v[1])); };   // (x - y)(x + y)
    Poly rhs = [](const vector<u64> &v) { return sub(mul(v[0], v[0]), mul(v[1], v[1])); };   // x^2 - y^2
    for (int t = 0; t < 1000; ++t) assert(probably_equal(lhs, rhs, 2));
    for (int t = 0; t < 1000; ++t) {
        u64 k = 1 + trng() % 1000;                       // x^2 - y^2 + k (x y)^3: differs, degree 6
        Poly g = [k](const vector<u64> &v) {
            u64 xy = mul(v[0], v[1]);
            return add(sub(mul(v[0], v[0]), mul(v[1], v[1])), mul(k, mul(xy, mul(xy, xy))));
        };
        assert(!probably_equal(lhs, g, 2, 1));
    }
    // Fresh random points: an adversary who knows a fixed point builds f - g that vanishes there.
    vector<vector<u64>> seen;
    Poly rec = [&](const vector<u64> &v) { seen.push_back(v); return (u64)0; };
    for (int t = 0; t < 200; ++t) probably_equal(rec, rec, 2, 1);
    sort(seen.begin(), seen.end());
    assert(unique(seen.begin(), seen.end()) - seen.begin() >= 199);   // each point is evaluated twice
    puts("polynomial-identity-test: all tests passed");
    return 0;
}
