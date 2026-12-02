// Test generator for AtCoder ABC131 D Megalomania (n <= 2e5, 1 <= A_i, B_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "A B".
//   small  n <= 8 (the brute force tries all n! orders); tight deadlines so both answers occur
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 all A = 5000, deadlines 5000 * k for k = 1..n in shuffled order (exactly tight:
//          Yes), 1 the same with one deadline lowered by 1 (No), 2 random A, B up to 1e9 (No), 3 all A = 1, B = n (Yes)
// Edge cases:
//   1. n = 1, A = B: finishing exactly at the deadline is on time (Yes)
//   2. n = 1, A = B + 1 (No)
//   3. shortest-first fails, EDF works: (1, 10), (5, 5) (Yes)
//   4. least-slack-first fails, EDF works: (3, 4), (1, 3) (Yes)
//   5. input in reverse deadline order, everything tight (Yes)
//   6. equal deadlines, total exactly the deadline (Yes)
//   7. equal deadlines, one unit too much (No)
//   8. sample 2: three jobs (334, 1000) (No)
//   9. three jobs (1e9, 1e9): No. (Since B <= 1e9, the total passes 2^31 only after a job is already late, so an int
//      total gives the right answer here, but the overflow is still undefined behaviour: keep long long.)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<long long, long long>> &v) {
    cout << v.size() << '\n';
    for (auto [a, b] : v) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({{7, 7}}); return true;
        case 2: print({{8, 7}}); return true;
        case 3: print({{1, 10}, {5, 5}}); return true;
        case 4: print({{3, 4}, {1, 3}}); return true;
        case 5: print({{3, 10}, {2, 7}, {1, 5}, {4, 4}}); return true;
        case 6: print({{2, 6}, {3, 6}, {1, 6}}); return true;
        case 7: print({{2, 6}, {3, 6}, {2, 6}}); return true;
        case 8: print({{334, 1000}, {334, 1000}, {334, 1000}}); return true;
        case 9: print({{B, B}, {B, B}, {B, B}}); return true;  // the total passes 2^31 only after a job is late
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<long long, long long>> v;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 4;
        if (shape <= 1) {
            // A = 5000, deadlines 5000 * k in shuffled order: exactly tight (B <= 1e9 since 5000 * 2e5 = 1e9)
            vector<int> pos(N);
            iota(pos.begin(), pos.end(), 1);
            shuffle(pos.begin(), pos.end(), rng);
            for (int i = 0; i < N; ++i) v.push_back({5000, 5000LL * pos[i]});
            if (shape == 1) v[rnd(0, N - 1)].second -= 1;
        } else if (shape == 2) {
            for (int i = 0; i < N; ++i) v.push_back({rnd(1, B), rnd(1, B)});
        } else {
            for (int i = 0; i < N; ++i) v.push_back({1, N});
        }
    } else {
        int n = rnd(1, 8);
        long long total = 0;
        for (int i = 0; i < n; ++i) {
            long long a = rnd(1, 6);
            total += a;
            v.push_back({a, 0});
        }
        for (auto &[a, b] : v) b = rnd(a, total + 1);  // deadlines near the total keep both answers likely
    }
    print(v);
    return 0;
}
