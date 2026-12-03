// Test generator for CSES 1144 Salary Queries (n, q <= 2e5, 1 <= p_i, x, a, b <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", p_1 .. p_n, then q lines "! k x" or "? a b".
//   small  n <= 10, q <= 12 (readable); salaries in 1..8 (many ties, small range) or 1..1e9 (sparse)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random salaries and queries, 1 every change to a NEW distinct salary
//          (the most nodes: n + q distinct positions), 2 salaries near 1 and near 1e9 with queries [1, 1e9] and [x, x]
// Edge cases:
//   1. n = 1: the only salary at 1, then moved to 1e9 (both ends of the range)
//   2. the CSES sample
//   3. salaries 1 and 1e9 with queries that touch exactly one end ([1, 1], [1e9, 1e9], [2, 1e9 - 1])
//   4. all salaries equal; a query [x, x] and queries just below and above x
//   5. a change to the same salary (remove, then add back on the same leaf)
//   6. salaries 2^29 and 2^29 + 1 (neighbours on the two sides of a deep split) and a query between them
//   7. a query whose range holds no salary at all (answer 0) in a sparse tree
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

using Q = tuple<char, long long, long long>;
void print(const vector<long long> &p, const vector<Q> &qs) {
    cout << p.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
    for (auto [t, a, b] : qs) cout << t << ' ' << a << ' ' << b << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    const long long H = 1LL << 29;
    switch (c) {
        case 1: print({1}, {{'?', 1, 1}, {'?', 1, B}, {'!', 1, B}, {'?', 1, B - 1}, {'?', B, B}}); return true;
        case 2: print({3, 7, 2, 2, 5}, {{'?', 2, 3}, {'!', 3, 6}, {'?', 2, 3}}); return true;
        case 3: print({1, B, 1}, {{'?', 1, 1}, {'?', B, B}, {'?', 2, B - 1}, {'?', 1, B}, {'!', 2, 1}, {'?', 1, 1}}); return true;
        case 4: print({4, 4, 4, 4}, {{'?', 4, 4}, {'?', 1, 3}, {'?', 5, B}, {'?', 3, 5}}); return true;
        case 5: print({6, 9}, {{'!', 1, 6}, {'?', 6, 6}, {'!', 2, 9}, {'?', 1, B}}); return true;
        case 6: print({H, H + 1}, {{'?', H, H}, {'?', H + 1, H + 1}, {'?', H, H + 1}, {'?', 1, H - 1}}); return true;
        case 7: print({10, 20, 999999990}, {{'?', 21, 999999989}, {'?', 11, 19}, {'!', 2, 500000000}, {'?', 21, 999999989}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    vector<long long> p;
    vector<Q> qs;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        if (shape == 1) {
            // n + q distinct salaries, spread over [1, 1e9]: every add creates a fresh path
            for (int i = 0; i < N; ++i) p.push_back(1 + (long long)i * 2500 + rnd(0, 999));
            for (int i = 0; i < N; ++i) {
                if (i % 2 == 0) qs.push_back({'!', rnd(1, N), 1 + (long long)i * 2500 + 1000 + rnd(0, 999)});
                else {
                    long long a = rnd(1, B), b = rnd(1, B);
                    qs.push_back({'?', min(a, b), max(a, b)});
                }
            }
        } else if (shape == 2) {
            for (int i = 0; i < N; ++i) p.push_back(rnd(0, 1) ? rnd(1, 50) : rnd(B - 50, B));
            for (int i = 0; i < N; ++i) {
                int t = rnd(0, 2);
                if (t == 0) qs.push_back({'!', rnd(1, N), rnd(0, 1) ? rnd(1, 50) : rnd(B - 50, B)});
                else if (t == 1) qs.push_back({'?', 1, B});
                else {
                    long long x = rnd(1, 50);
                    qs.push_back({'?', x, x});
                }
            }
        } else {
            for (int i = 0; i < N; ++i) p.push_back(rnd(1, B));
            for (int i = 0; i < N; ++i) {
                if (rnd(0, 1)) qs.push_back({'!', rnd(1, N), rnd(1, B)});
                else {
                    long long a = rnd(1, B), b = rnd(1, B);
                    qs.push_back({'?', min(a, b), max(a, b)});
                }
            }
        }
    } else {
        int n = rnd(1, 10), q = rnd(1, 12);
        long long hi = rnd(0, 1) ? 8 : B;
        for (int i = 0; i < n; ++i) p.push_back(rnd(1, hi));
        for (int i = 0; i < q; ++i) {
            if (rnd(0, 2) == 0) qs.push_back({'!', rnd(1, n), rnd(1, hi)});
            else {
                long long a = rnd(1, hi), b = rnd(1, hi);
                if (hi == B && rnd(0, 1)) b = min(B, a + rnd(0, 10));
                qs.push_back({'?', min(a, b), max(a, b)});
            }
        }
    }
    print(p, qs);
    return 0;
}
