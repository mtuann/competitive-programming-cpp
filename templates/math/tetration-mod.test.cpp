// Stress test: tetration-mod.cpp against an independent brute force that finds the cycle of a^k mod m by
// walking the powers (no Euler theorem), and against exact towers that fit in 64 bits.
#define main template_demo_main
#include "tetration-mod.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>

// a^^b mod m by cycle detection: a^k mod m is periodic from some k = mu on, with period lambda.
static u64 brute(u64 a, u64 b, u64 m) {
    if (b == 0) return 1 % m;
    if (a == 0) return (b % 2 == 0 ? 1 : 0) % m;
    if (b == 1) return a % m;
    // powers a^0, a^1, ... mod m until a value repeats
    vector<long long> first(m, -1);
    vector<u64> pw;
    u64 x = 1 % m;
    long long mu = 0, lambda = 0;
    for (long long k = 0;; ++k) {
        if (first[x] >= 0) { mu = first[x]; lambda = k - first[x]; break; }
        first[x] = k;
        pw.push_back(x);
        x = x * (a % m) % m;
    }
    u64 K = tower_sat(a, b - 1);                       // exact if small
    if (K < (u64)mu) return pw[K];
    // K >= mu: need K mod lambda, from the tower one level down (recursively, with the same method)
    u64 Kmod = (K < SAT || lambda == 1) ? K % lambda : brute(a, b - 1, lambda);
    u64 idx = (u64)mu + ((Kmod + lambda - (u64)mu % lambda) % lambda);
    return pw[idx];
}

int main() {
    // Library Checker Tetration Mod, example_01 (by hand: 2^^2 = 4, 3^^3 = 3^27 = 7625597484987)
    const u64 ex1[10][4] = {{2, 2, 1, 0}, {2, 2, 2, 0}, {2, 2, 3, 1}, {2, 2, 4, 0}, {2, 2, 5, 4},
                            {3, 3, 1, 0}, {3, 3, 2, 1}, {3, 3, 3, 0}, {3, 3, 4, 3}, {3, 3, 5, 2}};
    for (auto& t : ex1) assert(tetration_mod(t[0], t[1], t[2]) == t[3]);
    // conventions: a^^0 = 1, 0^0 = 1, everything is 0 modulo 1
    assert(tetration_mod(0, 0, 10) == 1 && tetration_mod(0, 1, 10) == 0 && tetration_mod(0, 2, 10) == 1);
    assert(tetration_mod(1, 0, 10) == 1 && tetration_mod(1, 1000000000, 10) == 1 && tetration_mod(7, 3, 1) == 0);
    assert(tetration_mod(7, 3, 10) == 3);              // 7^(7^7) mod 10
    // the worked example: 2^^4 = 65536 exactly; 2^^5 = 2^65536
    assert(tower_sat(2, 4) == 65536 && tower_sat(2, 5) == SAT && tower_sat(3, 3) == 7625597484987ULL);
    assert(tetration_mod(2, 5, 1000) == 736);           // 2^65536 mod 1000
    // exact towers that fit
    for (u64 a = 2; a <= 20; ++a)
        for (u64 b = 1; b <= 4; ++b) {
            u64 t = tower_sat(a, b);
            if (t >= SAT) continue;
            for (u64 m = 1; m <= 300; ++m) assert(tetration_mod(a, b, m) == t % m);
        }
    // every small case against the cycle brute force
    for (u64 m = 1; m <= 120; ++m)
        for (u64 a = 0; a <= 14; ++a)
            for (u64 b = 0; b <= 7; ++b) assert(tetration_mod(a, b, m) == brute(a, b, m));
    // phi against a gcd count
    for (u64 m = 1; m <= 2000; ++m) {
        u64 c = 0;
        for (u64 x = 1; x <= m; ++x) {
            u64 g = x, h = m;
            while (h) { u64 r = g % h; g = h; h = r; }
            c += (g == 1);
        }
        assert(phi(m) == c);
    }
    // random cases with a moderate m against the brute force, and full-range calls (must finish)
    mt19937_64 rng(7);
    for (int round = 0; round < 3000; ++round) {
        u64 m = 1 + rng() % 5000, a = rng() % 1000000001, b = rng() % 1000000001;
        if (round % 3 == 0) b = rng() % 6;
        assert(tetration_mod(a, b, m) == brute(a, b, m));
    }
    for (int round = 0; round < 300; ++round) {
        u64 m = 1 + rng() % 1000000000, a = rng() % 1000000001, b = rng() % 1000000001;
        u64 r = tetration_mod(a, b, m);
        assert(r < m);
    }
    cout << "tetration-mod: ok\n";
    return 0;
}
