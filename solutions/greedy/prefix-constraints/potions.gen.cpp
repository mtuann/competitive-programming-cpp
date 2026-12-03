// Test generator for CF 1526C2 Potions (1 <= n <= 2e5, -1e9 <= a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then a_1..a_n.
//   small  n <= 12, values in [-6, 6] (many ties and many breaks)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random in [-1e9, 1e9], 1 one +1e9 then all -1 (the heap grows to
//          1e9 / 1 = all), 2 alternating +1e9 / -1e9 (health returns to 0 every step), 3 decreasing negatives
//          after a large positive start (every step repairs)
// Edge cases:
//   1. n = 1, a = -5: nothing can be drunk (0)
//   2. n = 1, a = 0: health 0 is allowed (1)
//   3. the naive trap 2 -2 -1 -1: "drink if it stays >= 0" gives 2, the answer is 3
//   4. sample: 4 -4 1 -3 1 -3 (5)
//   5. all negative: 0
//   6. health exactly 0 several times: 3 -3 3 -3 (4)
//   7. the repair must drop an OLD potion, not the current one: 5 -5 -1 -1 -1 -1 -1 (6)
//   8. sums beyond 2^31: 1e9 x 4, then -1e9 x 4 (8)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); i++) cout << a[i] << (i + 1 == a.size() ? '\n' : ' ');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({-5}); return true;
        case 2: print({0}); return true;
        case 3: print({2, -2, -1, -1}); return true;
        case 4: print({4, -4, 1, -3, 1, -3}); return true;
        case 5: print({-1, -2, -3}); return true;
        case 6: print({3, -3, 3, -3}); return true;
        case 7: print({5, -5, -1, -1, -1, -1, -1}); return true;
        case 8: print({B, B, B, B, -B, -B, -B, -B}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 4;
        if (shape == 0) {
            for (int i = 0; i < N; i++) a.push_back(rnd(-B, B));
        } else if (shape == 1) {
            a.assign(N, -1);
            a[0] = B;
        } else if (shape == 2) {
            for (int i = 0; i < N; i++) a.push_back(i % 2 ? -B : B);
        } else {
            a.push_back(B);
            for (int i = 1; i < N; i++) a.push_back(-(long long)(B / N) * (N - i) - rnd(0, 100));
        }
    } else {
        int n = rnd(1, 12);
        for (int i = 0; i < n; i++) a.push_back(rnd(-6, 6));
    }
    print(a);
    return 0;
}
