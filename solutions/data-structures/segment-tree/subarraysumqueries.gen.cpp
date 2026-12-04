// Test generator for CSES 1190 Subarray Sum Queries (1 <= n, m <= 2e5, |x_i|, |x| <= 1e9, 1 <= k <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", x_1 .. x_n, then m lines "k x".
//   small  n, m <= 12; values in -3..3 (many ties and zeros) or the full range
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 2e5; shape by seed % 3: 0 random, 1 all values 1e9 and sets keep them high (answer near 2e14),
//          2 alternating +1e9 / -1e9 with sets at the middle (the best subarray keeps crossing the root's split)
// Edge cases:
//   1. the official sample (answers 9 13 6)
//   2. n = 1: negative (answer 0, the empty subarray), then positive, then 0
//   3. all values negative: every answer is 0
//   4. the best subarray crosses the middle of the root: [-1, 5, 5, -1] with n = 4, then the middle drops
//   5. a set to a smaller value makes the old best subarray worse; the new best is elsewhere
//   6. five values 1e9: the sum 5e9 does not fit in int
//   7. n = 7 (not a power of two), best prefix and best suffix of the whole array, sets at both ends
//   8. pattern [3, -2, 3]: the best subarray must take the negative middle (Kadane, not "only positives")
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using U = pair<int, long long>;

void print(const vector<long long> &x, const vector<U> &us) {
    cout << x.size() << ' ' << us.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
    for (auto [k, v] : us) cout << k << ' ' << v << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({1, 2, -3, 5, -1}, {{2, 6}, {3, 1}, {2, -2}}); return true;
        case 2: print({-5}, {{1, -7}, {1, 4}, {1, 0}}); return true;
        case 3: print({-1, -2, -3, -4}, {{2, -9}, {4, -1}, {1, -B}}); return true;
        case 4: print({-1, 5, 5, -1}, {{1, -1}, {3, -20}, {2, 6}}); return true;
        case 5: print({4, 4, -10, 3, 3, 3}, {{1, 4}, {2, -5}, {5, 9}}); return true;
        case 6: print({B, B, B, B, B}, {{3, B}, {3, -B}, {1, -B}}); return true;
        case 7: print({5, -1, -1, -9, -1, -1, 6}, {{7, 7}, {1, 8}, {4, 20}, {1, -B}, {7, -B}}); return true;
        case 8: print({3, -2, 3}, {{2, -2}, {2, -6}, {2, -5}}); return true;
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
    vector<long long> x;
    vector<U> us;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) x.push_back(shape == 0 ? rnd(-B, B) : shape == 1 ? B : (i % 2 ? -B : B));
        for (int i = 0; i < N; ++i) {
            if (shape == 1) us.push_back({(int)rnd(1, N), rnd(B - 10, B)});
            else if (shape == 2) us.push_back({(int)rnd(N / 2 - 2, N / 2 + 2), rnd(-B, B)});
            else us.push_back({(int)rnd(1, N), rnd(-B, B)});
        }
    } else {
        int n = (int)rnd(1, 12), m = (int)rnd(1, 12);
        long long hi = rnd(0, 1) ? 3 : B;
        for (int i = 0; i < n; ++i) x.push_back(rnd(-hi, hi));
        for (int i = 0; i < m; ++i) us.push_back({(int)rnd(1, n), rnd(-hi, hi)});
    }
    print(x, us);
    return 0;
}
