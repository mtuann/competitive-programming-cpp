// Test generator for Luogu P4475: 1 <= n, m <= 5e4, |a|, |b|, |x|, |y| <= 1e9. Prints n m, n lines "x y h", m lines "a b c".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n, m <= 8, coordinates in [-5, 5]; readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 5e4 (the statement promises random data); shape by seed % 3: 0 everything uniform, c up to 1e18;
//          1 positive values only, c near the middle; 2 lines through the center of the points (c = 0)
// Edge cases:
//   1. the official sample
//   2. n = m = 1, a x + b y = c exactly (not accepted: strict inequality)
//   3. a = b = 0 with c = 0 and c = 1: nothing or everything
//   4. the largest values: a x + b y = 2 * 10^18 and -2 * 10^18
//   5. vertical and horizontal lines (b = 0 or a = 0), points on them
//   6. 20 points on both sides of the line y = x: the line cuts every box
//   7. repeated points
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

using ll = long long;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
const ll L = 1000000000;
struct T {
    ll a, b, c;
};

void print(const vector<T>& p, const vector<T>& q) {
    string out = to_string(p.size()) + ' ' + to_string(q.size()) + '\n';
    for (auto* v : {&p, &q}) for (auto& t : *v) out += to_string(t.a) + ' ' + to_string(t.b) + ' ' + to_string(t.c) + '\n';
    cout << out;
}

bool edge(int c) {
    vector<T> p;
    switch (c) {
        case 1: print({{1, 2, 5}, {3, 1, 4}, {2, 2, 1}}, {{2, 1, 6}, {1, 3, 5}, {1, 3, 7}}); return true;
        case 2: print({{2, 3, 9}}, {{4, 5, 23}}); return true;
        case 3: print({{1, 1, 5}, {-2, 7, 6}}, {{0, 0, 0}, {0, 0, 1}}); return true;
        case 4: print({{L, L, 3}, {-L, -L, 4}, {L, -L, 5}}, {{L, L, 2 * L * L}, {L, L, 1 - 2 * L * L}, {-L, -L, 0}, {L, -L, 1}}); return true;
        case 5: print({{1, 1, 1}, {1, 2, 2}, {2, 1, 4}, {2, 2, 8}, {3, 3, 16}}, {{1, 0, 2}, {0, 1, 2}, {-1, 0, -1}, {0, -1, -2}}); return true;
        case 6:
            for (int i = 0; i < 20; ++i) p.push_back({i, i + (i % 2 ? 1 : -1), 1 + i});
            print(p, {{1, -1, 0}, {-1, 1, 0}, {1, -1, 1}, {1, -1, 2}});
            return true;
        case 7: print({{1, 1, 1}, {1, 1, 2}, {1, 1, 4}, {0, 5, 8}}, {{1, 1, 3}, {1, 1, 2}, {1, 1, 6}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<T> p, q;
    if (mode == "max") {
        const int N = 50000, shape = seed % 3;
        const ll lo = shape == 1 ? 1 : -L;
        for (int i = 0; i < N; ++i) p.push_back({rnd(lo, L), rnd(lo, L), rnd(1, L)});
        for (int i = 0; i < N; ++i) {
            ll a = rnd(lo, L), b = rnd(lo, L);
            q.push_back({a, b, shape == 0 ? rnd(-L, L) * L : shape == 1 ? (a + b) * (L / 2) : 0});
        }
    } else {
        int n = rnd(1, 8), m = rnd(1, 8);
        for (int i = 0; i < n; ++i) p.push_back({rnd(-5, 5), rnd(-5, 5), rnd(-9, 9)});
        for (int i = 0; i < m; ++i) q.push_back({rnd(-4, 4), rnd(-4, 4), rnd(-20, 20)});
    }
    print(p, q);
    return 0;
}
