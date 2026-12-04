// Stress test: potential DSU vs a brute-force labeling (component id + potential relative to the component)
// on random relations, for three groups: long long (+), integers modulo 998244353 (+), and 30-bit xor.
// Checks every answer of unite (accepted / contradiction), same, diff and component_size, that a rejected
// relation changes nothing, and the depth bound floor(log2 n) of union by size.
#define main template_demo_main
#include "dsu-potential.cpp"
#undef main

#include <cassert>
#include <random>

struct Mod {
    static const long long M = 998244353;
    long long v = 0;
    Mod() = default;
    explicit Mod(long long x) : v(((x % M) + M) % M) {}
    Mod operator+(Mod o) const { return Mod(v + o.v); }
    Mod operator-(Mod o) const { return Mod(v - o.v); }
    Mod operator-() const { return Mod(-v); }
    bool operator==(Mod o) const { return v == o.v; }
};

struct Xor {
    unsigned v = 0;
    Xor() = default;
    explicit Xor(unsigned long long x) : v((unsigned)(x & ((1u << 30) - 1))) {}
    Xor operator+(Xor o) const { return Xor(v ^ o.v); }
    Xor operator-(Xor o) const { return Xor(v ^ o.v); }
    Xor operator-() const { return *this; }
    bool operator==(Xor o) const { return v == o.v; }
};

template <class T>
int depth_of(const PotentialDSU<T> &dsu, int x) {
    int depth = 0;
    while (dsu.parent[x] != x) x = dsu.parent[x], ++depth;
    return depth;
}

template <class T, class Make>
void stress(mt19937_64 &rng, Make make, int rounds) {
    for (int round = 0; round < rounds; ++round) {
        int n = 1 + rng() % 30;
        PotentialDSU<T> dsu(n);
        vector<int> comp(n + 1);
        vector<T> val(n + 1, T{});  // val[x] = pot[x] - pot[some fixed member of comp[x]]
        for (int i = 1; i <= n; ++i) comp[i] = i;
        // hidden potentials make about half of the relations consistent
        vector<long long> hidden(n + 1);
        for (int i = 1; i <= n; ++i) hidden[i] = (long long)(rng() % 7) - 3;
        for (int op = 0; op < 100; ++op) {
            int a = 1 + rng() % n, b = 1 + rng() % n;
            if (rng() % 2) {
                T w = rng() % 2 ? make(hidden[a] - hidden[b]) : make((long long)(rng() % 9) - 4);
                bool expect;
                if (comp[a] == comp[b]) {
                    expect = val[a] - val[b] == w;
                } else {
                    expect = true;
                    // move b's component under a's: pot[y] - pot[ref_a] = val[y] - val[b] + val[a] - w
                    int from = comp[b], to = comp[a];
                    T shift = val[a] - val[b] - w;
                    for (int y = 1; y <= n; ++y)
                        if (comp[y] == from) comp[y] = to, val[y] = val[y] + shift;
                }
                assert(dsu.unite(a, b, w) == expect);
            } else {
                bool same = comp[a] == comp[b];
                assert(dsu.same(a, b) == same);
                if (same) assert(dsu.diff(a, b) == val[a] - val[b]);
                int count = 0;
                for (int y = 1; y <= n; ++y) count += comp[y] == comp[a];
                assert(dsu.component_size(a) == count);
            }
            int log2n = 0;
            while ((2 << log2n) <= n) ++log2n;
            for (int x = 1; x <= n; ++x) assert(depth_of(dsu, x) <= log2n);
        }
        // full consistency check at the end: every pair in one component
        for (int a = 1; a <= n; ++a)
            for (int b = 1; b <= n; ++b)
                if (comp[a] == comp[b]) assert(dsu.diff(a, b) == val[a] - val[b]);
    }
}

int main() {
    mt19937_64 rng(20261204);
    stress<long long>(rng, [](long long x) { return x; }, 300);
    stress<Mod>(rng, [](long long x) { return Mod(x); }, 300);
    stress<Xor>(rng, [](long long x) { return Xor((unsigned long long)(x & 3)); }, 300);

    // the triangle of the parity section: 1-2, 2-3 different, then 3-1 different is an odd cycle
    PotentialDSU<Xor> parity(3);
    assert(parity.unite(1, 2, Xor(1)));
    assert(parity.unite(2, 3, Xor(1)));
    assert(!parity.unite(3, 1, Xor(1)));
    assert(parity.diff(1, 3) == Xor(0));

    // a chain 1-2-...-n with weight 1 each, built from the far end: diff(n, 1) = n - 1, depth stays small
    const int n = 1 << 16;
    PotentialDSU<long long> chain(n);
    for (int i = n - 1; i >= 1; --i) assert(chain.unite(i + 1, i, 1));
    for (int x = 1; x <= n; ++x) assert(depth_of(chain, x) <= 16);
    assert(chain.diff(n, 1) == n - 1);
    assert(chain.diff(1, n) == -(n - 1));
    assert(!chain.unite(n, 1, 0));
    assert(chain.diff(n, 1) == n - 1);
    cout << "dsu-potential: ok\n";
    return 0;
}
