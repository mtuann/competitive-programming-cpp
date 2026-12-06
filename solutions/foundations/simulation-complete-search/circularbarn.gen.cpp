// Test generator for Circular Barn (USACO 616): 3 <= n <= 1000, 1 <= r_i <= 100.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then r_1 .. r_n, one per line.
//   small  3 <= n <= 8, r_i <= 9 (readable; the brute force walks every cow)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000; shape by seed % 4: 0 random r_i, 1 all 100 (largest total, 49 950 000),
//          2 all 1, 3 all 1 except one room of 100 near the end (the best door needs the wrap-around)
// Edge cases (n stays at most 60, so the cow-by-cow brute force stays fast):
//   1. the USACO sample (answer 48)
//   2. n = 3, all rooms 1 (answer 0 + 1 + 2 = 3)
//   3. n = 3, r = 1 1 100: the best door is the last room, so its walk wraps around to room 1 (answer 3)
//   4. n = 10, all 1 except the last room 100: wrap-around again, from the last index
//   5. n = 50, all 100: every door gives the same total (ties)
//   6. n = 50, r_i = i (increasing): the best door is in the middle, index 25 (answer 26 025)
//   7. n = 50, r_i = 51 - i (decreasing): the best door is the first one (answer 20 825)
//   8. n = 41, alternating 1 and 100 (odd n, so the pattern breaks at the wrap)
//   9. n = 60, all 100: the largest total the brute force checks (100 * (0 + ... + 59) = 177 000)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &r) {
    cout << r.size() << '\n';
    for (int x : r) cout << x << '\n';
}

bool edge(int c) {
    vector<int> r;
    switch (c) {
        case 1: r = {4, 7, 8, 6, 4}; break;
        case 2: r = {1, 1, 1}; break;
        case 3: r = {1, 1, 100}; break;
        case 4: r.assign(10, 1), r[9] = 100; break;
        case 5: r.assign(50, 100); break;
        case 6: for (int i = 1; i <= 50; ++i) r.push_back(i); break;
        case 7: for (int i = 1; i <= 50; ++i) r.push_back(51 - i); break;
        case 8: for (int i = 0; i < 41; ++i) r.push_back(i % 2 ? 100 : 1); break;
        case 9: r.assign(60, 100); break;
        default: return false;
    }
    print(r);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> r;
    if (mode == "max") {
        const int n = 1000;
        int shape = (int)(seed % 4);
        for (int i = 0; i < n; ++i) r.push_back(shape == 0 ? rnd(1, 100) : shape == 1 ? 100 : 1);
        if (shape == 3) r[n - 1 - rnd(0, 5)] = 100;
    } else {
        int n = rnd(3, 8);
        for (int i = 0; i < n; ++i) r.push_back(rnd(1, 9));
    }
    print(r);
    return 0;
}
