// Test generator for CF 914D Bash and a Tough Math Puzzle
// (1 <= n <= 5e5, 1 <= a_i, x, y <= 1e9, 1 <= q <= 4e5, at least one query of type 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, a_1 .. a_n, q, then q queries.
//   small  n <= 10, q <= 10; values are products of small primes (2, 3, 5) so that divisibility is often true
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5e5, q = 4e5; shape by seed % 3: 0 all a_i even, guesses x = 2 on long ranges with one or two odd
//          elements planted by updates (the descent must find the bad leaves deep in the tree); 1 random values
//          and random guesses; 2 all a_i = 1e9 = 2^9 5^9, guesses x in {2^k 5^j} on full ranges (answer YES)
// Edge cases:
//   1. n = 1, the guess differs from a_1 (YES: change the only element)
//   2. the first sample of the statement
//   3. the second sample of the statement
//   4. x = 1 (always YES)
//   5. two bad elements at the two ends of the range (NO), then one is fixed by an update (YES)
//   6. the gcd of the range is a multiple of x, every element divisible (YES by changing one element to x)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Q { int t; long long a, b, c = 0; };

void print(const vector<long long> &a, const vector<Q> &qs) {
    string s = to_string(a.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) s += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    s += to_string(qs.size()) + "\n";
    for (const Q &q : qs) {
        if (q.t == 1) s += "1 " + to_string(q.a) + " " + to_string(q.b) + " " + to_string(q.c) + "\n";
        else s += "2 " + to_string(q.a) + " " + to_string(q.b) + "\n";
    }
    cout << s;
}

long long smooth() {  // 2^i 3^j 5^k, at most 1e9
    long long v = 1;
    int steps = rnd(0, 6);
    for (int s = 0; s < steps; ++s) {
        long long p = rnd(0, 2) == 0 ? 2 : (rnd(0, 1) ? 3 : 5);
        if (v * p <= 1000000000) v *= p;
    }
    return v;
}

bool edge(int c) {
    switch (c) {
        case 1: print({6}, {{1, 1, 1, 4}}); return true;
        case 2: print({2, 6, 3}, {{1, 1, 2, 2}, {1, 1, 3, 3}, {2, 1, 9}, {1, 1, 3, 2}}); return true;
        case 3: print({1, 2, 3, 4, 5}, {{1, 1, 4, 2}, {2, 3, 6}, {1, 1, 4, 2}, {1, 1, 5, 2}, {2, 5, 10}, {1, 1, 5, 2}}); return true;
        case 4: print({7, 11, 13, 1000000000}, {{1, 1, 4, 1}, {1, 2, 3, 1}}); return true;
        case 5: print({3, 2, 4, 6, 8, 2, 4, 5, 9}, {{1, 1, 9, 2}, {2, 1, 10}, {1, 1, 9, 2}, {1, 2, 8, 2}}); return true;
        case 6: print({12, 24, 36, 48}, {{1, 1, 4, 3}, {1, 1, 4, 4}, {1, 2, 3, 6}, {1, 1, 4, 5}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    vector<Q> qs;
    if (mode == "max") {
        const int N = 500000, M = 399999;  // + 1 final guess = 4e5 queries
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) {
            a.push_back(shape == 0 ? 2 * rnd(1, 500000000) : shape == 1 ? rnd(1, 1000000000) : 1000000000);
        }
        for (int k = 0; k < M; ++k) {
            if (shape == 0) {
                if (k % 4 == 0) {
                    long long i = rnd(1, N);
                    qs.push_back({2, i, rnd(0, 1) ? 2 * rnd(1, 500000000) : 2 * rnd(0, 499999999) + 1});
                } else {
                    long long l = rnd(1, 1000), r = rnd(N - 1000, N);
                    qs.push_back({1, l, r, 2});
                }
            } else if (shape == 1) {
                if (rnd(0, 1)) qs.push_back({2, rnd(1, N), rnd(1, 1000000000)});
                else {
                    long long l = rnd(1, N), r = rnd(1, N);
                    if (l > r) swap(l, r);
                    qs.push_back({1, l, r, rnd(1, 1000000000)});
                }
            } else {
                long long x = 1;
                for (int s = rnd(0, 9); s > 0; --s) x *= 2;
                for (int s = rnd(0, 9); s > 0; --s) x *= 5;
                qs.push_back({1, 1, N, x});
            }
        }
        qs.push_back({1, 1, N, 1});
    } else {
        int n = rnd(1, 10), q = rnd(1, 10);
        for (int i = 0; i < n; ++i) a.push_back(smooth());
        for (int k = 0; k < q; ++k) {
            if (k + 1 < q && rnd(0, 2) == 0) {
                qs.push_back({2, rnd(1, n), smooth()});
            } else {
                long long l = rnd(1, n), r = rnd(1, n);
                if (l > r) swap(l, r);
                qs.push_back({1, l, r, smooth()});
            }
        }
    }
    print(a, qs);
    return 0;
}
