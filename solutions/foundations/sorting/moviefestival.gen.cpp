// Test generator for CSES 1629 Movie Festival (n <= 2e5, 1 <= a < b <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "a b".
//   small  n <= 10 (the brute force tries 2^n subsets); small times give equal ends and touching
//          movies (end == next start); one test in five uses times up to 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random, 1 disjoint movies in reverse order (answer n),
//          2 every movie [1, 1e9] (answer 1), 3 nested movies [i, 1e9 - i]
// Edge cases:
//   1. n = 1 (answer 1)
//   2. three identical movies (answer 1)
//   3. touching chain [1, 2], [2, 3], [3, 4]: end == next start is allowed (answer 3)
//   4. earliest start is wrong: [1, 10], [2, 3], [4, 5] (answer 2)
//   5. shortest first is wrong: [1, 5], [4, 7], [6, 10] (answer 2)
//   6. times at 1e9: [999999999, 1000000000], [1, 1000000000], [1, 999999999] (answer 2)
//   7. equal end times with different starts: [1, 5], [3, 5], [5, 6] (answer 2)
//   8. 15 disjoint movies given in reverse order (answer 15)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

using Movie = pair<long long, long long>;
void print(const vector<Movie> &m) {
    cout << m.size() << '\n';
    for (auto [a, b] : m) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    vector<Movie> m;
    switch (c) {
        case 1: m = {{3, 5}}; break;
        case 2: m = {{2, 4}, {2, 4}, {2, 4}}; break;
        case 3: m = {{1, 2}, {2, 3}, {3, 4}}; break;
        case 4: m = {{1, 10}, {2, 3}, {4, 5}}; break;
        case 5: m = {{1, 5}, {4, 7}, {6, 10}}; break;
        case 6: m = {{B - 1, B}, {1, B}, {1, B - 1}}; break;
        case 7: m = {{1, 5}, {3, 5}, {5, 6}}; break;
        case 8: for (int i = 15; i >= 1; --i) m.push_back({2 * i - 1, 2 * i}); break;
        default: return false;
    }
    print(m);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Movie> m;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 4;
        for (int i = 0; i < N; ++i) {
            if (shape == 0) {
                long long a = rnd(1, B - 1);
                m.push_back({a, rnd(a + 1, B)});
            } else if (shape == 1) {
                m.push_back({2LL * (N - i) - 1, 2LL * (N - i)});
            } else if (shape == 2) {
                m.push_back({1, B});
            } else {
                m.push_back({i + 1, B - i});
            }
        }
    } else {
        int n = rnd(1, 10);
        long long hi = rnd(0, 4) == 0 ? 1000000000 : rnd(2, 12);
        const long long len[] = {1, 2, 3, hi};
        for (int i = 0; i < n; ++i) {
            long long a = rnd(1, hi - 1);
            m.push_back({a, rnd(a + 1, min(hi, a + len[rnd(0, 3)]))});
        }
    }
    print(m);
    return 0;
}
