// Template: polynomial identity testing (Schwartz-Zippel) modulo the prime 2^61 - 1
// Signal: "are these two multisets / expressions / products equal?" where expanding or sorting is too slow,
//         or the objects can be written as polynomials of low degree that are cheap to evaluate at one point.
// Assumes: values are taken modulo P = 2^61 - 1 (a prime; inputs in [0, P)); a polynomial is given as a
//          black box that evaluates it at a point of F_P^vars; d is an upper bound on its total degree.
// Exposes:
//   mul(a, b), add(a, b), sub(a, b)            arithmetic modulo P (unsigned __int128 product)
//   multiset_fingerprint(a, x)                 prod (x - a_i) mod P: equal multisets give equal values for
//                                              every x; different multisets of size n collide for at most
//                                              n values of x (a nonzero polynomial of degree <= n has <= n roots)
//   probably_equal(f, g, vars, rounds)         false = certainly f != g as polynomials; true = equal, or a
//                                              false "equal" with probability at most (d / P)^rounds,
//                                              d = the total degree of f - g
// Complexity: one fingerprint O(n); probably_equal costs rounds evaluations of f and g.
// Main trap: a fixed or predictable evaluation point (an anti-test can be built for it), and a field that
//            is too small: the bound d / P is useless when d is close to P (never use P = 2^64 or a ring).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/probabilistic-analysis-tail-bounds/

#include <chrono>
#include <cstdint>
#include <cstdio>
#include <functional>
#include <random>
#include <vector>

using namespace std;
using u64 = uint64_t;

const u64 P = (1ULL << 61) - 1;
mt19937_64 pit_rng(chrono::steady_clock::now().time_since_epoch().count());

u64 add(u64 a, u64 b) { return (a + b) % P; }
u64 sub(u64 a, u64 b) { return (a + P - b) % P; }
u64 mul(u64 a, u64 b) {
    unsigned __int128 t = (unsigned __int128)a * b;
    u64 r = (u64)(t & P) + (u64)(t >> 61);       // 2^61 = 1 (mod P)
    return r >= P ? r - P : r;
}
u64 random_point() { return pit_rng() % P; }

u64 multiset_fingerprint(const vector<u64> &a, u64 x) {
    u64 h = 1;
    for (u64 v : a) h = mul(h, sub(x, v % P));
    return h;
}

using Poly = function<u64(const vector<u64> &)>;
bool probably_equal(const Poly &f, const Poly &g, int vars, int rounds = 2) {
    for (int r = 0; r < rounds; ++r) {
        vector<u64> x(vars);
        for (auto &xi : x) xi = random_point();   // a fresh uniform point of F_P^vars each round
        if (f(x) != g(x)) return false;           // a witness: the polynomials differ
    }
    return true;
}

int main() {
    // Multisets {3, 1, 4, 1, 5} and {1, 1, 3, 4, 5} are equal; {3, 1, 4, 1, 5} and {3, 1, 4, 2, 4} are not
    // (same size and same sum, so a sum-based check would accept them).
    vector<u64> a = {3, 1, 4, 1, 5}, b = {1, 1, 3, 4, 5}, c = {3, 1, 4, 2, 4};
    u64 x = random_point();
    printf("%s %s\n", multiset_fingerprint(a, x) == multiset_fingerprint(b, x) ? "equal" : "different",
           multiset_fingerprint(a, x) == multiset_fingerprint(c, x) ? "equal" : "different");
    // (x + y)^2 against x^2 + 2xy + y^2 (equal) and against x^2 + y^2 (different), total degree 2.
    Poly sq = [](const vector<u64> &v) { u64 s = add(v[0], v[1]); return mul(s, s); };
    Poly expanded = [](const vector<u64> &v) {
        return add(add(mul(v[0], v[0]), mul(2, mul(v[0], v[1]))), mul(v[1], v[1]));
    };
    Poly wrong = [](const vector<u64> &v) { return add(mul(v[0], v[0]), mul(v[1], v[1])); };
    printf("%d %d\n", (int)probably_equal(sq, expanded, 2), (int)probably_equal(sq, wrong, 2));
    return 0;
}
