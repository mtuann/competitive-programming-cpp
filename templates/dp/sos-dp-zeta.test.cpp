// Stress test: the four SOS transforms and propagate_any_subset vs brute force over all pairs of masks.
#define main template_demo_main
#include "sos-dp-zeta.cpp"
#undef main

#include <random>

static vector<long long> brute_sub(const vector<long long>& a, int bits) {
    vector<long long> f(1 << bits, 0);
    for (int m = 0; m < (1 << bits); ++m)
        for (int s = 0; s < (1 << bits); ++s)
            if ((s & m) == s) f[m] += a[s];
    return f;
}

static vector<long long> brute_sup(const vector<long long>& a, int bits) {
    vector<long long> f(1 << bits, 0);
    for (int m = 0; m < (1 << bits); ++m)
        for (int s = 0; s < (1 << bits); ++s)
            if ((s & m) == m) f[m] += a[s];
    return f;
}

// Inclusion-exclusion form of the inverse: a[S] = sum over T subset of S of (-1)^{|S \ T|} f[T].
static vector<long long> brute_sub_inverse(const vector<long long>& f, int bits) {
    vector<long long> a(1 << bits, 0);
    for (int m = 0; m < (1 << bits); ++m)
        for (int s = 0; s < (1 << bits); ++s)
            if ((s & m) == s) a[m] += (__builtin_popcount(m ^ s) & 1 ? -1 : 1) * f[s];
    return a;
}

static vector<long long> brute_sup_inverse(const vector<long long>& f, int bits) {
    vector<long long> a(1 << bits, 0);
    for (int m = 0; m < (1 << bits); ++m)
        for (int s = 0; s < (1 << bits); ++s)
            if ((s & m) == m) a[m] += (__builtin_popcount(m ^ s) & 1 ? -1 : 1) * f[s];
    return a;
}

int main() {
    // The worked example of the topic page (n = 3).
    {
        vector<long long> a = {3, 1, 4, 1, 5, 9, 2, 6};
        auto f = a;
        subset_zeta_transform(f, 3);
        assert((f == vector<long long>{3, 4, 7, 9, 8, 18, 14, 31}));
        auto g = a;
        superset_zeta_transform(g, 3);
        assert((g == vector<long long>{31, 17, 13, 7, 22, 15, 8, 6}));
        subset_mobius_transform(f, 3);
        superset_mobius_transform(g, 3);
        assert(f == a && g == a);
    }
    // bits = 0: one mask, every transform is the identity.
    {
        vector<long long> f = {42};
        subset_zeta_transform(f, 0);
        superset_zeta_transform(f, 0);
        subset_mobius_transform(f, 0);
        superset_mobius_transform(f, 0);
        assert(f[0] == 42);
        vector<int> w = {-1};
        propagate_any_subset(w, 0);
        assert(w[0] == -1);
    }
    // Large values: sums beyond 32 bits (2^16 values of 10^12).
    {
        const int bits = 16;
        vector<long long> f(1 << bits, 1000000000000LL);
        subset_zeta_transform(f, bits);
        assert(f[(1 << bits) - 1] == (1LL << bits) * 1000000000000LL);
        assert(f[0] == 1000000000000LL);
        subset_mobius_transform(f, bits);
        for (long long x : f) assert(x == 1000000000000LL);
    }
    mt19937_64 rng(165);
    for (int iter = 0; iter < 2000; ++iter) {
        int bits = static_cast<int>(rng() % 8);
        int size = 1 << bits;
        vector<long long> a(size);
        for (auto& x : a) x = static_cast<long long>(rng() % 21) - 10;  // negatives too

        auto f = a;
        subset_zeta_transform(f, bits);
        assert(f == brute_sub(a, bits));
        auto back = f;
        subset_mobius_transform(back, bits);
        assert(back == a);
        assert(brute_sub_inverse(f, bits) == a);  // Mobius = inclusion-exclusion
        auto direct = a;                          // Mobius of the raw array vs the formula
        subset_mobius_transform(direct, bits);
        assert(direct == brute_sub_inverse(a, bits));

        auto g = a;
        superset_zeta_transform(g, bits);
        assert(g == brute_sup(a, bits));
        auto gback = g;
        superset_mobius_transform(gback, bits);
        assert(gback == a);
        assert(brute_sup_inverse(g, bits) == a);

        // Witness: some marked masks; every mask must get a marked submask iff one exists.
        vector<int> w(size, -1);
        for (int m = 0; m < size; ++m)
            if (rng() % 4 == 0) w[m] = m;
        auto marked = w;
        propagate_any_subset(w, bits);
        for (int m = 0; m < size; ++m) {
            bool exists = false;
            for (int s = 0; s < size; ++s)
                if ((s & m) == s && marked[s] != -1) exists = true;
            if (!exists) {
                assert(w[m] == -1);
            } else {
                assert(w[m] != -1 && (w[m] & m) == w[m] && marked[w[m]] == w[m]);
            }
        }
    }
    cout << "sos-dp-zeta: all tests passed\n";
    return 0;
}
