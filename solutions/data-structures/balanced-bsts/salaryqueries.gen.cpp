// Test generator for CSES 1144 Salary Queries (1 <= n, q <= 2 * 10^5, 1 <= p_i, x, a <= b <= 10^9, 1 <= k <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n q, the salaries, then q lines "! k x" or "? a b".
//   small  1 <= n <= 8, 1 <= q <= 10, salaries in [1, 10] (equal salaries and range ends on a salary are likely)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2 * 10^5, shape by seed % 3: 0 random salaries in [1, 10^9]; 1 all salaries equal, updates set
//          them to the same value again (one key with 2 * 10^5 copies); 2 salaries 1..n in order, updates give
//          ever larger salaries n + i + 1 (sorted inserts at the right end of the tree)
// Edge cases:
//   1. the CSES sample
//   2. n = 1: one employee, the range is exactly the salary, then misses it on both sides
//   3. all salaries equal, a range that covers them and ones that stop just before or after
//   4. salaries 1 and 10^9 with the ranges [1, 1], [10^9, 10^9], [1, 10^9]
//   5. an update to the same salary, and an update back and forth
//   6. a range with no salary inside (answer 0)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Q { char t; long long a, b; };
void print(const vector<long long>& p, const vector<Q>& qs) {
    cout << p.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << " \n"[i + 1 == p.size()];
    for (auto& q : qs) cout << q.t << ' ' << q.a << ' ' << q.b << '\n';
}

bool edge(int k) {
    const long long M = 1000000000;
    switch (k) {
        case 1: print({3, 7, 2, 2, 5}, {{'?', 2, 3}, {'!', 3, 6}, {'?', 2, 3}}); return true;
        case 2: print({5}, {{'?', 5, 5}, {'?', 1, 4}, {'?', 6, 9}, {'!', 1, 4}, {'?', 1, 4}}); return true;
        case 3: print({4, 4, 4, 4}, {{'?', 4, 4}, {'?', 1, 3}, {'?', 5, 9}, {'!', 2, 4}, {'?', 3, 4}}); return true;
        case 4: print({1, M, 1}, {{'?', 1, 1}, {'?', M, M}, {'?', 1, M}, {'!', 1, M}, {'?', 2, M}}); return true;
        case 5: print({3, 8}, {{'!', 1, 3}, {'?', 3, 3}, {'!', 1, 8}, {'?', 8, 8}, {'!', 1, 3}, {'?', 1, 7}}); return true;
        case 6: print({2, 9, 15}, {{'?', 3, 8}, {'?', 10, 14}, {'?', 16, M}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    ios::sync_with_stdio(false);
    bool mx = mode == "max";
    int n = mx ? 200000 : (int)rnd(1, 8), q = mx ? 200000 : (int)rnd(1, 10);
    long long V = mx ? 1000000000 : 10;
    int shape = mx ? (int)(seed % 3) : 0;
    vector<long long> p(n);
    for (int i = 0; i < n; ++i) p[i] = shape == 1 ? 77 : shape == 2 ? i + 1 : rnd(1, V);
    vector<Q> qs;
    for (int i = 0; i < q; ++i) {
        if (rnd(0, 1)) {
            if (shape == 1) qs.push_back({'!', rnd(1, n), 77});
            else if (shape == 2) qs.push_back({'!', n - i % n, n + i + 1});
            else qs.push_back({'!', rnd(1, n), rnd(1, V)});
        } else {
            long long a = rnd(1, V), b = rnd(1, V);
            if (a > b) swap(a, b);
            qs.push_back({'?', a, b});
        }
    }
    print(p, qs);
    return 0;
}
